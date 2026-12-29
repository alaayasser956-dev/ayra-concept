import * as THREE from 'three'

/**
 * One satin ribbon in page space. The canvas follows the page, so the ribbon never slides against the photos.
 * Elements say where it goes:   data-ribbon='[[x, y, z], ...]'  x and y are shares of the element's box,
 * z is pixels in front of (+) or behind (-) the pictures. data-ribbon-new starts a separate ribbon.
 * data-mask marks a picture the ribbon can pass behind: its own alpha rubs the ribbon out.
 */
const PAD = 180
type P = [number, number, number]

const VERT = /* glsl */ `
attribute vec3 wide; attribute vec3 norm; attribute vec2 run;
uniform float uTime, uHead, uHalf, uGrow, uCalm; uniform vec2 uPointer; uniform vec3 uShift;
varying vec3 vN; varying vec2 vRun;
void main(){
  float tip = smoothstep(uHead - 520., uHead, run.x) * uCalm;
  float wave = sin(run.x * .011 - uTime * 1.3) * 3. * uCalm + sin(run.x * .02 - uTime * 4.2) * 16. * tip;
  float turn = sin(run.x * .008 + uTime * .7) * .16 * uCalm + sin(run.x * .013 - uTime * 3.) * .5 * tip;
  vec3 w = wide * cos(turn) + norm * sin(turn);
  vec3 n = norm * cos(turn) - wide * sin(turn);
  vec3 p = position + n * wave;
  vec2 d = p.xy - uPointer; float near = exp(-dot(d, d) / 16000.) * uCalm;
  p.xy += normalize(d + .001) * near * 26.;
  n = normalize(n + vec3(normalize(d + .001) * near * .7, 0.));
  vec3 across = w * run.y * uHalf * uGrow; if (uGrow > 1.) across.z = 0.; // the shadow lies flat, so it never cuts into the ribbon
  p += across + uShift;
  vN = n; vRun = run;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`
const CUT = /* glsl */ `
varying vec3 vN; varying vec2 vRun; uniform float uHead, uHalf;
float cut(){
  float slant = vRun.y * uHalf * .85;
  float a = smoothstep(0., 1.5, uHead - vRun.x - slant - uHalf);
  float b = smoothstep(0., 1.5, vRun.x + slant - uHalf);
  return a * b;
}`
const FRAG = CUT + /* glsl */ `
void main(){
  float a = cut(); if (a < .01) discard;
  vec3 n = normalize(vN); float back = step(n.z, 0.); if (back > .5) n = -n;
  float d = dot(n, normalize(vec3(-.45, .55, .75)));
  vec3 c = mix(vec3(.66,.27,.36), vec3(.90,.51,.575), smoothstep(-.1, .72, d));
  c = mix(c, vec3(.985,.75,.785), pow(max(d, 0.), 9.) * .75);
  c *= 1. - back * .1;
  c *= 1. - .07 * smoothstep(.9, .94, abs(vRun.y)) ;
  gl_FragColor = vec4(c * a, a);
}`
const SHADE = CUT + /* glsl */ `
void main(){
  float e = 1. - abs(vRun.y); float a = smoothstep(0., .75, e) * .2 * cut();
  if (a < .01) discard;
  gl_FragColor = vec4(vec3(.12,.07,.05) * a, a);
}`

export function startRibbon(host: HTMLElement) {
  let gl: THREE.WebGLRenderer
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }) } catch { return () => {} }
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = gl.domElement
  canvas.style.cssText = 'position:absolute;left:0;top:0;will-change:transform'
  host.append(canvas)
  gl.setClearColor(0, 0)
  const scene = new THREE.Scene()
  const cam = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000)
  const shared = { uTime: { value: 0 }, uPointer: { value: new THREE.Vector2(-1e5, 1e5) }, uHalf: { value: 30 }, uCalm: { value: 1 } }
  type R = { group: THREE.Group; head: { value: number }; now: number; len: number; reach: Float32Array; step: number; top: number; bottom: number; whole: boolean }
  let ribbons: R[] = []
  const masks = new THREE.Group(); scene.add(masks)
  const textures = new Map<string, THREE.Texture>()
  let vw = 0, vh = 0, docH = 0, key = '', dirty = true

  const rect = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } }

  const build = (pts: P[], whole: boolean): R => {
    // In the finale it takes the logo's own proportions.
    const half = whole ? Math.max(8, (Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0]))) * .029) : shared.uHalf.value
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, -y, z)), false, 'centripetal')
    curve.arcLengthDivisions = pts.length * 60
    const len = curve.getLength(), n = Math.max(40, Math.round(len / 7)), step = len / n
    const pos: number[] = [], wide: number[] = [], norm: number[] = [], run: number[] = [], idx: number[] = []
    const reach = new Float32Array(n + 1); let far = -1e9
    const Z = new THREE.Vector3(0, 0, 1), flat = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3()
    const ACROSS = 6
    for (let i = 0; i <= n; i++) {
      const c = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), s = i * step
      flat.set(-t.y, t.x, 0); if (flat.lengthSq() < 1e-4) flat.set(0, 1, 0); flat.normalize()
      // It rolls slowly as it goes, so it is broad in places and almost edge-on in others.
      const a = whole ? .62 * Math.sin(s * .0052 + .5) : .98 * Math.sin(s * .0034 + .4) + .25 * Math.sin(s * .009)
      W.copy(flat).multiplyScalar(Math.cos(a)).addScaledVector(Z, Math.sin(a)); W.addScaledVector(t, -W.dot(t)).normalize()
      N.crossVectors(t, W).normalize()
      far = Math.max(far, -c.y); reach[i] = far
      for (let j = 0; j <= ACROSS; j++) { pos.push(c.x, c.y, c.z); wide.push(W.x, W.y, W.z); norm.push(N.x, N.y, N.z); run.push(s, (j / ACROSS) * 2 - 1) }
      if (i < n) for (let j = 0; j < ACROSS; j++) { const q = i * (ACROSS + 1) + j, r = q + ACROSS + 1; idx.push(q, r, q + 1, q + 1, r, r + 1) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('wide', new THREE.Float32BufferAttribute(wide, 3))
    g.setAttribute('norm', new THREE.Float32BufferAttribute(norm, 3)); g.setAttribute('run', new THREE.Float32BufferAttribute(run, 2)); g.setIndex(idx)
    const head = { value: 0 }
    const mat = (frag: string, grow: number, shift: THREE.Vector3) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true,
      uniforms: { ...shared, uHalf: { value: half }, uHead: head, uGrow: { value: grow }, uShift: { value: shift } },
    })
    const body = new THREE.Mesh(g, mat(FRAG, 1, new THREE.Vector3())), shade = new THREE.Mesh(g, mat(SHADE, 1.5, new THREE.Vector3(half * .28, -half * .5, -44)))
    body.renderOrder = 1; shade.renderOrder = 2; body.frustumCulled = shade.frustumCulled = false
    const group = new THREE.Group(); group.add(body, shade); scene.add(group)
    const ys = pts.map(p => p[1])
    return { group, head, now: 0, len, reach, step, top: Math.min(...ys), bottom: Math.max(...ys), whole }
  }

  const layout = () => {
    vw = document.documentElement.clientWidth; vh = innerHeight; docH = host.offsetHeight
    const small = vw < 760, H = vh + PAD * 2
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); gl.setSize(vw, H)
    cam.left = 0; cam.right = vw; cam.top = PAD; cam.bottom = -(vh + PAD); cam.updateProjectionMatrix()
    shared.uHalf.value = Math.max(15, Math.min(34, vw * .0215 + 6))
    const old = ribbons
    for (const r of old) { scene.remove(r.group); r.group.children.forEach(m => { (m as THREE.Mesh).geometry.dispose(); ((m as THREE.Mesh).material as THREE.Material).dispose() }) }
    const sets: { pts: P[]; whole: boolean }[] = []
    document.querySelectorAll<HTMLElement>('[data-ribbon]').forEach(el => {
      const b = rect(el), list = JSON.parse((small && el.dataset.ribbonSmall) || el.dataset.ribbon!) as P[]
      if (!sets.length || el.dataset.ribbonNew !== undefined) sets.push({ pts: [], whole: el.dataset.ribbonNew === 'whole' })
      for (const [x, y, z] of list) sets[sets.length - 1].pts.push([b.x + x * b.w, b.y + y * b.h, z])
    })
    ribbons = sets.map((s, i) => { const r = build(s.pts, s.whole); if (old[i]) r.now = old[i].now / old[i].len * r.len; return r })
    masks.children.slice().forEach(m => { masks.remove(m); (m as THREE.Mesh).geometry.dispose(); ((m as THREE.Mesh).material as THREE.Material).dispose() })
    document.querySelectorAll<HTMLElement>('[data-mask]').forEach(el => {
      const b = rect(el); let map: THREE.Texture | null = null
      if (el instanceof HTMLImageElement) {
        if (!el.complete || !el.naturalWidth) { el.addEventListener('load', () => { key = '' }, { once: true }); return }
        map = textures.get(el.src) ?? null
        if (!map) {
          // Only the outline matters, so a small copy is enough.
          const c = document.createElement('canvas'); const k = Math.min(1, 1100 / el.naturalHeight); c.width = el.naturalWidth * k; c.height = el.naturalHeight * k
          c.getContext('2d')!.drawImage(el, 0, 0, c.width, c.height); map = new THREE.CanvasTexture(c); textures.set(el.src, map)
        }
      }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), new THREE.MeshBasicMaterial({
        map, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
        blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      }))
      m.position.set(b.x + b.w / 2, -(b.y + b.h / 2), 0); m.renderOrder = 3; masks.add(m)
    })
    dirty = true
  }

  let raf = 0, last = performance.now(), check = 0
  const tick = (t: number) => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(.05, (t - last) / 1000); last = t
    if ((check -= dt) <= 0) { check = .4; const k = `${document.documentElement.clientWidth}|${innerHeight >> 7}|${host.offsetHeight}|${document.fonts.status}`; if (k !== key) { key = k; layout() } }
    const y = scrollY, calm = still.matches; shared.uCalm.value = calm ? 0 : 1; shared.uTime.value = calm ? 0 : t / 1000
    let on = false
    for (const r of ribbons) {
      const line = y + vh * .86
      let goal: number
      if (calm) goal = r.len + 200
      else if (r.whole) goal = line > r.top + (r.bottom - r.top) * .55 || y + vh > docH - 40 ? r.len + 100 : 0
      else if (y + vh > r.bottom + vh * .3) goal = r.len + 100
      else { let lo = 0, hi = r.reach.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (r.reach[m] <= line) lo = m; else hi = m - 1 } goal = lo * r.step }
      const d = goal - r.now, pace = r.whole ? 1500 : Math.max(2600, Math.abs(d) * 2.2)
      r.now = calm ? goal : r.now + Math.sign(d) * Math.min(Math.abs(d) * Math.min(1, dt * 5), pace * dt)
      r.head.value = r.now
      r.group.visible = r.bottom > y - PAD && r.top < y + vh + PAD; on ||= r.group.visible
    }
    canvas.style.transform = `translate3d(0,${y - PAD}px,0)`
    canvas.style.visibility = on ? 'visible' : 'hidden'
    if (on && (!calm || dirty || (cam.position.y !== -y))) { cam.position.y = -y; gl.render(scene, cam); dirty = false }
  }
  const aim = new THREE.Vector2(-1e5, 1e5)
  const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { aim.set(e.clientX, -(e.clientY + scrollY)); shared.uPointer.value.lerp(aim, .5) } }
  addEventListener('pointermove', move, { passive: true })
  raf = requestAnimationFrame(tick)
  return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); textures.forEach(x => x.dispose()); gl.dispose(); canvas.remove() }
}
