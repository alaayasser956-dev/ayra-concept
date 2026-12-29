// The line-up: one canvas, a cast of cut-out photos, and scroll as the clock.
// u = 0 is the group shot. u = k is woman k at the front, with the rest queued behind her.
export type Figure = { src: string; back?: string; ax?: number; bg: string }
type Opts = { track: HTMLElement; hero: HTMLElement; canvas: HTMLCanvasElement; hits: HTMLElement[]; cast: Figure[]; onLook: (k: number) => void }
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (x: number) => x * x * (3 - 2 * x)
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
// Middle of the group first, so the woman who starts is already in the centre.
const slots = (n: number) => { const o: number[] = [], m = (n - 1) >> 1; for (let i = 0; i < n; i++) o.push(i % 2 ? m + (i + 1) / 2 : m - i / 2); return o }

export function startLineup({ track, hero, canvas, hits, cast, onLook }: Opts) {
  const c = canvas.getContext('2d')!, n = cast.length, slot = slots(n), still = matchMedia('(prefers-reduced-motion: reduce)')
  const colors = cast.map(f => rgb(f.bg)), load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; i.onload = () => { dirty = true }; return i }
  const front = cast.map(f => load(f.src)), back = cast.map(f => f.back ? load(f.back) : null)
  const seen = cast.map(() => 0), hover = cast.map(() => 0), turn = cast.map(() => 0), turned = cast.map(() => false)
  let W = 1, H = 1, top = 0, dirty = true, frame = 0, on = false, u = -1, look = -2, over = -1, then = performance.now()
  const raw = () => clamp(-track.getBoundingClientRect().top / Math.max(1, track.offsetHeight - H)) * n
  // Each woman holds her place for part of the scroll, so there is time to read and buy.
  const held = (r: number) => { const f = Math.floor(r); return Math.min(n, f + ease(clamp((r - f - .22) / .56))) }
  const measure = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; top = hero.getBoundingClientRect().bottom - track.getBoundingClientRect().top + 10; const d = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); c.imageSmoothingQuality = 'high'; dirty = true
  }
  const place = (i: number) => {
    const wide = W >= 900, m = ease(clamp(u)), d = i - Math.max(0, u - 1), s0 = slot[i]
    let gx, gy, gh, gz // group shot
    if (wide) { const b = s0 % 2; gh = Math.min(H * .63, W * .46, (H * .945 - top) / .95) * (b ? .95 : 1); gx = W * (.5 + (s0 - (n - 1) / 2) * .077); gy = H * (b ? .945 : .975); gz = b ? 0 : 1 }
    else { const b = s0 % 2, k = s0 >> 1; gh = Math.min(H * .52, W * 1.15, (H * .875 - top) / .93) * (b ? .93 : 1); gx = W * (b ? .16 + k * .165 : .085 + k * .165); gy = H * (b ? .875 : .965); gz = b ? 0 : 1 }
    const s = d >= 0 ? 1 / (1 + .46 * d) : 1 - d * .28
    const h0 = wide ? H * .9 : H * .575, floor = wide ? H * .965 : H * .615, far = wide ? H * .56 : H * .33
    const qx = (wide ? W * .535 : W * .4) + (d >= 0 ? (1 - s) * W * (wide ? .62 : .84) : d * W * (wide ? .82 : 1.15))
    const qy = d >= 0 ? mix(far, floor, s) : floor - d * H * .1
    const step = still.matches ? 0 : Math.abs(Math.sin(u * Math.PI * 4 + i)) * 7 * Math.sin(Math.PI * (u % 1)) // a small walking bob
    return { d, m, z: m < .5 ? gz * 100 - Math.abs(s0 - n / 2) : 100 - d * 10, x: mix(gx, qx, m), y: mix(gy, qy, m) - step + (1 - seen[i]) * H * .06, h: mix(gh, h0 * s, m) * (1 + hover[i] * .025) }
  }
  const draw = () => {
    const q = clamp(u - 1, 0, n - 1), a = Math.floor(q), b = Math.min(n - 1, a + 1), col = colors[a].map((v, k) => Math.round(mix(v, colors[b][k], q - a)))
    const bg = (o: number) => `rgb(${col.join(' ')} / ${o})`
    c.fillStyle = bg(1); c.fillRect(0, 0, W, H)
    const list = cast.map((_, i) => ({ i, ...place(i) })).sort((p, r) => p.z - r.z)
    for (const f of list) {
      const show = f.d > -1.02 && f.d < 7 || f.m < .98, hit = hits[f.i]
      if (f.m > 0 && f.d > -1 && f.d < 6) { c.fillStyle = bg(.34 * f.m * clamp(f.d + 1)); c.fillRect(0, 0, W, H) } // air between the women
      const t = turn[f.i], img = t > .5 && back[f.i] ? back[f.i]! : front[f.i], ready = img.complete && img.naturalWidth
      if (!show || !ready) { hit.style.visibility = 'hidden'; continue }
      const w = f.h * img.naturalWidth / img.naturalHeight, ax = cast[f.i].ax ?? .5, sx = Math.max(.02, Math.abs(Math.cos(t * Math.PI)))
      c.globalAlpha = seen[f.i]
      const r = f.h * .17; c.save(); c.translate(f.x, f.y - f.h * .008); c.scale(1, .13); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgb(45 25 20 / .42)'); g.addColorStop(1, 'rgb(45 25 20 / 0)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore()
      c.save(); c.translate(f.x, f.y); c.scale(sx, 1); c.drawImage(img, -w * ax, -f.h, w, f.h); c.restore(); c.globalAlpha = 1
      const gone = f.d < -.4 || (f.m > .5 && f.d > 5)
      hit.style.visibility = gone ? 'hidden' : 'visible'
      if (!gone) { const hw = f.h * .2; hit.style.width = hw + 'px'; hit.style.height = f.h + 'px'; hit.style.transform = `translate3d(${f.x - hw / 2}px,${f.y - f.h}px,0)`; hit.style.zIndex = String(Math.round(f.z + 200)) }
    }
  }
  const tick = (now: number) => {
    if (!on) return
    frame = requestAnimationFrame(tick)
    const dt = Math.min(.05, (now - then) / 1000); then = now
    const goal = still.matches ? Math.round(raw()) : held(raw()), go = still.matches || u < 0 ? 1 : 1 - Math.pow(.0009, dt)
    let moving = dirty; dirty = false
    if (Math.abs(goal - u) > .0004) { u += (goal - u) * go; moving = true } else if (u !== goal) { u = goal; moving = true }
    for (let i = 0; i < n; i++) {
      const near = (arr: number[], to: number, k: number) => { const v = Math.abs(to - arr[i]) < .002 || still.matches ? to : arr[i] + (to - arr[i]) * (1 - Math.pow(k, dt)); if (v !== arr[i]) { arr[i] = v; moving = true } }
      if (front[i].complete && front[i].naturalWidth) near(seen, 1, .01)
      near(hover, over === i ? 1 : 0, .0002); near(turn, turned[i] ? 1 : 0, .002)
    }
    const k = Math.round(u), now2 = Math.abs(u - k) < .2 ? k - 1 : -1; if (now2 !== look) { look = now2; onLook(look) }
    if (moving) draw()
  }
  const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { then = performance.now(); frame = requestAnimationFrame(tick) } }); io.observe(track)
  const ro = new ResizeObserver(measure); ro.observe(canvas); ro.observe(hero); measure()
  const enter = hits.map((_, i) => () => { over = i }), leave = () => { over = -1 }
  hits.forEach((h, i) => { h.addEventListener('pointerenter', enter[i]); h.addEventListener('pointerleave', leave) })
  return {
    go(k: number) { const top = track.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (k + 1) / n * (track.offsetHeight - H), behavior: still.matches ? 'instant' : 'smooth' }) },
    turn(i: number, v: boolean) { turned[i] = v; dirty = true },
    stop() { on = false; cancelAnimationFrame(frame); io.disconnect(); ro.disconnect(); hits.forEach((h, i) => { h.removeEventListener('pointerenter', enter[i]); h.removeEventListener('pointerleave', leave) }) },
  }
}
