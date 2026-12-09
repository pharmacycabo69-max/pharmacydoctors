# Daily blog post — instructions

Goal: publish ONE new, genuinely useful English article per day for US & Canadian travelers to Los Cabos,
ranking for high-intent searches and leading readers to book (WhatsApp/phone).

## Steps
1. `cd` to the site root (this repository). Run `git pull --rebase` first.
2. Open `.claude/blog/topics.md` and take the first unchecked topic. Skip it if a page with the same intent already exists
   (check `category/blog/index.html` titles).
3. Write the post as JSON in `.claude/blog/published/YYYY-MM-DD-<short>.json` using the format below.
4. Publish: `perl .claude/tools/blogpost.pl .claude/blog/published/<file>.json`
   (creates `/<slug>/`, updates the blog index and `sitemap.xml`).
5. Check internal links: every `href="/..."` you used must exist as a folder with index.html.
6. Mark the topic `[x] YYYY-MM-DD /<slug>/` in topics.md.
7. `git add -A && git commit -m "Blog: <title>" && git push origin main`
   (end the commit message with the Co-Authored-By line used in this repo).

## Hard rules (medical + legal)
- Only use these business facts (never invent prices, stats, awards, reviews, doctor names, or hospital partnerships):
  - Phone/WhatsApp +52 624 226 1023, 24/7, English & Spanish. Email cmccompanydental@gmail.com.
  - Clinic: Francisco I. Madero S/N, Centro, 23450 Cabo San Lucas, B.C.S. (between Vicente Guerrero and Miguel Hidalgo). NEVER mention COFEPRIS or any authorization number.
  - ALL PRICES IN USD, TAX INCLUDED (never write "+ tax"). Doctor: $189 house call (hotel/villa/yacht), $99 at clinic, $59 video consultation. Never promise arrival minutes: write that the arrival time is confirmed when you book and depends on where the guest is staying.
  - IV drips (Rapid Hydration, Hangover Rescue, Myers Cocktail, Immunity Armor, Energy & B12, Performance & Recovery, Beauty Glow): $159 at your door, $129 at the clinic. NAD+ IV $279. Never give doses or ingredient amounts.
  - Groups of 6+: $119 USD per person. Pharmacy delivery free over $99 USD (owner 2026-12-07); 22:00–07:00 may add a fee.
  - Payment (live since 2026-12-07): IV drips and doctor visits booked online are paid 100% when booking by secure card checkout (Stripe), optional tip; if we cannot attend, 100% refund; cancel 24h+ before = 100% refund; later = reviewed case by case. Video, pharmacy, nursing, aesthetics and imaging are quoted and confirmed by the team, not charged online. Never write "no deposit", "no payment in advance" or "pay at the visit". Default sentence: "All prices are in USD with tax included. IV drips and doctor visits are paid in full when you book, by secure card checkout, and if we cannot attend you we refund 100%."
  - Clinic hours: 9 AM–11 PM (owner 2026-12-07). Requests by WhatsApp/phone 24/7; never say the clinic is open 24 hours.
  - Insurance: "We accept international health and travel insurance from the United States and Canada, subject to policy verification and coverage confirmation." Never promise coverage, direct billing or reimbursement; no Mexican national insurance. Link /travel-insurance-doctor-cabo/.
  - Team: Dr. Kevin González Adame (Médico Cirujano y Partero, céd. 14796516, Medical Director); Dra. Myriam Aisse Palacios Alarcón (Médico General, céd. 11664989). Imaging team: Dr. Luis Antonio Camacho Villegas (Radiologist, céd. 4359616) and Jenifer Alexandra Arciga Acosta (Licenciada en Radiología e Imagenología, céd. 13435891, not a physician) — link /x-ray-imaging-cabo-san-lucas/; never publish imaging prices (quote only) and never claim own equipment unless the owner confirms. Never say board-certified.
  - Real reviews only: 4.9 rating; testimonials already on the site (Mike B., Jennifer R., Olivia C., Sarah K., David L., Carlos M.).
- General health information only — no dosing instructions, no diagnosis claims, no "cure" language. Always include
- Never promise availability "now"; say requests are taken 24/7 and the arrival time is confirmed when booking. Never name prescription drugs (e.g. Zofran, Toradol) or give doses; never promise effects (detox, immunity boost, cures).
  clear "when to call 911 / see a doctor" guidance for symptom topics.
- Do not name competitors. Do not use hotel brand names in titles.
- English only, American spelling and units (°F first, then °C; miles).

## Style & SEO
- title ≤ 60 chars with the main keyword near the start ("... in Cabo"); description 140–160 chars with a price or benefit.
- 900–1500 words: intro (2 short paragraphs) → 5–7 H2 sections → FAQ (3–5 Q&As that match real searches).
- Link to 2–4 relevant service pages: /home-doctor-cabo-san-lucas/, /iv-therapy-cabo/, a drip page, /pharmacy-delivery-cabo-san-lucas/,
  /group-iv-therapy-cabo/, /prices/, /book-before-you-arrive/, /san-jose-del-cabo/ — and 1 related blog post.
- Friendly, calm, practical. Short paragraphs, lists where useful.

## Images (pick one that fits; must exist)
/wp-content/uploads/2026/11/og-iv-therapy-cabo.jpg · /wp-content/uploads/2026/11/iv-villa-cabo-arch.jpg ·
/wp-content/uploads/real-iv/real-iv-terrace-villa.jpg · /wp-content/uploads/real-iv/real-iv-poolside.jpg ·
/wp-content/uploads/real-iv/real-iv-living-room.jpg · /wp-content/uploads/real-iv/real-iv-sterile-set.jpg ·
/wp-content/uploads/2026/07/pdh-iv-hangover-preview-lite.jpg · /wp-content/uploads/2026/07/pdh-iv-energy-preview-lite.jpg ·
/wp-content/uploads/2026/07/pdh-iv-immunity-preview-lite.jpg · /wp-content/uploads/2026/07/pdh-iv-myers-preview-lite.jpg ·
/wp-content/uploads/2026/07/health-tips-tourists-cabo-san-lucas.jpg · /wp-content/uploads/2026/08/pharmacies-in-cabo-san-lucas.jpg ·
/wp-content/uploads/2026/08/doctor-pharmacy-support-travelers-cabo.jpg · /wp-content/uploads/2026/10/medical-tips-tourists-cabo-san-lucas.jpg

## JSON format (see .claude/blog/published/*.json for complete examples)
{
  "slug": "lowercase-with-dashes", "date": "YYYY-MM-DD",
  "title": "...", "description": "...", "h1": "...", "eyebrow": "short label",
  "image": "/wp-content/uploads/...jpg", "image_alt": "...",
  "whatsapp": "prefilled WhatsApp message",
  "intro": ["<p> html", "..."],
  "sections": [ { "h2": "...", "p": ["..."], "list": ["..."], "h3": [ {"h": "...", "p": ["..."], "list": ["..."]} ], "p_after": ["..."] } ],
  "faq": [ {"q": "...", "a": "..."} ],
  "related": [ ["/path/", "Label"] ]
}
Inline HTML allowed in text: <strong>, <a href="/...">, &mdash; &ndash; &amp; &deg; entities.
