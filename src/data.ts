import raw from './products.json'
const files = import.meta.glob('./assets/p/*.webp', { eager: true, import: 'default', query: '?inline' }) as Record<string, string>
// Short lines rewritten from the store's own descriptions.
const about: Record<string, string> = {
  '00': 'High-waisted and wide-legged, with panel seams down the front that hold the shape all the way to the floor.',
  '01': 'A fitted jacket that takes its cue from military bands: stand collar, centre zip, double rows of silver-tone buttons. The high-waisted pants match.',
  '02': 'Soft suede, a structured shape and a fluid drape. It goes from day to evening without a change.',
  '03': 'A soft, breathable wool blend with a fluid drape and a subtle side slit.',
  '04': 'Soft suede, a structured shape and a fluid drape. It goes from day to evening without a change.',
  '05': 'Intricate lace, a mandarin collar and frog-button closures. Delicate, but it keeps its structure.',
  '06': 'Cotton with a little viscose and spandex. High waist, relaxed leg, cut to the knee.',
  '07': 'Crisp cotton poplin from the front, a lace panel when you turn around.',
  '08': 'A striped sleeveless vest with a fitted shape, and high-waisted wide-leg pants. Both in linen.',
  '09': 'A structured vest with a smooth silk lining, paired with high-waisted jorts.',
  '10': 'A structured sleeveless vest with statement buttons and a contoured fit, with matching pants.',
  '11': 'A structured sleeveless vest with statement buttons and a contoured fit, with matching jorts.',
  '12': 'Fluid brown crepe with two ways to button it: high for a sharp line, lower for a softer one.',
  '13': 'A soft, breathable knit that gives warmth without weight. Wear it under a blazer or on its own.',
  '14': 'A clean, tailored cut with a wide leg. Good with a sharp blazer, a soft knit or a silk blouse.',
  '15': 'A soft wool blend with warmth, structure and a tailored drape, in a classic plaid.',
  '16': 'A soft, breathable wool blend with a fluid drape and a subtle side slit.',
  '17': 'Smooth, lustrous satin on a classic bomber shape.',
  '18': 'Smooth satin with a soft sheen, and a rounded leg that gathers at the ankle.',
  '19': 'Soft suede on a classic bomber shape, with clean lines and a structured, relaxed fit.',
}
type Chart = { of: string; cols: string[]; rows: (string | number)[][] }
const charts: Record<string, Chart[]> = {
  '01': [{ of: 'Pants', cols: ['Waist', 'Hips', 'Length'], rows: [['S', 38, 50, 111], ['M', 40, 53, 112], ['L', 42, 56, 113]] }],
  '05': [{ of: 'Vest', cols: ['Bust', 'Hips', 'Length'], rows: [['XS/S', 46, 54, 55], ['M', 49, 57, 58]] }],
  '06': [{ of: 'Jorts', cols: ['Waist', 'Hips', 'Length'], rows: [['S', 38, 54, 58], ['M', 40, 56, 59], ['L', 42, 58, 60]] }],
  '07': [{ of: 'Shirt', cols: ['Bust', 'Hips', 'Length'], rows: [['S/M', 56, 56, 62], ['L/XL', 59, 59, 63]] }],
  '08': [{ of: 'Vest', cols: ['Bust', 'Hips', 'Length'], rows: [['S', 46, 50, 59], ['M', 48, 52, 60], ['L', 52, 54, 61]] }, { of: 'Pants', cols: ['Waist', 'Hips', 'Length'], rows: [['S', 36, 51, 106], ['M', 40, 55, 107], ['L', 42, 59, 108]] }],
}
export type Product = { id: string; img: string; name: string; price: number; was: number | null; sizes: [string, boolean][]; colors: string[]; available: boolean; cats: string[]; a: string; b: string; about: string; charts: Chart[] }
export const products = (raw as unknown as Product[]).map(p => ({ ...p, a: files[`./assets/p/${p.img}a.webp`], b: files[`./assets/p/${p.img}b.webp`], about: about[p.img], charts: charts[p.img] ?? [] }))
export const by = (img: string) => products.find(p => p.img === img)!
export const money = (n: number) => `LE ${n.toLocaleString('en-US')}`
export const store = 'https://ayra-thelabel.com'
