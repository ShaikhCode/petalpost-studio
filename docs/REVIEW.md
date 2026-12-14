# PetalPost Studio release review

15 December 2026 · Local Next.js production build on Windows

## Approach and research

The initial mobile walkthrough revealed a large amount of space between the envelope heading and bouquet. A second issue was the same frontal flower cutout appearing on every repeated stem. The initial procedural study lacked self-shadowing, detailed surface texture and visible differences between the two sides of a petal.

We kept an editorial homepage with a short route into the studio. A full-screen viewer works best for opening a gift. The editor needs room to compare the bouquet with the available stems. In portrait mode it keeps the preview above the controls.

[Digital bouquet sharing](https://bouquetlink.com/) informed the occasion-to-letter flow. [FLOWERBX arrangements](https://www.flowerbx.com/ae/floral-concierge/statement-arrangements) informed the emphasis on proportion. Comparing Golden Hour with [FNP's sunflower bouquet](https://www.fnp.sg/gift/sunny-hill-20-sunflowers-bouquet) showed the benefit of closer flower heads, variation in petal direction and a tight gathering point. No reference photography ships with the site.

| Option | Decision |
| --- | --- |
| Scanned meshes | [Poly Haven's CC0 Empodium](https://polyhaven.com/a/flower_empodium) depicts a groundcover species. No matching collection of eight verified, redistributable cut flowers was secured. |
| Photographic composition | Default for gifts. Local generated cutouts, alternate views, paper, foliage and satin can be composed on a phone without a GPU scene. |
| Procedural 3D | Optional interactive study with directional shadows, a soft contact shadow, petal rim lighting, veins and speckling. Geometry is free to rotate by drag. |
| Physical transmission | [Light transport through thin material](https://www.sidefx.com/docs/houdini/solaris/support/sss.html) is approximated by the shader. True scattering and scanned texture maps would require further evaluation on mobile hardware. |

## Findings and changes

| Review | Finding and response |
| --- | --- |
| Product | Six occasion recommendations cover the existing gifting themes. Suggestions preserve the current letter until explicitly accepted. |
| Art direction | Replaced hard-edged paper with photographed-style folds. Reviewed the six arrangements against the earlier versions. |
| Botanical rendering | Alternate views for roses, peonies, sunflowers and daisies, layered foliage and closer spacing reduce repetition. |
| Interaction design | Local typography, wrapping and ribbon samples, a compact flower list and a sticky next step on phones. |
| Architecture | Kept local editor state, bounded decoded asset cache and versioned gift codec. The offline exporter is separate from the viewer. |
| Performance | Resized six transparent previews and reduced alpha precision. Removed full-size image requests from the flower picker. |
| Security | Validated fragment and draft data. The offline file uses a restrictive content policy, no scripts and text nodes for names and messages. The production dependency audit reported no known vulnerabilities. |
| QA | Split script-disabled offline interaction from native media verification in a second offline context. A separate textarea label remains stable after typing. |
| Mobile | Throttling revealed a lost click before hydration. Buttons now wait for event handlers. Verified that a bouquet painted with 4x CPU slowdown, 150 ms latency and a 190,000 byte/s download limit in Chrome. |
| Recipient | Reviewed envelope, reveal, letter and replay. Backgrounding stops music. A denied fullscreen request or missing image leaves the letter reachable. |

## Test evidence

Build, ESLint, strict TypeScript and all six Node tests passed. The browser suite exercises the editor, local draft recovery, customization, invalid fragments, shared links in separate sessions, legacy V3 gifts, downloads, denied browser APIs, unavailable assets, slow JavaScript and the WebGL fallback. V1 recognition has unit coverage.

Chrome axe checks returned zero violations under the selected WCAG A/AA rules on home, editor, letter composer, sharing, envelope and opened letter. Automated tests cannot establish full accessibility conformance. Manual Chrome checks exercised the actual 3D view and forced WebGL context loss. The still composition returned after loss.

[Desktop](desktopstudio.webp) · [Tablet](tabletstudio.webp) · [Mobile](mobilestudio.webp) · [3D](render.webp) · [Gift](reveal.webp) · [Letter](note.webp)

## Limitations and next steps

- The still arrangement uses generated photographic-style assets. Some repeated stems share a silhouette. The separate procedural 3D study is stylized and can show intersections at unusual viewing angles. The Three.js dependency stack emits deprecation notices during testing.
- Prioritize verified, redistributable cut-stem scans with normal, opacity and thickness maps before extending the catalogue to orchids and lavender. Vases and a standalone installable PWA are outside this build.
- WebKit on Windows does not establish a pass on native Safari. Test physical phones, audio quality, QR scanning, actual sharing destinations and public HTTPS links before launch. Browser tests use separate contexts and mocked system sharing. No external gift was sent.
- No verified developer profile was available in the independent project. The About panel describes the build and privacy model without external personal links. No hosting project or Git remote was configured.
