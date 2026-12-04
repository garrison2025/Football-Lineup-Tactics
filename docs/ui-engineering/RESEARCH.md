# UI Engineering V2.0 — research and redesign baseline
Standard source: https://github.com/chenmu2024/Website-Starter-Standard/tree/62fe4b45f6ef71605fbc864c8404636fe52afff3 (read 2026-12-04). Major redesign; do not bypass three prototypes, actual captures, independent review, and evidence validator.
Baseline: production 358d7ead9ba83dfbecc4d97f7ba1e6cb84a112f4, 228 live checks, 48 index-approved routes. Prior candidate 47279026801: mobile lab 99/93/100, median 99; LCP 1956/3155/1204ms; desktop 100, accessibility and SEO 100, CLS 0. Screenshot evidence: run 47278624440, pro-studio-desktop-first-screen.png and pro-studio-android-player-sheet.png. Owner feedback: insufficient visual differentiation. Existing two flanking panels and dense card grid compete with pitch. Preserve 48 routes, 419 keyword strings/493 market observations, EN/ES/PT, title/H1/canonical/hreflang, brand, exports and local storage.
## Frontier research first (5 real products, 4 domains; documentary evidence, not live viewport proof)
| Product/domain | Official evidence, checked 2026-12-04 | Transfer principle | Avoid |
|---|---|---|---|
| Linear / work management | https://linear.app/now/behind-the-latest-design-refresh (2026-03-12), https://linear.app/changelog/2025-10-16-mobile-app-redesign | Predictable command header, less noise, contrast, stable controls | Proprietary identity, glass performance costs |
| Figma / creative editing | https://help.figma.com/hc/en-us/articles/360039832014-Design-prototype-and-explore-layer-properties-in-the-right-sidebar ; https://www.figma.com/blog/making-the-move-to-ui3-a-guide-to-figmas-next-chapter/ | Analogous canvas task: context inspector and detachable toolbar, minimize UI | Copying branding, proprietary fonts or assets |
| Desmos / mathematical tools | https://help.desmos.com/hc/en-us/articles/4406040715149-Getting-Started-Desmos-Graphing-Calculator | Analogous task: immediate editable graph/result with one expression panel | Irrelevant graph UI or dense controls |
| TradingView / finance charting | https://www.tradingview.com/support/solutions/43000703396-drawing-tools-available-on-tradingview/ | Analogous task: organized drawing tools and unobstructed chart interaction | Trading UI jargon and unrelated market data |
| Notion / knowledge workspace | https://www.notion.com/help/workspaces-on-mobile ; https://www.notion.com/help/navigate-with-the-sidebar | Mobile bottom navigation and focused editorial hierarchy | Generic SaaS marketing layout |
Figma, Linear, Notion design analyses also read in VoltAgent/awesome-design-md, respectively design-md/figma/DESIGN.md (75e79fea), design-md/linear.app/DESIGN.md (88bcd11f), design-md/notion/DESIGN.md (7d306bd2). These are community analysis, not product source. Other product release dates UNKNOWN. No third-party assets imported.
Desktop/mobile actual interactive reference captures: NOT RUN; authenticated browser automation unavailable, public documentation reviewed instead. This is a partial research record, not a completed 5/3/2 viewport-evidence gate. 
## Competitor task research (after frontier)
- https://www.buildlineup.com/lineup/64cf8fb4a4ccf5726da300d7: drag players, change position, lineup share.
- https://www.lineup-builder.co.uk/: free formation builder and tactics board; immediate user task.
- https://footballlineupbuilder.com/: select formation, add names, export team sheet; tactics drawing.
- https://formationbuilder.com/en-US: 11/7/5-a-side formations, tactics, multilingual. No new traffic, keyword, ranking or conversion claims.
Competitor docs demonstrate task expectations; interaction timing and visual comparison NOT RUN. Avoid player database/live football APIs; preserve current local tool scope.
## Prototype brief
Operate-first, one action path: choose formation, rename one player, move player and export PNG. Use actual existing app and SVG rather than fabricated controls; all variants share actual project, identical initial data, assets, routes, labels and core logic. A immersive rail + contextual overlay, B one-panel split workbench, C broadcast canvas + lower tray. Compare first viewport, selected/edit state, mobile, export, and layout. Native transitions only; no paid dependencies. Do not expose lab as public production route.
Selected direction and independent review: pending actual captures. No production redesign accepted yet.
