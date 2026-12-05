# Petalpost — Botanical Atelier / V2.0

**Some flowers never wilt.** Send an interactive flower arrangement with a personal message, using a single shareable link.

A standalone, dependency-free HTML application for GitHub Pages or any static host. No build step, accounts, databases, API keys, external fonts, images, or model downloads.

## What changed in V2

- Redesigned botanical atelier presentation, with six backdrops and a larger interactive specimen area.
- Rebuilt flower geometry: layered curved rose petals, deeper tulip cups, denser sunflower florets, petal veins, lily speckling, leaf veins and serrated edges, curved stems and botanical variations.
- New WebGL lighting with soft backlight, satin highlights, procedural surface grain, and mild perspective. WebGL is used when available.
- Replaced the old flat-shaded Canvas fallback with a software 3D rasterizer: interpolated vertex colors and lighting, perspective projection, per-pixel depth testing. The fallback renders at a bounded resolution to reduce CPU cost.
- Stardust mode distributes approximately 42,000 colored particles over the actual mesh surface. Both renderers support it.
- Hand-tied bouquets or individual single specimens, six moods, zoom, drag, keyboard rotation, automatic turntable and a reduced-motion preference.
- All prior gift functionality preserved: personalized names and notes, share links, standalone HTML gift downloads, and 1080 × 1440 PNG postcards.

## Flower collection

Roses, sunflowers, lavender, tulips, lilies, hydrangeas, daisies, cherry blossoms, and a mixed bouquet preset. Choose one type or mix up to five varieties. Single specimen mode displays one type only; switching to the mixed preset or enabling mixing restores bouquet mode.

## Run and publish

1. Extract the ZIP. Open `index.html` in a modern browser for offline use.
2. For public sharing, upload `index.html` and `.nojekyll` to the root of a GitHub repository, for example `petalpost`. Keep this README alongside them.
3. In repository Settings → Pages, choose deployment from the branch containing `index.html` (usually `main`, root folder).
4. Visit the published site, pick flowers and appearance, personalize the gift, and select **Create gift link**. Send the generated URL. Recipients need internet access to open a hosted link initially; the downloaded HTML gift works offline.
5. For offline sharing, choose **Save gift HTML** and send the actual file. The recipient opens it in a browser. Some messaging apps block HTML attachments; send a hosted link or PNG instead.

Existing V1 gift links still use the same `#gift=` format. They open in V2 with the default bouquet and natural art style if those new fields are absent.

## Implementation

- `index.html`: all markup, responsive CSS, controls, flower geometry, vector math, rendering, share/export logic.
- `.nojekyll`: prevents unnecessary Jekyll processing on GitHub Pages.
- `README.md`: documentation.

Each bloom is built from parametric surfaces. The geometry contains positions, normals and vertex colors. WebGL draws shaded triangle meshes or sampled surface points. A Canvas 2D software renderer uses a depth buffer and smooth vertex interpolation when WebGL is unavailable. A simple SVG illustration is available if neither rendering context can be initialized.

The share payload uses UTF-8 JSON encoded as URL-safe Base64 in the URL fragment. It stores only the flower IDs, backdrop, names, message, arrangement and art style, not image data. It is **not encrypted**; anyone with the link can decode the contents. No account or server stores the note. Do not include sensitive personal information. The host may still log ordinary page requests.

PNG export captures the current camera view. Zoom and rotation are local viewing controls, not part of the gift payload. Offline HTML export embeds the same validated payload into a metadata field, making the file self-contained.

## Keyboard and touch

Drag the flower to rotate it. Focus the preview and use arrow keys to rotate, `+` or `-` to zoom. Use the reset button to return to the original composition. On mobile, horizontal dragging rotates while vertical gestures can scroll the page. Reduced-motion users start with rotation paused.

## Validation and limitations

Checked in headless Chromium with the software Canvas renderer: all flower presets, single specimen, mixed bouquet, style and backdrop selection, UTF-8 gift payload, offline HTML export and reload, PNG download, and 390px mobile viewport without horizontal overflow. JavaScript syntax was checked with Node. The browser environment did not expose WebGL or permit navigation to local/hosted test URLs, so native WebGL shader execution, actual hosted-link opening, and system share/clipboard behavior require testing on real devices. The flower models are procedural, stylized botanical 3D rather than photographic scans. Rendering speed depends on device capabilities, especially dense arrangements on the software fallback.
