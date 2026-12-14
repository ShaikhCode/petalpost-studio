# PetalPost Studio

*Some flowers never wilt.*

A premium digital flower-gifting experience. Make a bouquet, write a letter and send a link. Opening a gift requires no account, payment or server-side record.

![Homepage and curated collection](docs/desktophome.webp)

Repository name **petalpost-studio**. This independent Next.js project has no configured publishing destination.

## Quick start

Use Node.js 24 and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open [localhost](http://localhost:3000). No keys or environment file are required. Use a public HTTPS deployment for links that need to work on other devices.

## The studio

Choose one to seven stems from roses, peonies, tulips, daisies, sunflowers, lilies, hydrangeas and anemones. Start from one of six arrangements or edit the default. Change the palette, paper and silk ribbon. Undo and redo cover the last 80 states, including letter edits. The most recent edited draft stays in this browser. Use **Resume draft** or **Delete local draft** on the home screen.

![Golden Hour in the studio](docs/golden-hour.webp)

![All six arrangements](docs/collection.webp)

**View in 3D** opens an optional procedural study. Drag to inspect, then return to the still view. The photographic composite is used in previews, the recipient experience and the bouquet PNG. Its bloom placement differs from the 3D arrangement.

Filter by occasion on the homepage, or expand **Find flowers for an occasion** in the studio. Choosing a recommended arrangement keeps your letter. **Suggest a message** shows a sample before replacing any text.

Add names, a note of up to 660 UTF-16 code units, an occasion, stationery and optional synthesized music. **Preview gift** opens the same envelope and letter the recipient sees. Music and fullscreen require interaction and browser support.

| Envelope | Bouquet reveal | Letter |
| --- | --- | --- |
| ![Envelope](docs/letter.webp) | ![Opened gift](docs/reveal.webp) | ![Letter](docs/note.webp) |

## Sharing and privacy

Copy the URL, share through the system sheet or WhatsApp, or display a QR code. The PNG contains the bouquet alone. **Download offline gift HTML** saves a self-contained, script-free gift with a WebP bouquet, letter, opening and replay controls, and optional embedded music. Open the file in a browser. Some mail clients block HTML attachments. The portable version uses native disclosure and audio controls. Sharing services receive the link when used. Verify the destination before sending.

The V4 link format serializes validated JSON, compresses with zlib and stores base64url data in the URL fragment. Identical gifts produce identical URLs. Links are readable, unsigned and cannot be revoked. Editing creates a new link. The checksum catches corruption and does not authenticate the sender. Avoid sensitive information on shared devices or in gifts. Long messages can exceed the limits of some chat applications or QR scanners.

Recognized V1 and V3 fragments route to the preserved standalone app in [public/legacy.html](public/legacy.html). The original browser storage key is retained for draft compatibility. Existing links need the old origin and path to remain reachable. Moving domains does not automatically migrate them.

## Architecture

- Next.js App Router, strict TypeScript and Tailwind CSS. The shell is statically rendered. State is local to the editor and the URL codec lives in [lib/gift.ts](lib/gift.ts).
- [Bouquet](components/Bouquet.tsx) caches decoded cutouts, tints petals and draws the composition into canvas. The collection uses precomputed WebP thumbnails. Refresh them after changing presets by exporting the corresponding still canvases at 480 pixels square.
- [Scene](components/Scene.tsx) loads Three.js, React Three Fiber and Drei on demand. [Geometry](components/geometry.ts) builds curved surfaces in one vertex-colored mesh. The renderer caps pixel density, reduces detail on small or low-core devices and requests frames during movement. A context failure restores the still.
- [Export](lib/export.ts) builds a detached document with text nodes for personal fields. A restrictive content policy permits only local embedded media and inline styles.
- [Recipient](components/Recipient.tsx) handles Motion transitions, the native letter dialog, Web Audio and fullscreen. [Share](components/Share.tsx) loads QR generation on request.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

With the server running, in another terminal run

```sh
npx playwright install chromium
npm run e2e
```

Set `PETAL_URL` to change the server address and `PETAL_BROWSER` to chrome, msedge, firefox or webkit. Install corresponding browsers first. Browser tests write screenshots and failure traces to ignored test-results. See [review and measurements](docs/REVIEW.md).

## Manual deployment from GitHub

1. When ready to publish, create your own `petalpost-studio` repository on GitHub and import it into Vercel with the Next.js framework preset and repository root as the app directory.
2. Use Node 24, the committed lockfile and the default build and output settings. Keep Vercel system variables enabled. Metadata and the sitemap use VERCEL_PROJECT_PRODUCTION_URL. For other hosts supply that variable as a bare hostname at build time.
3. Test a preview deployment in a fresh browser session. Verify the production domain, the root route, /index.html redirect and /legacy.html. Share gifts from a permanent public domain. Protected preview URLs require access.
4. Promote the reviewed branch. Keep the prior host serving existing paths or set up compatible redirects before retiring it. A static GitHub Pages upload of the repository root will not run this application.

## Contributing

Keep old gift fixtures and version incompatible changes. Add codec and browser coverage for new options. Compare still, 3D and reduced-motion views on phones and desktops. Include source, rights and size information for new assets in [ASSETS.md](ASSETS.md). Run the checks above before opening a pull request.
