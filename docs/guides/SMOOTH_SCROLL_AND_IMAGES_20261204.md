# Reference scrolling and image rendering — 4 December 2026

## What the supplied design actually did

Recovered `new_design` from Git commit `ad1dc03` into an isolated temporary directory for inspection/building. It is not restored as a runtime dependency or dummy app in this repository. Its scrolling uses Lenis, `lerp:0.12`, `wheelMultiplier:0.9`, a single GSAP ticker and ScrollTrigger synchronization. Fine pointers get eased wheel movement; touch and reduced-motion visitors use native scrolling. Its Next configuration enables sized WebP/AVIF image optimization.

The connected app had much larger direct-source image work after hosted optimization was disabled. The previous native-scroll change removed the requested easing without addressing that rendering cost. This release restores the reference wheel settings and retains the existing visual animations, fonts and theme.

The prototype runs on a different Next version and uses static/dummy catalog data. Its runtime is useful for checking the reference interaction, not an identical numerical benchmark of the connected application. The controlled image experiment below uses the actual connected app on both sides.

## Image optimization affects scrolling, not just page loading

Several packshots are 4,724 × 4,724 pixels. A 750 KB compressed file at that size represents about 89 MB of raw RGBA pixels before any browser-specific downsampling, caching or texture decisions. Rendering it in a small card does not change the original file's dimensions. Actual resident memory was not measured; raw-pixel totals below describe source image volume, not browser RAM consumption.

Chrome can need to decode/raster images again as they enter view or as decoded resources are evicted. In the direct-image shop repeat-scroll trace, 21 `Decode Image` events added up to roughly 1.49 seconds of decode work even though the page had already been scrolled. These durations can span parallel workers and are not equivalent to elapsed wall time.

### Controlled image A/B

Production app, 1440 × 900 viewport, normal CPU speed, same catalog, layout, reference Lenis settings and down/up gestures. Page loading was excluded. Both original buffers and responsive buffers were prepared before the measured interval; the responsive condition substituted locally resized WebP bytes capped at 960 px wide. Network download latency and server resizing were not counted as browser scrolling work. Analytics consent was enabled but analytics requests were intercepted to prevent QA writes. No Vercel optimization requests or production setting changes were used.

| First scroll | Original images: long tasks >50 ms | Resized images: long tasks >50 ms | Original largest moving-frame gap | Resized largest moving-frame gap |
| --- | ---: | ---: | ---: | ---: |
| Home | 1 | 0 | 116.5 ms | 41.7 ms |
| Shop | 11 | 0 | 158.1 ms | 8.9 ms |
| Amber Oud PDP | 2 | 0 | 175.1 ms | 8.9 ms |

The shop's unique delivered sources represented about 1,059 MiB of raw pixels versus 84 MiB with the resized buffers. Compressed image payloads were about 10.51 MiB versus 0.93 MiB. The PDP was about 460 MiB versus 32.5 MiB of raw pixels. These are controlled local/headless measurements, not a universal FPS or memory guarantee. The experiment isolates media size; it does not claim that switching a configuration flag alone always produces those exact numbers.

## Production implementation without Vercel image quota

`images.unoptimized:true` stays enabled. `npm run build` runs `scripts/build-media-variants.mjs` first. It prepares WebP files at 160, 480, 960 and 1600 px widths, without enlarging or cropping the original. Quality is 84. Large pixel dimensions and oversized compressed files are handled; already small files, SVG, animation and video are left alone.

- Read active public products/options, banners, collection and lineup artwork. Never use a service key or read customer records. Original DB URLs and Storage objects are not modified.
- Allow remote fetching only from the configured Supabase project's public Storage paths. Local files must remain inside `public`; generated assets cannot recurse into themselves. Apply source-byte and pixel limits.
- Store generated files in `public/media-derived/` with content-hashed names and immutable caching. Store reusable build artifacts under `.next/cache/storefront-media/`. Currently 111 source image URLs have prepared variants. This uses ordinary build CPU and static hosting/bandwidth, not Vercel Image Optimization quota.
- Read the build manifest once on the server and provide it to the storefront image primitive. Native `picture/srcset/sizes` chooses the appropriate static file. There is no new per-image API, runtime resizing or database request while browsing.
- Preload the responsive source, not the full-size fallback as well. Hide the nonvisual `source` element explicitly when using `display:contents`; otherwise it can become an extra grid cell in stacked cards. Existing card heights and geometry are verified.
- Missing/failed derivatives fall back to the original image. Full-resolution PDP zoom remains an explicit, original-image view. Originales keeps its existing image component behavior and historical presentation.
- The hero's responsive image remains underneath its video as the poster. Do not also set the full-resolution source as a video `poster`, which would defeat the responsive selection by downloading another original.

**CMS behavior:** a new source URL still displays immediately through the original-image fallback. Static variants for newly uploaded images are prepared on the next build. Existing uploaders use unique paths; replacing bytes at the same URL also needs a rebuild to refresh this snapshot. Use `npm run media:build` to prepare files manually, then restart a running local server if its manifest was already loaded. Production deployment should use `npm run build` so preparation runs automatically. Generated assets are ignored by Git and created during the build.

## Smooth-scroll and animation work

- One Lenis instance and one prioritized GSAP ticker, using the supplied easing values. No duplicate automatic RAF loop. Observe the growing body and use the recommended Lenis CSS so streamed/late content remains reachable.
- Keep page scroll locking and independent scrolling in dialogs/listboxes/drawers. Clean up the instance, observers and ticker on route departure; respond to reduced-motion/pointer changes. Preserve Next's native back/hash positioning when cancelling old inertia.
- Carousel copies marked `inert` do not get their own entrance animation queues. The visible cards retain their choreography.
- Alternate packshots require a short mouse dwell and do not start while Lenis is scrolling. Cards moving beneath a stationary pointer no longer trigger a wave of secondary image requests. Keyboard focus remains supported.
- Preserve observer-based navbar themes, disabled grid viewport prefetch, offscreen video pause and the existing consent/tracking/ranking logic. No tracker was switched off to achieve the result.
- Share hydration/media snapshots with React's external-store hook rather than separate synchronous mount state effects in the touched hero/bag components.

## Verification and reproduction

Production build, TypeScript and changed-file lint passed. Automated suite: 184 passed, one optional browser-dependent check skipped. Browser regressions cover easing over multiple frames, footer/late-content reachability, no duplicate scroll listeners, dynamic reduced motion, overlay lock/release, paused offscreen videos, hover loading, static-image selection/cache headers, forced derivative failure fallback and zero `/_next/image` requests. Desktop/mobile V2 checks cover typography, contact, notes, checkout and Originales isolation. No orders, messages, logins or customer preference mutations were used.

Run a production preview with `npm run start -- --port 3100`. Browser tools use `REDESIGN_PLAYWRIGHT_MODULE` to locate an installed Playwright module and `REDESIGN_QA_URL=http://localhost:3100`. Relevant scripts:

- `tests/smooth-media.browser.cjs`
- `tests/scroll-performance.browser.cjs`
- `tests/redesign-v2.browser.cjs`
- `scripts/profile-scroll-media.cjs` — `SCROLL_MEDIA_MODES=direct,responsive` for the controlled image experiment; `as-served` for the deployed asset path. Set `SCROLL_MEDIA_TRACE=1` for decode/raster/paint totals, `SCROLL_MEDIA_CPU=4` for throttling and `SCROLL_MEDIA_OUTPUT` for a JSON artifact. `SCROLL_MEDIA_PATHS` selects routes. Run profiling without competing builds/tests/browser jobs.

Headless frame scheduling, hardware, image cache state and networks vary. Keep measured limitations visible rather than promising zero missed frames for arbitrary devices/content.

### Actual static-asset production run

This follow-up used the actual generated files, with no image-response substitution. Source dimensions were inspected from image responses the browser actually selected, after each timed interval; `img.src` alone can point to a large fallback that `picture/srcset` never downloaded.

| Main app, normal CPU | Long tasks, first/repeat | Largest moving-frame gap, first | Largest moving-frame gap, repeat |
| --- | ---: | ---: | ---: |
| Home | 0 / 0 | 208.1 ms | 25.0 ms |
| Shop | 0 / 0 | 8.9 ms | 9.2 ms |
| Amber Oud PDP | 0 / 0 | 16.6 ms | 9.2 ms |

Selected image sources represented about 49.1, 30.7 and 33.1 MiB of raw pixels respectively, with no broken images. The reference's repeat passes recorded largest moving-frame gaps of 58.4 ms on home and 9.1 ms on shop; its cold first passes also had rendering gaps. Those are contextual measurements across different apps/catalogs, not proof of identical frame scheduling.

The 4× CPU stress run still showed gaps: roughly 275/92/100 ms at worst on first home/shop/PDP passes, and 183/83/92 ms on repeated passes. Image sizing removes the demonstrated dominant decode cost; it does not eliminate all video, animation, browser or hardware limits. Full-resolution zoom was separately checked: normal gallery used the 960px static file, while zoom loaded the original 4,724px source. The detailed-notes anchor also remained functional.

## Primary references

- [Lenis: GSAP integration and setup](https://github.com/darkroomengineering/lenis) — shared ticker, ScrollTrigger synchronization and recommended CSS.
- [web.dev: image performance](https://web.dev/learn/performance/image-performance) — responsive images, formats and large-image decoding.
- [web.dev: optimized image policies](https://web.dev/articles/image-policies) — excess source pixels waste network and device memory.
- [Chromium: compositor architecture](https://github.com/chromium/chromium/blob/main/docs/how_cc_works.md) — image decode work and raster scheduling.
