# AlphaStudio

Transparent text and background removal for print and merch. Runs entirely in the browser — nothing is uploaded.

- **Text** — 138 free-for-commercial-use fonts in 13 categories, 30+ styles in six categories (Streetwear, 3D & chrome, Luxury, Vintage, Script, Sport), 3D effects (block, shaded, long shadow, stacked, echo lines) and chrome/gold fills, plus "My styles" saved on the device. Export as a transparent PNG at 1×/2×/4× or by print width (10″/12″ at 300 dpi), or as an editable SVG for plain styles.
- **Cutout** — AI background removal, white/black background removal for text and logos, magic wand, erase/restore brush, crop, edge clean-up and sticker outline.

## Run locally

```bash
npm install   # or: bun install
npm run dev   # http://localhost:3000
npm run build # production build in dist/
npm run lint  # type-check
```

Deploys as a static site (e.g. Vercel: framework preset "Vite", output `dist`).

## Licence note

The AI cutout uses `@imgly/background-removal`, which is **AGPL-3.0**. A paid, closed-source product needs IMG.LY's commercial licence or a permissively licensed replacement model.
