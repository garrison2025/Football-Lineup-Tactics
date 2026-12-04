# Cloudflare preview deployment recovery and release checklist

Observed 2026-12-04 UTC: GitHub main 387e66c803be3cc0f46112c4fb61dfb6d747e2b5 passed check/quality but live-release job 144699417811 repeatedly received c087455a8202325e286e6a602f432735dbd9314a. Cloudflare check was in progress. No authenticated deployment log or rollback access obtained; root cause is not established.

## Recovery (authenticated Cloudflare dashboard)
1. Workers & Pages → football-lineup-tactics → Deployments → inspect latest main deployment and build log. Do not delete active successful deployment.
2. Check production branch main, build command npm run build, output directory dist, root repository directory, supported Node version for pinned sharp (check package engines), and build environment CF_PAGES_COMMIT_SHA. Do not set RELEASE_MODE=production before external release gates. Use npm ci via Pages lockfile install (package-lock committed).
3. Retry latest verified production deployment if it failed or is stuck. Verify /release.json matches exact GitHub main SHA, favicon assets and 48 route HTTP responses. A successful HTTP response alone is insufficient.
4. Rollback drill only after latest build is verified, use previous known-good deployment in the dashboard, record exact previous and restored SHA, then restore newest approved build. No domain migration, deletion, new paid resources or advertising during this drill.

## External gates (not complete)
- Actual custom HTTPS public domain and a distinct ad-free editor origin (separate Pages project from same repo), verified DNS, HTTPS and redirect rules. Register the private editor service worker only there. Test actual origin restrictions, downloads and local backup migration. Public main build must exclude editor storage modules. Follow docs/EDITOR-ISOLATION.md and docs/RELEASE-SEO.md.
- Review true US/GB country-specific SERP and original keyword metric CSV. No rank or indexing guarantees.
- Real Android Chrome and iOS Safari, soft keyboard, full-screen refusal, export and print, real device evidence. Verify desktop Firefox/Edge/Safari where available.
- Commercial name/trademark review and final asset license review. Advertising approval, CMP/ads.txt, consent and ad-blocker tests, no advertising on private editor, share or policy pages. Review contact mailbox and search platform verification before production indexing.
- Monthly job/notification and real rollback evidence; do not mark approvals true solely to enable a production build.

Update: same-SHA dual clean builds are now compared byte-for-byte on one pinned Node/lockfile CI runner, independently for the public preview and isolated editor targets. The live release audit waits for the exact main revision and checks 48 static pages, their 144 original image references and MIME/magic, preview robots/header gates, three aliases, genuine 404, and favicon. Results are retained as GitHub Actions JSON artifacts for 30 days. Monthly jobs run checks without changing repository files or issuing deployment commands. Actual production origin, cross-platform deterministic builds, notification receipt and rollback remain separate evidence.
