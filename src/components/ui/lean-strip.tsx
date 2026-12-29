/* Adapted from "Lean Strip" by ReactHive UI on 21st.dev: https://21st.dev/@reacthive/components/lean-strip
   Kept: the endless row, the staircase heights and the WebGL lean. Changed: page scroll and drag only (it never takes the wheel),
   captions always readable, a pause control, no video. */
import { useEffect, useRef, useState } from 'react'

export type StripItem = { src: string; alt: string; title: string; href: string }
type Props = { items: StripItem[]; speed?: number; drift?: number; lean?: number; tileWidth?: string; heights?: [number, number] }

const mod = (a: number, n: number) => ((a % n) + n) % n
const VERTEX = `#version 300 es
in vec2 a_uv; uniform vec4 u_rect; uniform vec2 u_view; uniform float u_lean; out vec2 v_uv;
void main() {
  vec2 p = u_rect.xy + a_uv * u_rect.zw;
  p.x += u_lean * mix(a_uv.y, a_uv.y * a_uv.y, 0.2);
  vec2 clip = p / u_view * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0); v_uv = a_uv;
}`
const FRAGMENT = `#version 300 es
precision mediump float;
in vec2 v_uv; uniform sampler2D u_image; uniform vec4 u_cover; out vec4 color;
void main() { color = texture(u_image, v_uv * u_cover.xy + u_cover.zw); }`
const ROWS = 24
type Shown = { x: number; y: number; w: number; h: number; full: number; src: string }

function createDrawer(canvas: HTMLCanvasElement, sources: Map<string, HTMLImageElement>) {
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true })
  if (!gl) return null
  const shader = (type: number, code: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); return s }
  const program = gl.createProgram()!
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const uv: number[] = []; for (let i = 0; i <= ROWS; i++) uv.push(0, i / ROWS, 1, i / ROWS)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'a_uv'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const [uRect, uView, uLean, uCover] = ['u_rect', 'u_view', 'u_lean', 'u_cover'].map(n => gl.getUniformLocation(program, n))
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const textures = new Map<string, { tex: WebGLTexture; w: number; h: number }>()
  const texture = (src: string) => {
    const el = sources.get(src); if (!el?.complete || !el.naturalWidth) return null
    let t = textures.get(src)
    if (t) { gl.bindTexture(gl.TEXTURE_2D, t.tex); return t }
    const tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el)
    t = { tex, w: el.naturalWidth, h: el.naturalHeight }; textures.set(src, t); return t
  }
  let view = { w: 1, h: 1 }
  return {
    resize(w: number, h: number) { const d = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); view = { w, h }; gl.viewport(0, 0, canvas.width, canvas.height) },
    draw(tiles: Shown[], lean: number) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(uView, view.w, view.h); gl.uniform1f(uLean, lean)
      for (const t of tiles) {
        const tex = texture(t.src); if (!tex) continue
        const box = t.w / t.full, image = tex.w / tex.h, sx = image > box ? box / image : 1, sy = image > box ? 1 : image / box
        gl.uniform4f(uCover, sx, sy * (t.h / t.full), (1 - sx) / 2, (1 - sy) / 2); gl.uniform4f(uRect, t.x, t.y, t.w, t.h)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (ROWS + 1) * 2)
      }
    },
    dispose() { textures.forEach(t => gl.deleteTexture(t.tex)); gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}

export function LeanStrip({ items, speed = 0.55, drift = 26, lean = 60, tileWidth = 'clamp(12rem, 25vw, 25rem)', heights = [0.95, 1.45] }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [reduced, setReduced] = useState(false)
  const [paused, setPaused] = useState(false)
  const hold = useRef(false); hold.current = paused
  const [copies, setCopies] = useState(2)

  useEffect(() => { const mq = matchMedia('(prefers-reduced-motion: reduce)'); const f = () => setReduced(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }, [])

  useEffect(() => {
    const el = root.current!, track = el.querySelector<HTMLElement>('[data-track]')!
    const s = { offset: 0, target: 0, dir: 1, swing: 0, scroll: scrollY, drag: null as null | { x: number; start: number; moved: boolean } }
    const sources = new Map<string, HTMLImageElement>()
    // Fetch the photos only when the row is getting close, so they never slow down the opening.
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); for (const it of items) { const img = new Image(); img.onload = () => { dirty = true }; img.src = it.src; sources.set(it.src, img) } }, { rootMargin: '1500px' }); near.observe(el)
    const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true')
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1'
    const drawer = reduced ? null : createDrawer(canvas, sources)
    if (drawer) { el.prepend(canvas); el.setAttribute('data-gl', '') }
    let tiles: { el: HTMLElement; left: number; width: number; src: string; h: number }[] = [], set = 0, width = 0, top = 0, dirty = true
    const measure = () => {
      width = el.clientWidth; const base = track.getBoundingClientRect()
      set = track.firstElementChild!.getBoundingClientRect().width; top = base.top - el.getBoundingClientRect().top
      setCopies(Math.max(2, Math.ceil(width / Math.max(set, 1)) + 1))
      tiles = [...track.querySelectorAll<HTMLElement>('[data-tile]')].map(t => { const r = t.getBoundingClientRect(); return { el: t, left: r.left - base.left, width: r.width, src: t.dataset.src!, h: -1 } })
      drawer?.resize(width, el.clientHeight); dirty = true
    }
    let against = 0
    const push = (px: number) => { if (!px) return; s.target += px; if (Math.sign(px) === s.dir) against = 0; else if ((against += Math.abs(px)) > 40) { s.dir = Math.sign(px); against = 0 } }
    let on = false, frame = 0, then = performance.now(), lastX = NaN, lastSwing = NaN
    const tick = (now: number) => {
      if (!on) return
      frame = requestAnimationFrame(tick)
      const dt = Math.min((now - then) / 1000, 0.1); then = now
      const moved = scrollY - s.scroll; s.scroll = scrollY
      if (!set) return
      if (!hold.current && !reduced) { push(moved * speed); if (!s.drag) s.target += drift * s.dir * dt }
      const before = s.offset; s.offset += (s.target - s.offset) * (reduced ? 1 : 1 - Math.pow(0.9, dt * 60))
      const v = dt ? (s.offset - before) / dt : 0, fast = Math.max(0, Math.abs(v) - drift * 2)
      s.swing += ((reduced ? 0 : Math.sign(v) * Math.min(1, fast / 1800) * lean) - s.swing) * (1 - Math.pow(0.86, dt * 60)); if (Math.abs(s.swing) < 0.05) s.swing = 0
      const x = -mod(s.offset, set)
      if (!dirty && x === lastX && s.swing === lastSwing) return
      track.style.transform = `translate3d(${x}px,0,0)`
      const shown: Shown[] = []
      for (const t of tiles) {
        const left = t.left + x, along = Math.min(1, Math.max(0, (left + t.width / 2) / width)), h = t.width * (heights[0] + (heights[1] - heights[0]) * along)
        if (Math.abs(h - t.h) > 0.5) { t.h = h; t.el.style.setProperty('--h', `${h}px`) }
        if (drawer && left + t.width > -80 && left < width + 80) shown.push({ x: left - 0.25, y: top, w: t.width + 0.5, h, full: t.width * heights[1], src: t.src })
      }
      drawer?.draw(shown, s.swing); lastX = x; lastSwing = s.swing; dirty = false
    }
    const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { then = performance.now(); s.scroll = scrollY; frame = requestAnimationFrame(tick) } }, { rootMargin: '100px' }); io.observe(el)
    const down = (e: PointerEvent) => { if (!e.button) s.drag = { x: e.clientX, start: s.target, moved: false } }
    const move = (e: PointerEvent) => { const d = s.drag; if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) > 6) { d.moved = true; el.setPointerCapture(e.pointerId) } if (d.moved) push(d.start - dx * 1.2 - s.target) }
    const up = () => { const d = s.drag; s.drag = null; if (d?.moved) { const stop = (c: Event) => { c.preventDefault(); c.stopPropagation() }; el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', stop, true), 60) } }
    const focus = (e: FocusEvent) => { const t = tiles.find(q => q.el === e.target); if (t && (e.target as HTMLElement).matches(':focus-visible')) { el.scrollLeft = 0; s.target = t.left - 24; s.offset = s.target } }
    const ro = new ResizeObserver(measure); ro.observe(el); ro.observe(track); measure()
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('focusin', focus)
    return () => { on = false; cancelAnimationFrame(frame); near.disconnect(); io.disconnect(); ro.disconnect(); drawer?.dispose(); canvas.remove(); el.removeAttribute('data-gl'); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('focusin', focus) }
  }, [reduced, items, copies, speed, drift, lean, heights[0], heights[1]])

  return (
    <div>
      <div ref={root} className="relative isolate cursor-grab touch-pan-y overflow-hidden pb-9 select-none active:cursor-grabbing">
        <div data-track className="flex w-max items-start will-change-transform">
          {Array.from({ length: copies }, (_, c) => (
            <div key={c} aria-hidden={c > 0 || undefined} className="flex shrink-0 items-start">
              {items.map(it => (
                <a key={it.title} href={it.href} data-tile data-src={it.src} draggable={false} tabIndex={c ? -1 : undefined} className="relative block shrink-0" style={{ width: tileWidth, aspectRatio: `1 / ${heights[1]}` }}>
                  <span className="absolute inset-x-0 top-0 block h-(--h,100%) overflow-hidden">
                    <img src={it.src} alt={c ? '' : it.alt} draggable={false} loading="lazy" className="w-full object-cover [[data-gl]_&]:opacity-0" style={{ aspectRatio: `1 / ${heights[1]}` }} />
                  </span>
                  <span className="absolute left-0 top-0 translate-y-[calc(var(--h,100%)+10px)] pr-4 text-[15px]">{it.title}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
      {!reduced && <div className="gutter mt-4"><button type="button" className="link" onClick={() => setPaused(!paused)}>{paused ? 'Let it move' : 'Hold it still'}</button></div>}
    </div>
  )
}
