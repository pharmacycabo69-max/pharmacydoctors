# Drafts waiting for medical review

These posts are not published: nothing here is in the site, the blog index or the sitemap (`.vercelignore` excludes `.claude`).
A licensed physician must read each one first. Do not add "medically reviewed by" unless that person really reviewed it.

Do not let the daily blog task publish them. To publish one after review: move the JSON to `.claude/blog/published/`
with the date in its name, delete the `status` field, set `date`, and run `perl .claude/tools/blogpost.pl <file>`.

| Draft | Main search | Why it does not compete with an existing page |
|---|---|---|
| find-english-speaking-doctor-cabo | how to find an English-speaking doctor in Cabo | Informational; the service stays on /home-doctor-cabo-san-lucas/. Expands the short license section of /is-medical-care-in-cabo-safe/ |
| what-to-expect-hotel-doctor-visit-cabo | what to expect from a hotel doctor visit | Process of the visit. /sick-at-resort-…/ is about what to do first; /doctor-house-call-cost-cabo/ is about price |
| doctor-visit-before-flight-home-cabo | doctor before flight home Cabo | No page covers it today. The part on flying with symptoms needs the closest review |
