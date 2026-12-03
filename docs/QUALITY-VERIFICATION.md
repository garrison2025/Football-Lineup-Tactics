# Final quality verification

- Runtime remains dependency-free; Lighthouse, axe and Playwright are installed only in CI with pinned versions. No external account/API or fixed fee is introduced.
- Lighthouse captures lab LCP, CLS and TBT; TBT is not INP. Real-user Core Web Vitals require CrUX or equivalent field data. The preview intentionally remains noindex, so SEO score is not a release gate.
- axe reports WCAG automated findings, not a legal or manual accessibility certification.
- Playwright's Pixel and iPhone profiles are Chromium/WebKit simulations, not actual Android or iOS hardware. Physical device camera/file pickers, touch latency, Safari memory and downloads still require physical verification.
- release.json contains only the deployment commit and route count. A main push checks the public Pages URL against the exact commit; a mismatch is not a successful release.
