# Migration review · 14 December 2026

## Audit and design choices

V3 combined the editor, fragment handling, software rasterizer and WebGL renderer in one page. The custom surfaces repeated the same petal profiles and positions with simplified shading. Fixed layouts, small color changes and limited light transport made surfaces look artificial. Its standalone export and original flower library remain in the legacy file. The migration prioritized believable stills, working gift links, the recipient flow and then optional interactive geometry.

[Virtual Bouquet Maker](https://www.virtualbouquetmaker.com/help) and [BouquetLink](https://bouquetlink.com/) informed the short create-and-share workflow. [FLOWERBX](https://www.flowerbx.com/us/flowers/roses) informed the photographic presentation and wrapping choices. [Poly Haven's CC0 Empodium](https://polyhaven.com/a/flower_empodium) is a groundcover wildflower. It was not a substitute for the desired cut flowers. [SideFX on scattering](https://www.sidefx.com/docs/houdini/solaris/support/sss.html) illustrates the light transport missing from a simple surface shader.

## Review findings

| Perspective | Check or resulting change |
| --- | --- |
| Product | Kept the free gift flow backend-free and retained old links. A new occasion does not overwrite a note. |
| Art direction | Replaced the graphic bow with a silk cutout and lowered the paper edges after screenshot review. |
| UI | Adjusted mobile photo spacing and simplified the primary route into the studio. |
| 3D | Verified a real WebGL2 render in headless Chrome using software graphics. Removed a fallback component that unmounted a working renderer. |
| Architecture | Isolated geometry, codec, sharing and recipient code. Kept edit state local. |
| Performance | Replaced startup canvas work with thumbnails and preloaded a smaller mobile hero. |
| Security | Allowlisted fields, bounded decompression, verified checksums and rendered notes as text. Production npm audit reported zero known vulnerabilities. |
| QA | Corrected a test that matched the Next.js route announcer as well as the fallback alert. |
| Mobile | Checked 390 × 844 and 820 × 1180 layouts alongside 1440 × 960. Reviewed the sticky preview and touch controls. |
| Recipient | Tested keyboard opening, escaped HTML, dialog dismissal, replay and denied media APIs in separate contexts. |

## Production shell measurements

Lighthouse 13.8.0 mobile simulation, local production server, Chrome, one run per version. These are lab observations. Network, hardware and deployment changes can alter the results.

| Metric | Initial migration | Optimized |
| --- | ---: | ---: |
| Performance | 74 | 98 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| First contentful paint | 0.9 s | 0.8 s |
| Largest contentful paint | 3.3 s | 2.4 s |
| Total blocking time | 800 ms | 40 ms |
| Cumulative layout shift | 0 | 0 |
| Transferred | 848 KiB | 437 KiB |

## Verification results

Production build, ESLint, strict TypeScript and all five Node tests passed. Each browser ran the same nine Playwright scenarios against the local production build.

| Browser | Passed |
| --- | ---: |
| Chrome | 9/9 |
| Microsoft Edge | 9/9 |
| Playwright Firefox | 9/9 |
| Playwright WebKit on Windows | 9/9 |

WebKit coverage does not establish a pass on Safari or iOS. V1 recognition was tested at the codec level. A V3 gift also opened in the legacy page in each browser. The happy path for 3D was inspected separately in Chrome. A Three.js clock deprecation warning appeared in the renderer stack.

[Desktop studio](desktopstudio.webp) ? [Mobile studio](mobilestudio.webp) ? [Tablet studio](tabletstudio.webp) ? [3D study](render.webp) ? [Peach palette](peach.webp)

## Limits and next steps

The still view uses one cutout per species, so repeated stems can look similar. The 3D mode is stylized, with procedural surface detail, vertex shading and directional lights. It lacks scan-quality petal transmission, measured material maps and contact shadows. Before expanding the range, source multiple licensed, redistributable cut-stem scans per species with normal, roughness, opacity and thickness maps. Review mesh budgets, compression and true backlighting on real mobile GPUs. Do not treat a model viewer screenshot as evidence of redistribution rights.

The V4 experience omits vases, offline installation, standalone HTML/video exports and the full legacy catalog. Public fragment links depend on the host remaining available. No live external message was sent. The tests simulate clipboard and native sharing, delayed assets and a low CPU core count. Verify physical device interaction, audio quality, QR scanning, real messaging apps and production hosting before a public release.

