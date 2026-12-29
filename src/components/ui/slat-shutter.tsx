/* Adapted from "Slat Shutter Hero" by sajad on 21st.dev: https://21st.dev/@sajad/components/slat-shutter-hero
   Kept: slats parting from the centre and the line-by-line headline. Changed: tokens, image framing, still layout, links. */
import * as React from 'react'
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent, useReducedMotion, cubicBezier, AnimatePresence, type MotionValue } from 'motion/react'

const ease = cubicBezier(0.42, 0, 0, 1)
type Side = { src: string; alt: string; title: [string, string]; at: string; link: React.ReactNode }

function Slat({ index, count, progress, src, at }: { index: number; count: number; progress: MotionValue<number>; src: string; at: string }) {
  const mid = (count - 1) / 2
  const start = 0.14 + (Math.abs(index - mid) / Math.max(mid, 1)) * 0.16
  const end = start + 0.42
  const y = useTransform(progress, [start, end], ['0%', `${index % 2 === 0 ? -104 : 104}%`], { ease })
  const scaleX = useTransform(progress, [start, end], [1, 0.82], { ease })
  return (
    <motion.div aria-hidden className="relative -ml-px h-full overflow-hidden will-change-transform" style={{ y, scaleX, width: `calc(${100 / count}% + 1px)` }}>
      <div className="absolute inset-y-0 bg-cover" style={{ backgroundImage: `url(${src})`, backgroundPosition: at, width: `${count * 100}%`, left: `${-index * 100}%` }} />
    </motion.div>
  )
}

function Headline({ lines }: { lines: [string, string] }) {
  return (
    <motion.p className="display text-[clamp(44px,8.4vw,132px)] text-white" initial="hidden" animate="show" exit="exit" aria-hidden>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.14em] -mb-[0.1em]">
          <motion.span className="block" variants={{
            hidden: { y: '115%' },
            show: { y: '0%', transition: { duration: 0.9, ease: [0.42, 0, 0, 1], delay: 0.08 * i } },
            exit: { y: '-115%', transition: { duration: 0.4, ease: [0.42, 0, 1, 1], delay: 0.05 * i } },
          }}>{line}</motion.span>
        </span>
      ))}
    </motion.p>
  )
}

export function SlatShutter({ cover, reveal, label, slats = 9, length = 3 }: { cover: Side; reveal: Side; label: string; slats?: number; length?: number }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 })
  const [open, setOpen] = React.useState(false)
  useMotionValueEvent(scrollYProgress, 'change', v => setOpen(v > 0.36))
  const scale = useTransform(progress, [0.1, 0.85], [1.16, 1], { ease })
  const now = open ? reveal : cover

  if (reduce) return (
    <section className="relative z-10 grid bg-night text-white md:grid-cols-2">
      <h2 className="sr-only">{label}</h2>
      {[cover, reveal].map(s => (
        <div key={s.src} className="relative h-svh overflow-hidden">
          <img src={s.src} alt={s.alt} className="absolute inset-0 size-full object-cover" style={{ objectPosition: s.at }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent to-60%" />
          <div className="absolute inset-x-0 bottom-0 gutter pb-10"><p className="display text-[clamp(40px,5vw,76px)]">{s.title.join(' ')}</p><div className="mt-5">{s.link}</div></div>
        </div>
      ))}
    </section>
  )
  return (
    <section ref={ref} className="relative z-10 w-full bg-night" style={{ height: `${length * 100}svh` }}>
      <h2 className="sr-only">{label}</h2>
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <motion.img src={reveal.src} alt={reveal.alt} className="absolute inset-0 size-full object-cover" style={{ scale, objectPosition: reveal.at }} />
        <div className="absolute inset-0 flex" role="img" aria-label={cover.alt}>
          {Array.from({ length: slats }, (_, i) => <Slat key={i} index={i} count={slats} progress={progress} src={cover.src} at={cover.at} />)}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-6 gutter pb-10 text-white md:flex-row md:items-end md:justify-between md:pb-14">
          <AnimatePresence mode="wait" initial={false}><Headline key={open ? 'r' : 'c'} lines={now.title} /></AnimatePresence>
          <div className="shrink-0 md:pb-4">{now.link}</div>
        </div>
      </div>
    </section>
  )
}
