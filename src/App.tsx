import { useEffect, useRef, useState, type ReactNode } from 'react'
import { by, firstColor, looks, money, products, shot, store, type Look, type Product } from './data'
import { startLineup } from './lineup'
import { BagProvider, SIZES, useBag } from './bag'
import { LeanStrip, type StripItem } from './components/ui/lean-strip'
import logo from './assets/logo.webp'
import film from './assets/film.mp4'
import filmStill from './assets/film.jpg'
import dButtons from './assets/d/buttons.webp'
import dLace from './assets/d/lace.webp'
import dBack from './assets/d/laceback.webp'
import dVest from './assets/d/vest.webp'
import dSatin from './assets/d/satin.webp'
import dSeam from './assets/d/seam.webp'
import dSuede from './assets/d/suede.webp'
import dSheen from './assets/d/sheen.webp'
import dCoat from './assets/d/coat.webp'

const Out = ({ href, className, children }: { href: string; className?: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener" className={className}>{children}<span className="sr-only"> (opens the Ayra store in a new tab)</span></a>
const Price = ({ p }: { p: Product }) => <span className="tabular-nums">{money(p.price)}{p.was && <> <s className="whitespace-nowrap opacity-75"><span className="sr-only">was </span>{money(p.was)}</s></>}</span>
const oneSize = (p: Product) => p.variants.every(v => v.size === 'One size')
const pick = (p: Product, color: string, size: string) => p.variants.find(v => v.color === color && (v.size === 'One size' || v.size === size))
const toShop = () => document.getElementById('shop')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })

function Sizes({ label, sizes = [...SIZES], gone, ask }: { label: string; sizes?: string[]; gone?: (s: string) => boolean; ask?: number }) {
  const { size, setSize } = useBag()
  return <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2"><span className="mr-1 font-[560]">{ask && !size ? 'Pick your size first' : label}</span>
    <span key={ask} className={`flex gap-2 ${ask && !size ? 'ask' : ''}`}>{sizes.map(s => <button key={s} type="button" className="chip" aria-pressed={size === s} data-gone={gone?.(s) || undefined} onClick={() => setSize(s)}>{s}{gone?.(s) && <span className="sr-only"> sold out</span>}</button>)}</span></div>
}

function Add({ p, color, onAsk, img, className = '' }: { p: Product; color: string; onAsk: () => void; img?: () => Element | null; className?: string }) {
  const { size, add } = useBag(), [done, setDone] = useState(false), t = useRef(0)
  const v = pick(p, color, size), any = p.variants.some(x => x.color === color && x.ok), need = !v && !size && !oneSize(p)
  if (!any) return <button type="button" className={'btn ' + className} data-off disabled>Sold out</button>
  if (!need && !v?.ok) return <button type="button" className={'btn ' + className} data-off disabled>No {size} left</button>
  return <button type="button" className={'btn ' + className} aria-label={`Add ${p.name} to bag`} onClick={() => { if (need) return onAsk(); add(v!, img?.()); setDone(true); clearTimeout(t.current); t.current = window.setTimeout(() => setDone(false), 1400) }}>{done ? 'Added' : 'Add to bag'}</button>
}

function LookCard({ l, k, go, turned, onTurn }: { l: Look; k: number; go: (k: number) => void; turned: boolean; onTurn: () => void }) {
  const [ask, setAsk] = useState(0), box = useRef<HTMLDivElement>(null)
  const ps = l.wears.map(([i, c]) => ({ p: by(i), c })), sized = ps.filter(x => !oneSize(x.p))
  return (
    <div ref={box}>
      <ul className="grid gap-4 md:gap-8">{ps.map(({ p, c }) => (
        <li key={p.id} className="grid grid-cols-[48px_1fr_auto] items-center gap-x-3 md:grid-cols-[72px_1fr] md:gap-x-4">
          <a href={'#' + p.id} aria-hidden="true" tabIndex={-1} className="md:self-start"><img src={shot(p, c)} alt="" data-p={p.id} width={72} height={96} className="aspect-[3/4] w-12 rounded-[8px] object-cover md:w-18" /></a>
          <div><h3 className={`big !leading-[1] ${ps.length > 1 ? 'text-[20px] md:text-[clamp(28px,2.7vw,42px)]' : 'text-[clamp(18px,5.6vw,24px)] md:text-[clamp(34px,3.7vw,58px)]'}`}><a href={'#' + p.id} className="hover:underline hover:decoration-2 hover:underline-offset-4">{p.name}</a></h3>
            <p className="mt-1 md:mt-2 md:text-[18px]"><Price p={p} />{(c || oneSize(p)) && <span className={ps.length > 1 || oneSize(p) ? 'max-md:hidden' : ''}> · {[c, oneSize(p) && 'One size'].filter(Boolean).join(', ')}</span>}</p></div>
          <div className="md:col-start-2 md:mt-4"><Add p={p} color={c} onAsk={() => setAsk(a => a + 1)} img={() => box.current!.querySelector(`[data-p="${p.id}"]`)} className="max-md:px-4" /></div>
        </li>))}</ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 md:mt-9 md:block">
        {sized.length > 0 && <Sizes label="Your size" ask={ask} gone={s => !sized.some(x => pick(x.p, x.c, s)?.ok)} />}
        <div className="flex gap-5 md:mt-4">{l.back && <button type="button" className="link" onClick={onTurn}>{turned ? 'See the front' : 'See the back'}</button>}
          <button type="button" className="link" onClick={() => k < looks.length - 1 ? go(k + 1) : toShop()}>{k < looks.length - 1 ? 'Next look' : 'All pieces'}</button>
          {k < looks.length - 1 && <button type="button" className="link max-md:hidden" onClick={toShop}>Skip to all pieces</button>}</div>
      </div>
    </div>
  )
}

function LineUp({ bind }: { bind: (go: (k: number) => void) => void }) {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), hits = useRef<HTMLButtonElement[]>([]), hero = useRef<HTMLDivElement>(null), eng = useRef<ReturnType<typeof startLineup>>(null)
  const [look, setLook] = useState(-1), [last, setLast] = useState(0), [turned, setTurned] = useState<number>(-1), { count, setOpen } = useBag()
  const go = (k: number) => eng.current?.go(k)
  useEffect(() => {
    const e = startLineup({ track: track.current!, hero: hero.current!, canvas: canvas.current!, hits: hits.current, cast: looks, onLook: k => { setLook(k); if (k >= 0) setLast(k); else setTurned(t => { if (t >= 0) eng.current?.turn(t, false); return -1 }) } })
    eng.current = e; bind(e.go); return () => e.stop()
  }, [])
  return (
    <section ref={track} aria-label="The line-up" className="relative" style={{ height: `${100 + looks.length * 72}svh` }}>
      <div className="sticky top-0 h-svh overflow-clip">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
        {looks.map((l, i) => <button key={i} ref={el => { hits.current[i] = el! }} type="button" className="hit" onClick={() => go(i)} aria-label={`${l.alt}. Go to her look.`}><span aria-hidden="true">{by(l.wears[0][0]).name}</span></button>)}
        <div className="card gutter absolute inset-x-0 bottom-0 z-[600] pb-[max(14px,env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-auto md:left-0 md:top-1/2 md:w-[39vw] md:-translate-y-1/2 md:pb-0" inert={look < 0}>
          <LookCard key={last} l={looks[last]} k={last} go={go} turned={turned === last} onTurn={() => { const v = turned !== last; setTurned(v ? last : -1); eng.current!.turn(last, v) }} />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[700] [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <header className="gutter flex h-[76px] items-center gap-6 md:gap-9">
          <a href="#main" aria-label="Ayra The Label, home"><img src={logo} alt="" width={255} height={220} className="h-12 w-auto" /></a>
          <nav aria-label="Main" className="flex gap-5 md:gap-8"><a href="#shop" className="link !no-underline hover:!underline">All pieces</a><a href="#about" className="link !no-underline hover:!underline">About</a></nav>
          {count === 0 && <button type="button" className="link ml-auto !no-underline hover:!underline" onClick={() => setOpen(true)}>Bag</button>}
        </header>
        <div ref={hero} className="gutter">
          <h1 className="big text-[clamp(60px,19.5vw,150px)] md:whitespace-nowrap md:text-[min(11.8vw,19svh)]">Wear what she’s wearing</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-2 md:mt-3"><Sizes label="Your size" /><p className="max-md:hidden">Pick it once, then scroll to meet them one by one.</p></div>
        </div>
      </div>
    </section>
  )
}

const cats = ['Everything', 'Sets', 'Coats and jackets', 'Tops', 'Pants', 'Skirts', 'Blazers', 'Knitwear']
function ShopItem({ p }: { p: Product }) {
  const { size } = useBag(), img = useRef<HTMLImageElement>(null)
  const colors = [...new Set(p.variants.filter(v => v.ok).map(v => v.color))], simple = colors.length === 1 && (oneSize(p) || !!size)
  return (
    <li className="flex flex-col">
      <a href={'#' + p.id} className="piece block grow">
        <span className="relative block aspect-[3/4] overflow-hidden rounded-[14px] bg-[#f3efec]"><img ref={img} src={p.a} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /><img src={p.b} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /></span>
        <span className="mt-3 block font-[560] leading-snug">{p.name}</span><Price p={p} />
      </a>
      <div className="mt-3">{!p.available || simple ? <Add p={p} color={firstColor(p)} onAsk={() => {}} img={() => img.current} className="w-full !px-3" /> : <a href={'#' + p.id} className="btn w-full !px-3" data-off>{colors.length > 1 ? 'Choose colour' : 'Choose size'}</a>}</div>
    </li>
  )
}
function Shop() {
  const [cat, setCat] = useState('Everything'), [mine, setMine] = useState(false), { size } = useBag()
  const fits = (p: Product) => !mine || p.variants.some(v => v.ok && (v.size === 'One size' || !size || v.size === size))
  const list = products.filter(p => (cat === 'Everything' || p.cats.includes(cat) || (cat === 'Pants' && p.id === 'osaka-jorts')) && fits(p)).sort((a, b) => +b.available - +a.available)
  return (
    <section id="shop" className="gutter scroll-mt-0 pb-28 pt-20">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5"><h2 className="big text-[clamp(56px,8vw,124px)]">All pieces</h2>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><Sizes label="Your size" /><label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" checked={mine} onChange={e => setMine(e.target.checked)} className="size-5 accent-ink" />Only what’s in stock</label></div></div>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter the clothes">{cats.map(c => <button key={c} type="button" className="chip" aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>
      <p aria-live="polite" className="mt-6 text-soft">{list.length} {list.length === 1 ? 'piece' : 'pieces'}{mine && size ? ` you can buy in ${size} or one size` : ''}</p>
      <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">{list.map(p => <ShopItem key={p.id} p={p} />)}</ul>
    </section>
  )
}

function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); document.documentElement.style.overflow = document.querySelector('dialog[open]') ? 'hidden' : '' }, [open])
  return ref
}

function PanelBody({ p, shut, seeOn }: { p: Product; shut: () => void; seeOn: (k: number) => void }) {
  const colors = [...new Set(p.variants.map(v => v.color))].filter(Boolean), ok = (c: string) => p.variants.some(v => v.color === c && v.ok)
  const [color, setColor] = useState(() => firstColor(p)), [ask, setAsk] = useState(0), { count, setOpen } = useBag()
  const on = looks.findIndex(l => l.wears.some(w => w[0] === p.img))
  return (
    <div className="grid min-h-full md:grid-cols-2">
      <div className="grid content-start"><img src={shot(p, color)} alt={[p.name, color].filter(Boolean).join(', ')} className="aspect-[3/4] w-full object-cover max-md:max-h-[58svh]" /><img src={shot(p, color) === p.a ? p.b : p.a} alt="" className="hidden aspect-[3/4] w-full object-cover md:block" /></div>
      <div className="p-5 pb-10 md:p-9">
        <button type="button" className="link mb-5" onClick={shut}>Close</button>
        <h2 id="panel-name" className="big !leading-[.96] text-[clamp(36px,3.6vw,54px)]">{p.name}</h2>
        <p className="mt-3 text-[18px]"><Price p={p} /></p>
        {colors.length > 0 && <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Colour"><span className="mr-1 font-[560]">Colour</span>{colors.map(c => <button key={c} type="button" className="chip" aria-pressed={c === color} data-gone={!ok(c) || undefined} onClick={() => setColor(c)}>{c}{!ok(c) && <span className="sr-only"> sold out</span>}</button>)}</div>}
        <div className="mt-4">{oneSize(p) ? <p><span className="font-[560]">Size</span> One size</p> : <Sizes label="Your size" ask={ask} sizes={[...new Set(p.variants.map(v => v.size))].sort((a, b) => ['XS', 'S', 'M', 'L'].indexOf(a) - ['XS', 'S', 'M', 'L'].indexOf(b))} gone={s => !pick(p, color, s)?.ok} />}</div>
        <Add key={color} p={p} color={color} onAsk={() => setAsk(a => a + 1)} className="mt-6 w-full" />
        {count > 0 && <button type="button" className="link mt-2" onClick={() => { shut(); setOpen(true) }}>Go to your bag ({count})</button>}
        <p className="mt-6 max-w-[46ch]">{p.about}</p>
        {on >= 0 && <button type="button" className="link mt-3" onClick={() => { shut(); setTimeout(() => seeOn(on), 60) }}>See her wearing it</button>}
        {p.charts.map(c => <table key={c.of} className="mt-7 w-full text-left tabular-nums"><caption className="pb-2 text-left font-[560]">{c.of}, in cm</caption><thead><tr className="border-b border-ink">{['Size', ...c.cols].map(h => <th key={h} scope="col" className="py-2 font-normal">{h}</th>)}</tr></thead><tbody>{c.rows.map(r => <tr key={r[0]} className="border-b border-line"><th scope="row" className="py-2 font-[560]">{r[0]}</th>{r.slice(1).map((n, i) => <td key={i}>{n}</td>)}</tr>)}</tbody></table>)}
      </div>
    </div>
  )
}
function Panel({ seeOn }: { seeOn: (k: number) => void }) {
  const [p, setP] = useState<Product | null>(null), ref = useDialog(!!p)
  useEffect(() => { const read = () => { setP(products.find(x => '#' + x.id === location.hash) ?? null); ref.current!.scrollTop = 0 }; read(); addEventListener('hashchange', read); return () => removeEventListener('hashchange', read) }, [])
  const shut = () => { setP(null); try { if (products.some(x => '#' + x.id === location.hash)) history.replaceState(null, '', location.pathname + location.search) } catch { /* the frame may refuse */ } }
  return <dialog ref={ref} className="sheet w-[min(100vw,980px)]" aria-labelledby="panel-name" onClose={shut} onClick={e => { if (e.target === e.currentTarget) shut() }}>{p && <PanelBody key={p.id} p={p} shut={shut} seeOn={seeOn} />}</dialog>
}

function BagPanel() {
  const { open, setOpen, lines, setQty, total, checkout, count } = useBag(), ref = useDialog(open), shut = () => setOpen(false)
  return (
    <dialog ref={ref} className="sheet w-[min(100vw,460px)]" aria-labelledby="bag-name" onClose={shut} onClick={e => { if (e.target === e.currentTarget) shut() }}>
      <div className="flex min-h-full flex-col p-5 md:p-8">
        <div className="flex items-center justify-between"><h2 id="bag-name" className="big text-[46px]">Your bag</h2><button type="button" className="link" onClick={shut}>Close</button></div>
        {!lines.length ? <div className="mt-8"><p>Nothing in it yet.</p><button type="button" className="btn mt-5" onClick={() => { shut(); setTimeout(toShop, 60) }}>See all pieces</button></div> : <>
          <ul className="mt-6 grid gap-6">{lines.map(({ p, v, qty }) => (
            <li key={v.id} className="grid grid-cols-[84px_1fr] gap-4"><img src={shot(p, v.color)} alt="" className="aspect-[3/4] w-full rounded-[10px] object-cover" />
              <div className="flex flex-col"><p className="font-[560] leading-snug">{p.name}</p><p className="text-soft">{[v.size, v.color].filter(Boolean).join(', ')}</p>
                <div className="mt-auto flex items-center justify-between"><span className="flex items-center"><button type="button" className="chip !min-w-11 !px-0" aria-label={`${qty === 1 ? 'Remove' : 'One less'} ${p.name}`} onClick={() => setQty(v.id, qty - 1)}>−</button><span className="w-9 text-center tabular-nums" aria-label={`Quantity ${qty}`}>{qty}</span><button type="button" className="chip !min-w-11 !px-0" aria-label={`One more ${p.name}`} onClick={() => setQty(v.id, qty + 1)}>+</button></span><span className="tabular-nums">{money(p.price * qty)}</span></div></div></li>))}</ul>
          <div className="sticky bottom-0 -mx-5 mt-auto bg-white px-5 pb-1 pt-6 md:-mx-8 md:px-8"><p className="flex justify-between border-t border-line pt-4 text-[20px] font-[620]"><span>Total</span><span className="tabular-nums">{money(total)}</span></p><p className="mt-1 text-[15px] text-soft">Delivery is worked out at checkout.</p>
            <Out href={checkout} className="btn mt-4 w-full">Check out {count} {count === 1 ? 'piece' : 'pieces'} at Ayra</Out></div></>}
      </div>
    </dialog>
  )
}
// Only here once there is something in the bag. The header itself never follows the page.
function BagButton() {
  const { count, total, setOpen, said } = useBag()
  return <><p role="status" className="sr-only">{said}</p>{count > 0 && <button type="button" data-bag className="btn fixed right-[max(12px,3vw)] top-3.5 z-50 !min-h-12 !px-5 tabular-nums" onClick={() => setOpen(true)}>Bag {count}<span className="max-md:hidden">&nbsp;· {money(total)}</span></button>}</>
}

function Film() {
  const v = useRef<HTMLVideoElement>(null), chose = useRef<boolean | null>(null), [on, setOn] = useState(false)
  useEffect(() => { const el = v.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches, io = new IntersectionObserver(([e]) => { if (e.isIntersecting && (chose.current ?? !still)) el.play().catch(() => {}); else el.pause() }, { threshold: .2 }); io.observe(el); return () => io.disconnect() }, [])
  return <div className="relative"><video ref={v} src={film} poster={filmStill} muted loop playsInline preload="metadata" width={480} height={856} onPlay={() => setOn(true)} onPause={() => setOn(false)} className="block aspect-[4/5] w-full rounded-[18px] object-cover" aria-label="A model walks through a garden in the black lace vest" /><button type="button" className="btn absolute bottom-3 left-3 !min-h-11 !bg-white !text-ink" onClick={() => { chose.current = !on; if (on) v.current!.pause(); else v.current!.play().catch(() => {}) }}>{on ? 'Pause film' : 'Play film'}</button></div>
}

const strip: StripItem[] = ([[dButtons, 'Domed buttons, denim tabs', '01'], [dLace, 'Lace with a frog closure', '05'], [dSeam, 'A panel seam, thigh to floor', '00'], [dBack, 'Poplin that ends in lace', '07'], [dSuede, 'Suede on plaid wool', '19'], [dVest, 'Four big buttons on crepe', '09'], [dSatin, 'Satin, gathered at the waist', '17'], [dCoat, 'Navy suede, double-breasted', '02'], [dSheen, 'Satin that follows the step', '18']] as const)
  .map(([src, title, p]) => ({ src, title, alt: `Close-up of the ${by(p).name}`, href: '#' + by(p).id }))

export function App() {
  const go = useRef<(k: number) => void>(() => {})
  return (
    <BagProvider>
      <a href="#shop" className="sr-only z-[900] bg-white p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to all pieces</a>
      <main id="main">
        <LineUp bind={f => { go.current = f }} />
        <Shop />
        <section className="pb-24"><h2 className="big gutter mb-8 text-[clamp(44px,5.4vw,84px)]">Up close</h2><LeanStrip items={strip} /></section>
        <section id="about" className="gutter grid items-center gap-x-[6vw] gap-y-10 bg-pink py-[12vh] md:grid-cols-[1.5fr_1fr]">
          <div><h2 className="big text-[clamp(44px,6.4vw,104px)]">From busy mornings to spontaneous evenings</h2><p className="mt-7 max-w-[48ch] text-[18px]">Ayra was born from the lived experience of women balancing multiple roles each day. Chic, simple pieces, made to celebrate women who lead with quiet confidence.</p></div>
          <Film />
        </section>
      </main>
      <footer className="gutter bg-ink pb-10 pt-16 text-white">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr]">
          <div><h2 className="big text-[40px]">Before you buy</h2><p className="mt-4 max-w-[50ch]">Open the parcel while the courier is with you. Exchanges and refunds are asked for within 24 hours, with the piece unworn and its tags on.</p></div>
          <ul>{[['Refund policy', '/policies/refund-policy'], ['Privacy policy', '/policies/privacy-policy'], ['Contact', '/pages/contact'], ['Ayra’s own store', '']].map(([t, u]) => <li key={t}><Out href={store + u} className="link">{t}</Out></li>)}</ul>
        </div>
        <p className="mt-14 max-w-[90ch] border-t border-white/25 pt-6 text-[15px]">Unofficial concept by BRYT WORKS. This is not Ayra The Label’s store, but its checkout button opens the real one. The name, logo, photos and film belong to Ayra The Label. Prices and stock were read from its store on 29 December 2026.</p>
      </footer>
      <Panel seeOn={k => go.current(k)} /><BagPanel /><BagButton />
    </BagProvider>
  )
}
