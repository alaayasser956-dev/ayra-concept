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
export type Variant = { id: number; size: string; color: string; ok: boolean }
export type Product = { variants: Variant[]; id: string; img: string; name: string; price: number; was: number | null; sizes: [string, boolean][]; colors: string[]; available: boolean; cats: string[]; a: string; b: string; about: string; charts: Chart[] }
export const products = (raw as unknown as Product[]).map(p => ({ ...p, a: files[`./assets/p/${p.img}a.webp`], b: files[`./assets/p/${p.img}b.webp`], about: about[p.img], charts: charts[p.img] ?? [] }))
export const by = (img: string) => products.find(p => p.img === img)!
// The second photo shows the other colour of these pieces.
const other: Record<string, string> = { '05': 'White', '09': 'Beige', '14': 'Black', '17': 'Black', '18': 'Black' }
export const shot = (p: Product, color: string) => other[p.img] === color ? p.b : p.a
export const firstColor = (p: Product) => { const c = [...new Set(p.variants.filter(v => v.ok).map(v => v.color))]; return c.find(x => x !== other[p.img]) ?? c[0] ?? p.variants[0].color }
export const money = (n: number) => `LE ${n.toLocaleString('en-US')}`
export const store = 'https://ayra-thelabel.com'

const cast = import.meta.glob('./assets/cast/*.webp', { eager: true, import: 'default', query: '?inline' }) as Record<string, string>
const at = (n: string) => cast[`./assets/cast/${n}.webp`]
// Who stands in the line, what she wears from the store, and the colour behind her.
export type Look = { src: string; back?: string; ax?: number; bg: string; alt: string; wears: [string, string][] }
export const looks: Look[] = [
  { src: at('03_02'), ax: .65, bg: '#f4c64f', alt: 'Woman in a brown wool skirt and suede trench coat, one arm out', wears: [['03', 'Brown'], ['04', 'Brown']] },
  { src: at('01_02'), bg: '#a9cbe8', alt: 'Woman in a blue denim jacket with silver buttons and wide denim pants', wears: [['01', '']] },
  { src: at('08_02'), back: at('08_03'), bg: '#f0a6b4', alt: 'Woman in a striped linen vest and wide dark pants, hand in pocket', wears: [['08', '']] },
  { src: at('19_00'), bg: '#e88f6a', alt: 'Woman in a brown suede bomber jacket and plaid wool skirt', wears: [['19', 'Brown'], ['15', 'Gray']] },
  { src: at('07_00'), bg: '#a7c48a', alt: 'Woman in a loose white poplin shirt and jeans', wears: [['07', '']] },
  { src: at('16_02'), bg: '#d9a3cf', alt: 'Woman in a black lace vest and long black wool skirt', wears: [['05', 'Black'], ['16', 'Black']] },
  { src: at('09_03'), bg: '#9fd0c4', alt: 'Woman in a beige crepe vest and matching jorts', wears: [['09', 'Beige']] },
  { src: at('18_01'), bg: '#c9b6e4', alt: 'Woman in a brown crepe blazer and satin balloon pants', wears: [['12', 'Brown'], ['18', 'Brown']] },
  { src: at('06_02'), bg: '#f5b56b', alt: 'Woman in black knee-length jorts and a black tank top', wears: [['06', '']] },
  { src: at('11_01'), bg: '#f2b3a0', alt: 'Woman in a brown sleeveless vest and matching jorts with tall boots', wears: [['11', '']] },
  { src: at('14_03'), bg: '#b7c9d9', alt: 'Woman walking in wide black leather pants and a dark turtleneck', wears: [['14', 'Black']] },
  { src: at('04_00'), bg: '#b9c27a', alt: 'Woman in a belted brown suede trench coat over brown leather pants', wears: [['04', 'Brown'], ['14', 'Brown']] },
]
