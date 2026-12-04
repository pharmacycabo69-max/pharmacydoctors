# Search Console recovery — 2026-12-04

## Root cause (proven)
- On **21 Oct 2026** a **temporary removal** request "URL prefix: `https://pharmacydoctors.com/`" was filed in
  Search Console (domain property `sc-domain:pharmacydoctors.com`). It hid the whole site from Google.
- Impressions went to 0 on 22 Oct 2026. Before that: 636 clicks / 35.7k impressions over 16 months, avg. position ~6,
  peak June 2026 (114 clicks / 6,891 impressions).
- The property was verified from Aug 2026 by a former collaborator's Google account. That account failed
  re-verification on 31 Oct, 2 Nov and 4 Nov 2026, during the handover. The business owner account has been
  verified owner since 31 Oct 2026 and is now the only user.
- **No manual actions. No security issues** (checked 2026-12-04).

## Done 2026-12-04
- **Removal request cancelled** (owner approved in chat). Status shows "Solicitud cancelada".
- Sitemap `https://www.pharmacydoctors.com/sitemap.xml` is already submitted: status OK, 78 URLs, last read 3 Dec 2026.
- Homepage URL inspection: "La URL está en Google" (indexed). The daily "Request indexing" quota was already used.
- Branch `seo-redirects`: 301/308 to the closest equivalent page for all **49 URLs** that GSC reports as 404.
  - Old Yoast/WP sitemaps now go to `/sitemap.xml`.
  - `/comments/feed/` now goes to the blog instead of a 404.
  - See `docs/REDIRECT_MAP.csv`. All 49 were verified on the preview (redirect, then 200).

## Index status (GSC, last update 29 Nov 2026)
- 60 indexed, 202 not indexed:
  - 404: 49 (fixed on branch);
  - redirect: 15 (expected);
  - alternate with canonical: 5 (expected);
  - noindex: 2 (404.html and similar, expected);
  - crawled, not indexed: 99;
  - discovered, not indexed: 27;
  - Google chose a different canonical: 5.
- The old `https://pharmacydoctors.com/sitemap_index.xml` (3,019 URLs, WordPress era) still shows in GSC as
  "couldn't fetch". After the redirects go live, delete that entry in GSC → Sitemaps.
- A "structured data could not be parsed" notice was received on 16 Nov 2026. The report gave HTTP 500 when opened;
  re-check later.

## Next (owner-gated where noted)
1. Owner approves `seo-redirects` → merge to `main` (production).
2. Day +1: request indexing (≈10/day quota). Order: `/`, `/home-doctor-cabo-san-lucas/`, `/iv-therapy-cabo/`,
   `/group-iv-therapy-cabo/`, `/pharmacy-delivery-cabo-san-lucas/`, `/prices/`, `/book/`, `/es/`,
   `/video-doctor-consultation-cabo/`, `/house-call-doctor-cabo/`.
3. After the redirects deploy: in GSC → Pages → 404 → "Validar corrección", and remove the old sitemap_index entry.
4. Measure at 7/14/30/60/90 days: impressions, clicks, indexed pages, and the top 20 pre-drop queries.
