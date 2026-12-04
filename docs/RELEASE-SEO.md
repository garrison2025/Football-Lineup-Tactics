# Release SEO gate

## Approved architecture — 2026-12-04
One Cloudflare Pages project, one GitHub repository, one custom domain https://lineuptactics.com. Run `npm run build` with output `dist`, branch main, Node 22. The editor runs on the existing site origin; no separate editor domain, project, or editor environment variables are required. The optional historical isolated build remains in source for regression tests only, not a release prerequisite. The 48 content routes and existing browser storage keys are unchanged.

Default build remains preview/noindex. Candidate: `RELEASE_MODE=candidate SITE_ORIGIN=https://lineuptactics.com npm run check`. Production: `RELEASE_MODE=production SITE_ORIGIN=https://lineuptactics.com npm run check`. Production requires actual domain, content, locale, rights, HTTP review and explicit approved routes. No editor isolation review is required in single-site mode. Do not mark gates true merely to pass CI. Sitemap and index directives apply only to approved routes.

Advertising: use ordinary official provider integration without custom sandbox or page-range restrictions. No advertising scripts or publisher credentials are introduced by this change. The single-site CSP retains basic object/base/frame protections and does not restrict third-party scripts, images, connections or ad frames. Same-origin scripts can access or change browser-local data; privacy disclosures must accurately describe active providers and applicable consent requirements before activation. Optional legacy isolated builds keep their previous CSP. Do not deploy another project.

Verify actual HTTPS, release.json, candidate routes, sitemap, canonical and reciprocal hreflang before declaring production complete. Use Cloudflare dashboard for www and pages.dev redirects preserving path and query. Monthly GitHub checks remain the maintenance mechanism.
