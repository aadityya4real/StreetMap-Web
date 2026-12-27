# StreetMap

An editorial marketing site for the StreetMap Chrome extension. Built with React, TypeScript, Vite, Tailwind CSS and a locally rendered Three.js coastal hero.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000. Run `npm run typecheck` and `npm run build` to validate the production bundle. `npm run preview` serves the built bundle.

## Configuration

Copy `.env.example` to `.env.local` and set `VITE_STREETMAP_EXTENSION_URL` to the official Chrome Web Store listing when available. Without it, installation links open a clearly labelled coming-soon page.

The GitHub, contact and extension privacy-policy destinations are placeholders until official project links are supplied. Product compositions are labelled illustrations pending extension-source verification. Replace them with actual screenshots and verify the feature descriptions when the source is provided.

## Pages

The site includes Explore, Places, Features and About, plus information pages for installation, privacy, contact and the project repository. Configure the production host to serve `index.html` for client-side routes.

## Checks

With the dev server running, run `node scripts/streetmap-smoke.mjs` to check routes, image loading, navigation and layout at desktop, tablet and mobile sizes. Set `STREETMAP_BROWSER` to a Chromium executable if needed.

Editorial photographs are locally hosted copies from Unsplash. Source image IDs are recorded in `public/streetmap-assets/streetmap-credits.txt`.
