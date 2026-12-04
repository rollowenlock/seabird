# Seabird — Cookham marketing ledger

4 December 2026 — Initial source and deployment inventory, not a release certification.
Standard: https://github.com/rollowenlock/cookham-platform/blob/main/docs/MARKETING_PROCESS.md
Owner: Cookham studio (proposed operational owner; final approval remains with product owner).

## Positioning (working, not approved campaign copy)

- Audience: Independent professionals and creative studios.
- Benefit: Bring pricing, scope, scheduling, client proposals and agreements together.
- Primary conversion: Create a project and publish a client proposal.
- Preferred/review URL: https://seabird.cookham.co.nz/ (preferred alias; README retains legacy URL)

## Evidence and next actions

| Area | Status | Evidence / next action |
| --- | --- | --- |
| Positioning | Drafted | Above working proposition; validate with owner and current product journey. |
| Content and claims | Review required | Never index or attach analytics to private proposal links or client personal details. Do not imply independently verified e-signatures, payment or unimplemented capabilities. Verify publish and acceptance separately. |
| Search and social | Source audit; incomplete | dist/index.html uses noindex,nofollow and no-referrer, placeholder data favicon and minimal title; lacks descriptive/canonical/social metadata. Preserve noindex on workspace and capability links; use a separate public product page if needed rather than promotional content inside workspace. |
| Structured data | Unverified | Add truthful WebSite/Organization or suitable app-specific schema only on approved public product information; validate rendered JSON-LD. |
| Performance and accessibility | Unverified | Run mobile/desktop lab tests, inspect actual CWV when available, keyboard, zoom, contrast, focus and reduced motion. Record URL/date/revision; no invented scores. |
| Conversion | Unverified | Test primary action and failure states end-to-end with safe test data; distinguish success from click or sign-up. |
| Privacy and analytics | Review required | Preserve existing restrictions; review existing tracking and consent, private routes and data handling. No new tracking activated. Define bounded event and UTM plan; exclude personal data. |
| Release | Deployment record inspected only | Latest Vercel deployment READY (production); both Cookham and seabird-umber.vercel.app aliases present. No HTTP, browser, social-card or user-journey verification performed in this pass. |
| Search Console, Bing, social promotion | Deferred | Domain ownership, final indexability and launch owner approval required. No account creation, DNS, campaigns, spending or index activation in this pass. |

## Maintenance

For each change update this ledger with the commit, test results, URLs, owner and next action. Review after a domain, copy, UI or integration change and monthly after launch. Preserve app-specific design and auth/privacy boundaries. Do not treat a source file or green deployment as verified marketing readiness.

## Source changes — 4 December 2026

- Implemented in [commit acc1972](https://github.com/rollowenlock/seabird/commit/acc1972d41d08f5ba4c8b4f0e9711e3181867aaa): Replaced stale project-notes title and added truthful description and text social metadata; workspace noindex/nofollow and no-referrer unchanged. No share image or favicon added.
- Status: source committed; build, emitted metadata and production verification pending. No launch activation.
