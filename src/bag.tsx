import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { products, store, type Product, type Variant } from './data'

export const SIZES = ['S', 'M', 'L'] as const
export type Line = { p: Product; v: Variant; qty: number }
type Bag = { size: string; setSize: (s: string) => void; lines: Line[]; count: number; total: number; checkout: string; add: (v: Variant, from?: Element | null) => void; setQty: (id: number, q: number) => void; open: boolean; setOpen: (o: boolean) => void; said: string }
const Ctx = createContext<Bag>(null!)
export const useBag = () => useContext(Ctx)
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem('ayra-' + k)!) ?? d } catch { return d } }
const keep = (k: string, v: unknown) => { try { localStorage.setItem('ayra-' + k, JSON.stringify(v)) } catch { /* private window */ } }
const find = (id: number) => { for (const p of products) { const v = p.variants.find(x => x.id === id); if (v) return { p, v } } }

function fly(from: Element) {
  const to = document.querySelector('[data-bag]'); if (!to || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = from.cloneNode() as HTMLElement
  g.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;z-index:60;pointer-events:none;object-fit:cover;margin:0`
  document.body.append(g)
  const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2
  g.animate([{ transform: 'none' }, { transform: `translate(${x * .45}px,${y * .75}px) scale(.8)`, offset: .5 }, { transform: `translate(${x}px,${y}px) scale(.12)`, opacity: .5 }], { duration: 620, easing: 'cubic-bezier(.5,.05,.3,1)' }).finished.finally(() => { g.remove(); to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 260) })
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [size, set] = useState<string>(() => read('size', ''))
  const [items, setItems] = useState<[number, number][]>(() => read<[number, number][]>('bag', []).filter(([id]) => find(id)?.v.ok))
  const [open, setOpen] = useState(false), [said, say] = useState('')
  useEffect(() => keep('bag', items), [items])
  const lines = items.map(([id, qty]) => ({ ...find(id)!, qty }))
  const value: Bag = {
    size, setSize: s => { set(s); keep('size', s) }, lines, open, setOpen, said,
    count: lines.reduce((n, l) => n + l.qty, 0), total: lines.reduce((n, l) => n + l.qty * l.p.price, 0),
    checkout: `${store}/cart/${items.map(i => i.join(':')).join(',')}`,
    add: (v, from) => {
      setItems(l => l.some(i => i[0] === v.id) ? l.map(i => i[0] === v.id ? [i[0], i[1] + 1] : i) : [...l, [v.id, 1]])
      say(`${find(v.id)!.p.name} added to your bag`); if (from) requestAnimationFrame(() => requestAnimationFrame(() => fly(from)))
    },
    setQty: (id, q) => setItems(l => q < 1 ? l.filter(i => i[0] !== id) : l.map(i => i[0] === id ? [id, q] : i)),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
