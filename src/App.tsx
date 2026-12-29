import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from 'motion/react'
import { startRibbon } from './ribbon'
import { by, money, products, store, type Product } from './data'
import { SlatShutter } from './components/ui/slat-shutter'
import { LeanStrip, type StripItem } from './components/ui/lean-strip'
import logo from './assets/logo.webp'
import letters from './assets/letters.svg'
import hero from './assets/cut/03_02.webp'
import denim from './assets/cut/01_02.webp'
import trench from './assets/cut/04_00.webp'
import lace from './assets/cut/16_02.webp'
import morning from './assets/morning.webp'
import evening from './assets/evening.webp'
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

const path = (p: number[][]) => JSON.stringify(p)
const Out = ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener" className={className}>{children}<span className="sr-only"> (opens the Ayra store in a new tab)</span></a>

function Word({ children, p, at }: { children: string; p: MotionValue<number>; at: [number, number] }) {
  const opacity = useTransform(p, at, [0.2, 1])
  return <motion.span style={{ opacity }}>{children} </motion.span>
}
function Say({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null), still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.88', 'end 0.5'] })
  const words = text.split(' ')
  return <p ref={ref} className="display max-w-[17em] text-[clamp(30px,3.7vw,58px)] !leading-[1.14]">{still ? text : words.map((w, i) => <Word key={i} p={scrollYProgress} at={[i / words.length, Math.min(1, (i + 4) / words.length)]}>{w}</Word>)}</p>
}

function Film() {
  const v = useRef<HTMLVideoElement>(null), still = useReducedMotion(), [on, setOn] = useState(false)
  const chose = useRef<boolean | null>(null)
  useEffect(() => {
    const el = v.current!
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && (chose.current ?? !still)) el.play().catch(() => {}); else el.pause() }, { threshold: .2 })
    io.observe(el); return () => io.disconnect()
  }, [still])
  return (
    <div className="relative">
      <video ref={v} data-mask src={film} poster={filmStill} muted loop playsInline preload="metadata" width={480} height={856} onPlay={() => setOn(true)} onPause={() => setOn(false)} className="block aspect-[480/856] w-full object-cover" aria-label="A model walks through a garden in the black lace vest" />
      <button type="button" className="absolute bottom-3 left-3 z-[6] min-h-11 rounded-full bg-white px-5 text-[15px]" onClick={() => { chose.current = !on; if (on) v.current!.pause(); else v.current!.play().catch(() => {}) }}>{on ? 'Pause film' : 'Play film'}</button>
    </div>
  )
}

const Tag = ({ p, light }: { p: Product; light?: boolean }) => (
  <a href={'#' + p.id} className={`group flex items-center gap-4 text-left ${light ? 'text-white' : ''}`}>
    <img src={p.a} alt="" loading="lazy" width={60} height={80} className="h-20 w-15 shrink-0 object-cover" />
    <span><span className="block underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-pink">{p.name}</span><Price p={p} light={light} /></span>
  </a>
)
const Price = ({ p, light }: { p: Product; light?: boolean }) => (
  <span className="block tabular-nums">{money(p.price)}{p.was && <> <s className={light ? 'text-white/75' : 'text-olive'}><span className="sr-only">was </span>{money(p.was)}</s></>}{!p.available && <span className={light ? '' : 'text-olive'}> · Sold out</span>}</span>
)

const wrapA = [[-.75, .02, -60], [.1, .235, -70], [1.15, .28, -60], [1.45, .36, 50], [.7, .43, 90], [-.25, .47, 70], [-.6, .56, -30], [.1, .64, -80], [1.1, .68, -60], [1.4, .76, 50], [.6, .84, 90], [-.4, .9, 70]]
const wrapB = wrapA.map(([x, y, z]) => [1 - x, y, z])
type Look = { img: string; w: number; h: number; alt: string; name: string; line: string; pieces: string[]; flip?: boolean }
const looks: Look[] = [
  { img: denim, w: 640, h: 1846, alt: 'Model in the blue denim jacket and wide pants', name: 'The parade', line: 'Rows of domed buttons and a stand collar. Nobody will ask if you are ready.', pieces: ['01'] },
  { img: trench, w: 579, h: 1716, alt: 'Model in the long brown suede trench coat, belted, over leather pants', name: 'The long way home', line: 'Belted suede over brown leather, for when the air turns and the plans change.', pieces: ['04', '14'], flip: true },
  { img: lace, w: 546, h: 1753, alt: 'Model in the black lace vest and long black wool skirt', name: 'After eight', line: 'Black lace above, a side slit below. It was fine at lunch too.', pieces: ['05', '16'] },
]
function LookRow({ l }: { l: Look }) {
  return (
    <article className="relative gutter grid items-center gap-x-10 gap-y-10 py-[7vh] md:min-h-[112svh] md:grid-cols-2">
      <div className={`flex justify-center ${l.flip ? 'md:order-2' : ''}`}>
        <img src={l.img} alt={l.alt} width={l.w} height={l.h} data-mask data-ribbon={path(l.flip ? wrapB : wrapA)} data-ribbon-small={path((l.flip ? wrapB : wrapA).map(([x, y, z]) => [.5 + (x - .5) * .92, y, z]))} className="h-[86svh] max-h-[1000px] w-auto max-w-none md:h-[98svh]" />
      </div>
      <div className="relative z-[6]">
        <h3 className="display text-[clamp(48px,7vw,112px)]">{l.name}</h3>
        <p className="mt-6 max-w-[34ch] text-[18px]">{l.line}</p>
        <div className="mt-9 grid justify-items-start gap-5">{l.pieces.map(i => <Tag key={i} p={by(i)} />)}</div>
      </div>
    </article>
  )
}

const strip: StripItem[] = ([[dButtons, 'Domed buttons, denim tabs', '01'], [dLace, 'Lace with a frog closure', '05'], [dSeam, 'A panel seam, thigh to floor', '00'], [dBack, 'Poplin that ends in lace', '07'], [dSuede, 'Suede on plaid wool', '19'], [dVest, 'Four big buttons on crepe', '09'], [dSatin, 'Satin, gathered at the waist', '17'], [dCoat, 'Navy suede, double-breasted', '02'], [dSheen, 'Satin that follows the step', '18']] as const)
  .map(([src, title, p]) => ({ src, title, alt: `Close-up of the ${by(p).name}`, href: '#' + by(p).id }))
const cats = ['Everything', 'Sets', 'Coats and jackets', 'Tops', 'Pants', 'Skirts', 'Blazers', 'Knitwear']

function Shop() {
  const [cat, setCat] = useState('Everything')
  const list = products.filter(p => cat === 'Everything' || p.cats.includes(cat) || (cat === 'Pants' && p.id === 'osaka-jorts'))
  return (
    <section id="shop" className="relative z-10 gutter bg-white pb-28 pt-20">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3"><h2 className="display text-[clamp(44px,6vw,92px)]">All the pieces</h2><p aria-live="polite" className="pb-2">{list.length} {list.length === 1 ? 'piece' : 'pieces'}</p></div>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter the clothes">{cats.map(c => <button key={c} type="button" className="chip" aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>
      <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
        {list.map(p => (
          <li key={p.id}><a href={'#' + p.id} className="piece block">
            <span className="relative block aspect-[3/4] overflow-hidden bg-blush"><img src={p.a} alt="" loading="lazy" className={`absolute inset-0 size-full object-cover ${p.available ? '' : 'opacity-60'}`} /><img src={p.b} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /></span>
            <span className="mt-3 block leading-snug">{p.name}</span><Price p={p} />
          </a></li>
        ))}
      </ul>
    </section>
  )
}

function Sheet() {
  const ref = useRef<HTMLDialogElement>(null), [p, setP] = useState<Product | null>(null)
  useEffect(() => {
    const read = () => { const q = products.find(x => '#' + x.id === location.hash); if (q) { setP(q); if (!ref.current!.open) ref.current!.showModal(); ref.current!.scrollTop = 0 } else if (ref.current!.open) ref.current!.close() }
    read(); addEventListener('hashchange', read); return () => removeEventListener('hashchange', read)
  }, [])
  useEffect(() => { document.documentElement.style.overflow = p ? 'hidden' : '' }, [p])
  const shut = () => { setP(null); try { history.replaceState(null, '', location.pathname + location.search) } catch { /* the frame may refuse */ } }
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="sheet-name" onClose={shut} onClick={e => { if (e.target === e.currentTarget) ref.current!.close() }}>
      {p && <div className="grid min-h-full md:grid-cols-[1fr_1fr]">
        <div className="grid content-start"><img src={p.a} alt={p.name} className="aspect-[3/4] w-full object-cover" /><img src={p.b} alt="" className="hidden aspect-[3/4] w-full object-cover md:block" /></div>
        <div className="p-6 md:sticky md:top-0 md:h-fit md:p-9">
          <button type="button" className="link -ml-1 mb-6 px-1" onClick={() => ref.current!.close()}>Close</button>
          <h2 id="sheet-name" className="display text-[clamp(32px,3.4vw,44px)]">{p.name}</h2>
          <div className="mt-3 text-[18px]"><Price p={p} /></div>
          <p className="mt-6 max-w-[44ch]">{p.about}</p>
          {p.colors.length > 0 && <p className="mt-6"><b className="font-medium">Colour:</b> {p.colors.join(', ')}</p>}
          {p.sizes.length > 0 && <div className="mt-5"><p className="font-medium">Sizes</p><ul className="mt-2 flex flex-wrap gap-2">{p.sizes.map(([s, ok]) => <li key={s} className={`flex min-h-11 min-w-11 items-center justify-center rounded-full px-4 shadow-[inset_0_0_0_1px_#d9d5c7] ${ok ? '' : 'text-olive line-through'}`}>{s}{!ok && <span className="sr-only"> sold out</span>}</li>)}</ul></div>}
          {p.charts.map(c => <table key={c.of} className="mt-7 w-full text-left tabular-nums"><caption className="pb-2 text-left font-medium">{c.of}, in cm</caption><thead><tr className="border-b border-ink">{['Size', ...c.cols].map(h => <th key={h} scope="col" className="py-2 font-normal">{h}</th>)}</tr></thead><tbody>{c.rows.map(r => <tr key={r[0]} className="border-b border-[#e4e1d6]"><th scope="row" className="py-2 font-medium">{r[0]}</th>{r.slice(1).map((n, i) => <td key={i}>{n}</td>)}</tr>)}</tbody></table>)}
          <Out href={`${store}/products/${p.id}`} className="btn mt-9 w-full">{p.available ? 'Buy it at Ayra' : 'See it at Ayra'}</Out>
        </div>
      </div>}
    </dialog>
  )
}

// The ribbon exactly as it is drawn in the logo, over and under the letters.
const knot = path(([[690, 44, 60], [765, 28, 60], [850, 57, 60], [928, 116, 60], [985, 200, 60], [997, 268, 50], [968, 358, 10], [900, 420, -40], [805, 445, -60], [715, 428, -60], [645, 378, -20], [570, 292, 40], [508, 208, 70], [452, 151, 70], [402, 124, 70], [353, 140, 60], [343, 192, 40], [368, 268, -30], [425, 345, -60], [500, 432, -20], [548, 488, 60], [600, 555, 60], [645, 625, 30], [674, 692, 10], [662, 742, 0], [622, 755, -20], [570, 730, -40], [492, 637, -60], [420, 537, -60], [342, 466, -60], [232, 436, -10], [135, 458, 60], [58, 528, 60], [20, 618, 10], [30, 700, -60], [84, 778, -30], [165, 827, 40], [255, 852, 60], [345, 846, 60]]).map(([x, y, z]) => [x / 1018, y / 880, z]))

export function App() {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => startRibbon(host.current!), [])
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to the content</a>
      <header className="sticky top-0 z-20 bg-white">
        <div className="gutter flex h-[72px] items-center justify-between gap-5">
          <a href="#main" aria-label="Ayra The Label, top of the page" className="shrink-0"><img src={logo} alt="" width={255} height={220} className="h-13 w-auto" /></a>
          <nav aria-label="Main" className="flex items-center gap-5 md:gap-9"><a className="link !no-underline hover:!underline" href="#looks">Looks</a><a className="link !no-underline hover:!underline" href="#shop">Shop</a><Out href={store} className="link !no-underline hover:!underline max-[420px]:!hidden">Visit the store</Out></nav>
        </div>
      </header>
      <main id="main" className="relative">
        <section className="relative overflow-x-clip md:h-[calc(100svh-72px)] md:min-h-[620px] md:max-h-[1080px]">
          <div className="gutter relative z-[1] pt-[4vh] md:absolute md:inset-0 md:pt-[7vh]">
            <h1 className="display text-[clamp(68px,13.2vw,228px)] !leading-[.86]">The art of<br />being you</h1>
          </div>
          <div className="gutter relative z-[6] mt-6 md:absolute md:bottom-[7vh] md:left-0 md:mt-0">
            <p className="max-w-[25ch] text-[19px] leading-snug">Clothes that move with you from day to night.</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><a href="#shop" className="btn">Shop the pieces</a><a href={'#' + by('03').id} className="link">The skirt in the photo</a></div>
          </div>
          <img src={hero} alt="Model turning in a brown wool skirt and suede coat, one arm out, holding the end of a pink ribbon" width={1016} height={1840} data-mask
            data-ribbon={path([[1.75, -.12, -60], [1.35, .1, -80], [.95, .27, -90], [.55, .36, -90], [.2, .4, -50], [.05, .408, 50], [-.12, .47, 75], [-.17, .59, 70], [.08, .68, 85], [.55, .66, 90], [.98, .7, 60], [1.18, .8, -40], [.95, .89, -80], [.45, .93, -80], [.02, .985, -40]])}
            className="relative z-[2] mx-auto mt-4 h-auto w-[82vw] max-w-[440px] translate-x-[4vw] md:absolute md:bottom-0 md:right-[7vw] md:m-0 md:h-[96%] md:w-auto md:max-w-none md:translate-x-0" />
        </section>

        <section id="about" className="relative gutter grid gap-x-[7vw] gap-y-14 pb-32 pt-[20vh] md:grid-cols-[1.55fr_1fr]">
          <div className="relative z-[6]">
            <h2 className="sr-only">About Ayra The Label</h2>
            <Say text="Ayra was born from the lived experience of women balancing multiple roles each day. Chic, simple, made to move from busy mornings to spontaneous evenings, and to celebrate women who lead with quiet confidence." />
          </div>
          <div className="mx-auto w-full max-w-[400px] md:mt-[16vh]" data-ribbon={path([[-.2, -.16, 0], [-.15, .01, -40], [.4, .12, -90], [1.2, .22, -30], [1.1, .42, 70], [.5, .52, 90], [-.2, .62, 60], [-.4, .78, -40], [.3, .88, -90], [1.1, .96, -40], [.9, 1.16, 0], [.3, 1.36, 0]])} data-ribbon-small={path([[-.2, -.1, 30], [.5, .1, -90], [1.1, .2, -30], [1.04, .42, 70], [.5, .52, 90], [-.05, .62, 60], [-.06, .78, -40], [.4, .88, -90], [1.05, .96, -40], [.9, 1.12, 0], [.3, 1.4, 0]])}><Film /></div>
        </section>

        <SlatShutter label="From busy mornings to spontaneous evenings"
          cover={{ src: morning, at: '60% 35%', alt: 'Model in the striped linen vest leaning on her hand in a sunny garden', title: ['From busy', 'mornings'], link: <Tag light p={by('08')} /> }}
          reveal={{ src: evening, at: '50% 6%', alt: 'Model in the black lace vest and gold bangles against a grey wall', title: ['to spontaneous', 'evenings'], link: <Tag light p={by('05')} /> }} />

        <section id="looks" className="relative overflow-x-clip pt-10"><h2 className="sr-only">Looks</h2>{looks.map(l => <LookRow key={l.name} l={l} />)}</section>

        <section className="relative z-10 bg-white pt-16">
          <div className="gutter mb-10 flex flex-wrap items-end justify-between gap-6"><h2 className="display text-[clamp(44px,6vw,92px)]">Look closer</h2><p className="max-w-[36ch] pb-2">Buttons, lace, seams. Drag the row, or pick a detail to see the whole piece.</p></div>
          <LeanStrip items={strip} />
        </section>

        <Shop />

        <section className="relative gutter overflow-x-clip pb-[16vh] pt-[8vh] text-center">
          <img id="knot" src={letters} alt="The Ayra monogram, tied with a pink ribbon" width={1018} height={880} data-mask data-ribbon-new="whole" data-ribbon={knot} className="mx-auto h-auto w-[min(78vw,78svh)]" />
          <h2 className="display mt-[9vh] text-[clamp(40px,5.4vw,84px)]">Tie it your way</h2>
          <Out href={`${store}/collections/all`} className="btn mt-8">Shop at Ayra</Out>
        </section>
      </main>
      <footer className="relative z-10 gutter bg-ink pb-10 pt-16 text-white">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div><h2 className="display text-[36px]">Before you buy</h2><p className="mt-4 max-w-[46ch]">Open the parcel while the courier is with you. Exchanges and refunds are asked for within 24 hours, with the piece unworn and its tags on.</p></div>
          <ul>{[['Refund policy', '/policies/refund-policy'], ['Privacy policy', '/policies/privacy-policy'], ['Contact', '/pages/contact']].map(([t, u]) => <li key={t}><Out href={store + u} className="link">{t}</Out></li>)}</ul>
          <ul><li><a className="link" href="#looks">Looks</a></li><li><a className="link" href="#shop">Shop</a></li><li><Out href={store} className="link">Visit the store</Out></li></ul>
        </div>
        <p className="mt-14 border-t border-white/25 pt-6 text-[15px]">Unofficial concept by BRYT WORKS. This is not Ayra The Label’s store. The name, logo, photos and film belong to Ayra The Label. Prices and stock were read from its store on 29 December 2026.</p>
      </footer>
      <Sheet />
      <div ref={host} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" />
    </>
  )
}
