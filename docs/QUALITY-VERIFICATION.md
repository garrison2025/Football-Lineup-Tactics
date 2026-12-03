# Final quality verification

- Runtime remains dependency-free; Lighthouse, axe and Playwright are installed only in CI with pinned versions. No external account/API or fixed fee is introduced.
- Lighthouse captures lab LCP, CLS and TBT; TBT is not INP. Real-user Core Web Vitals require CrUX or equivalent field data. The preview intentionally remains noindex, so SEO score is not a release gate.
- axe reports WCAG automated findings, not a legal or manual accessibility certification.
- Playwright's Pixel and iPhone profiles are Chromium/WebKit simulations, not actual Android or iOS hardware. Physical device camera/file pickers, touch latency, Safari memory and downloads still require physical verification.
- release.json contains only the deployment commit and route count. A main push checks the public Pages URL against the exact commit; a mismatch is not a successful release.

- Startup reads the active project by ID before the first interactive paint; the loading illustration reserves space only while loading. Mobile pitch dimensions are stable for each orientation. The quality runner reports all four Lighthouse scenarios even when one fails, and fails on any CLS > 0.1 or mobile-engine error. Lighthouse performance 90 remains a target, not a claim of measured field performance.

- Homepage startup loads only the active project; saved project and team lists are read when their panels open. Optional export and crest modules load on demand. The isolated worker still caches them for offline use. Three independent mobile homepage Lighthouse samples report the median against the 90-point goal without hiding individual runs. This is lab testing, not real-user INP. Exact live commit verification has a bounded eight-minute window, explicit no-cache request and no-store release metadata; mismatch is still a failure, not evidence of deployment.
