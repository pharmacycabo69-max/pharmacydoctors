# Drafts waiting for medical review

These posts are not published: nothing here is in the site, the blog index or the sitemap (`.vercelignore` excludes `.claude`).
A licensed physician must read each one first. Do not add "medically reviewed by" unless that person really reviewed it.

Do not let the daily blog task publish them. To publish one after review: move the JSON to `.claude/blog/published/`
with the date in its name, delete the `status` field, set `date`, and run `perl .claude/tools/blogpost.pl <file>`.

No drafts are waiting right now.
