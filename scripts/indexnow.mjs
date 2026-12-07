// Ported from rmcpharmacy.com scripts/indexnow.mjs (same behaviour; reads sitemap indexes too).
// Tells Bing and the other IndexNow search engines (Bing, Yahoo, DuckDuckGo, Yandex, Seznam; Copilot and ChatGPT
// search draw on Bing's index) which public pages exist, changed or were removed. Google does not read IndexNow.
//   node scripts/indexnow.mjs [--dry-run]                      every page in the sitemap (use sparingly, never daily)
//   node scripts/indexnow.mjs --changed --state=<file> [--dry-run] [--max=100]
//        only pages that are new, changed since the last run, or gone (they now answer 404/410).
//        The first run with no state file only records a baseline and sends nothing. At most --max pages go per run (default
//        100); the rest keep their old fingerprint, so the next run carries them over instead of flooding IndexNow.
// Free and without an account. The key is public by design (public/<key>.txt). An HTTP 200/202 answer means "received",
// never "indexed". Read-only apart from the IndexNow ping.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const host = "www.pharmacydoctors.com";
const key = "1b519863297f446b26739e388c8f8b86";
const dry = process.argv.includes("--dry-run");
const changedMode = process.argv.includes("--changed");
const statePath = (process.argv.find((a) => a.startsWith("--state=")) ?? "--state=.indexnow-state.json").slice(8);
const maxPerRun = Number((process.argv.find((a) => a.startsWith("--max=")) ?? "--max=100").slice(6)) || 100;
const UA = "PD-IndexNow-Sync/1.0";

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const summary = (lines) => process.env.GITHUB_STEP_SUMMARY && appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");

async function locs(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  const xml = await res.text();
  const found = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1].trim()));
  // A sitemap index lists other sitemaps: read each of them.
  if (/<sitemapindex/i.test(xml)) return (await Promise.all(found.map(locs))).flat();
  return found;
}

async function sitemapUrls() {
  const urls = (await locs(`https://${host}/sitemap.xml`)).filter((u) => new URL(u).host === host);
  if (!urls.length) throw new Error("the sitemap lists no pages");
  // Never announce anything robots.txt keeps private.
  const robots = await fetch(`https://${host}/robots.txt`, { headers: { "User-Agent": UA } }).then((r) => r.text()).catch(() => "");
  const blocked = [...robots.matchAll(/^Disallow:\s*(\S+)/gim)].map((m) => m[1]);
  return [...new Set(urls)].filter((u) => !blocked.some((d) => new URL(u).pathname.startsWith(d)));
}

/** What a reader or crawler sees: title, description, canonical, structured data and the visible text of <main>. */
function fingerprint(html) {
  const pick = (re) => re.exec(html)?.[1] ?? "";
  const main = pick(/<main[\s\S]*?>([\s\S]*?)<\/main>/i) || html;
  const text = main.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const ld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join("|");
  const meta = [pick(/<title>([^<]*)/i), pick(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i), pick(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i)].join("|");
  return createHash("sha1").update([meta, ld, text].join("\n")).digest("hex");
}

async function pool(items, worker, size = 8) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const n = i++; out[n] = await worker(items[n]); } }));
  return out;
}

async function post(part) {
  // Up to 3 attempts for network errors and 5xx. A 429 means "slow down": stop and let the next run carry on.
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList: part }),
      });
      if (r.status < 500 && r.status !== 429) return r.status;
      console.warn(`IndexNow answered ${r.status} (attempt ${attempt})`);
      if (r.status === 429) return r.status;
    } catch (e) {
      console.warn(`IndexNow request failed (attempt ${attempt}): ${e}`);
    }
    await new Promise((res) => setTimeout(res, 2000 * attempt));
  }
  return 0;
}

/** True only when IndexNow accepted the URLs (HTTP 200 or 202). */
async function send(urlList) {
  if (!urlList.length) { console.log("Nothing to send."); return true; }
  if (dry) { console.log(`${urlList.length} pages ready (dry run)`); return true; }
  let ok = true;
  for (let i = 0; i < urlList.length; i += 10000) {
    const part = urlList.slice(i, i + 10000);
    const status = await post(part);
    console.log(`${part.length} pages sent: HTTP ${status} (received, not a promise of indexing)`);
    if (status !== 200 && status !== 202) { ok = false; process.exitCode = 1; }
  }
  return ok;
}

const urls = await sitemapUrls();

if (!changedMode) {
  await send(urls);
} else {
  const previous = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : null;
  const pages = await pool(urls, async (url) => {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "manual" });
      return { url, status: r.status, hash: r.status === 200 ? fingerprint(await r.text()) : null };
    } catch {
      return { url, status: 0, hash: null };
    }
  });
  const unreachable = pages.filter((p) => p.status !== 200);
  const current = Object.fromEntries(pages.filter((p) => p.hash).map((p) => [p.url, p.hash]));
  if (unreachable.length) console.warn(`Not 200 right now (kept as they were): ${unreachable.map((p) => `${p.url} ${p.status}`).join(", ")}`);
  const state = { ...current };

  if (!previous) {
    console.log(`No previous state: recorded a baseline of ${Object.keys(current).length} pages and sent nothing.`);
    summary(["### IndexNow", `Baseline recorded: ${Object.keys(current).length} pages. Nothing sent.`]);
  } else {
    const added = Object.keys(current).filter((u) => !(u in previous));
    const modified = Object.keys(current).filter((u) => u in previous && previous[u] !== current[u]);
    // A page that left the sitemap is reported only once it really answers 404 or 410.
    const gone = [];
    for (const u of Object.keys(previous).filter((u) => !urls.includes(u))) {
      const r = await fetch(u, { headers: { "User-Agent": UA }, redirect: "manual" }).catch(() => null);
      if (r && (r.status === 404 || r.status === 410)) gone.push(u);
    }
    const all = [...added, ...modified, ...gone];
    const batch = all.slice(0, maxPerRun);
    const deferred = all.slice(maxPerRun);
    console.log(`New: ${added.length}, changed: ${modified.length}, removed: ${gone.length}${deferred.length ? `, deferred to the next run: ${deferred.length}` : ""}`);
    for (const u of batch) console.log(` - ${u}`);
    const ok = await send(batch);
    // Whatever was not accepted or deferred keeps its old fingerprint (or none), so the next run tries it again.
    for (const u of deferred.concat(ok ? [] : batch)) {
      if (u in previous) state[u] = previous[u];
      else delete state[u];
    }
    for (const u of gone) delete state[u];
    summary(["### IndexNow", `New ${added.length}, changed ${modified.length}, removed ${gone.length}, sent ${ok ? batch.length : 0}, deferred ${deferred.length}.`, ...batch.slice(0, 30).map((u) => `- ${u}`)]);
  }
  // Keep the old fingerprint of pages that could not be read this time, so a hiccup never looks like a change.
  for (const p of unreachable) if (previous?.[p.url]) state[p.url] = previous[p.url];
  if (!dry) {
    mkdirSync(dirname(statePath) || ".", { recursive: true });
    writeFileSync(statePath, JSON.stringify(state), "utf8");
  }
}
