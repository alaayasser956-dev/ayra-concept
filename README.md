# Ayra The Label, unofficial concept by BRYT WORKS
`npm install`, then `npm run dev` to work on it or `npm run build` for the site in `dist/` (`npm run build -- --mode single` puts everything in one HTML file). Pushing to `main` publishes it; the repo's Pages source must be GitHub Actions.
- `src/lineup.ts`: the line-up. Scroll moves the women from the group shot to the front of the queue.
- `src/data.ts`: who stands in the line, what she wears and the colour behind her (`looks`).
- `src/bag.tsx`: the bag and the shopper's size. Checkout opens Ayra's own store with the pieces filled in.
- `src/components/ui/lean-strip.tsx`: adapted from Lean Strip on 21st.dev.
- `src/products.json`: products, prices, stock and variant numbers read from the store on 29 December 2026.
The header must never follow the page while scrolling.
Name, logo, photos and film belong to Ayra The Label.
