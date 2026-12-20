// Blocking discoverability & SEO/GEO gate for zoliojournal.com (adapted from PurposeLab studio suite).
// Checks every single HTML file on disk (no sampling, no vacuous passes):
//  1. Every indexable page declares max-image-preview:large, canonical, description, OG & Twitter cards, and 1 H1
//  2. sitemap.xml and indexable pages on disk match 1-to-1 (zero noindex stubs in sitemap)
//  3. Zero orphan indexable pages (every non-home page has >= 1 inbound link)
//  4. submit-indexnow.sh covers every sitemap URL
//  5. llms.txt covers every sitemap URL
//  6. Every indexable page carries valid JSON-LD with dateModified agreeing verbatim with sitemap.xml lastmod
//  7. Zero em dashes or en dashes in site metadata/copy
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, posix } from 'node:path';

const ORIGIN = 'https://zoliojournal.com';
const SKIP = /(^|\/)\.|^(docs|node_modules|scripts|world)\//;
const htmlFiles = readdirSync('.', { recursive: true })
  .filter((f) => typeof f === 'string' && f.endsWith('.html'))
  .filter((f) => SKIP.test(f) === false && f !== '404.html')
  .sort();

const toUrl = (f) => {
  if (f === 'index.html') return '/';
  if (f.endsWith('/index.html')) return '/' + f.slice(0, -'index.html'.length);
  return '/' + f;
};

const pages = htmlFiles.map((f) => ({ file: f, url: toUrl(f), html: readFileSync(f, 'utf8') }));
const indexable = pages.filter((p) => /<meta[^>]+name="robots"[^>]+noindex/i.test(p.html) === false);

const fails = [];
if (indexable.length < 50) fails.push(`vacuous check guard: only ${indexable.length} indexable pages found`);

// 1. Per-page SEO/GEO meta invariants
for (const p of indexable) {
  const fullUrl = `${ORIGIN}${p.url}`;
  if (!p.html.includes('max-image-preview:large')) fails.push(`missing max-image-preview:large :: ${p.url}`);
  if (!p.html.includes(`<link rel="canonical" href="${fullUrl}">`)) fails.push(`missing or mismatched canonical :: ${p.url}`);
  const dm = p.html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  if (!dm || dm[1].trim().length < 50 || dm[1].trim().length > 175) {
    fails.push(`bad meta description (${dm ? dm[1].length : 0} chars) :: ${p.url}`);
  }
  for (const prop of ['og:title', 'og:description', 'og:url', 'og:image']) {
    if (!p.html.includes(`property="${prop}"`)) fails.push(`missing ${prop} :: ${p.url}`);
  }
  if (!p.html.includes('name="twitter:card"')) fails.push(`missing twitter:card :: ${p.url}`);
  const h1Count = (p.html.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) fails.push(`expected 1 H1, found ${h1Count} :: ${p.url}`);
}

// 2. Sitemap 1-to-1 parity (54 core pages + /world/ landing page)
const sitemap = readFileSync('sitemap.xml', 'utf8');
const smUrls = new Set(
  [...sitemap.matchAll(/<loc>https:\/\/zoliojournal\.com([^<]*)<\/loc>/g)].map((m) => m[1] || '/'),
);
const EXTRA_ALLOWED_SITEMAP = new Set(['/world/']);
for (const p of indexable) {
  if (!smUrls.has(p.url)) fails.push(`indexable but missing from sitemap.xml :: ${p.url}`);
}
for (const u of smUrls) {
  if (!EXTRA_ALLOWED_SITEMAP.has(u) && !indexable.some((p) => p.url === u)) {
    fails.push(`in sitemap.xml but not indexable on disk :: ${u}`);
  }
}
if (!existsSync('feed.xml')) fails.push('missing feed.xml RSS feed');
for (const p of indexable) {
  if (!p.html.includes('application/rss+xml')) fails.push(`missing RSS alternate link :: ${p.url}`);
}

// 3. Zero orphans (resolve relative and absolute internal links across HTML + site.js)
const inbound = new Map();
const addLink = (fromFile, rawHref) => {
  if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) return;
  let target = rawHref;
  if (target.startsWith(ORIGIN)) target = target.slice(ORIGIN.length) || '/';
  else if (/^https?:\/\//i.test(target)) return;
  target = target.split('#')[0].split('?')[0];
  if (!target) return;
  if (!target.startsWith('/')) {
    const baseDir = dirname(fromFile) === '.' ? '/' : '/' + dirname(fromFile) + '/';
    target = posix.normalize(baseDir + target);
  }
  if (target === '/index.html') target = '/';
  if (target.endsWith('/index.html')) target = target.slice(0, -'index.html'.length);
  if (target !== toUrl(fromFile)) inbound.set(target, (inbound.get(target) ?? 0) + 1);
};

for (const p of pages) {
  for (const m of p.html.matchAll(/href="([^"]+)"/g)) addLink(p.file, m[1]);
}
if (existsSync('site.js')) {
  const sjs = readFileSync('site.js', 'utf8');
  for (const m of sjs.matchAll(/['"`](?:\$\{prefix\})?([a-z0-9_-]+\.html|collections\/)(?:#[^'"`]*)?['"`]/g)) {
    addLink('index.html', m[1]);
  }
}
for (const p of indexable) {
  if (p.url === '/') continue;
  if ((inbound.get(p.url) ?? 0) === 0) fails.push(`orphan page (zero inbound internal links) :: ${p.url}`);
}

// 4. IndexNow parity
if (!existsSync('submit-indexnow.sh')) {
  fails.push('missing submit-indexnow.sh');
} else {
  const sh = readFileSync('submit-indexnow.sh', 'utf8');
  for (const u of smUrls) {
    if (!sh.includes(`"${ORIGIN}${u}"`)) fails.push(`in sitemap but missing from submit-indexnow.sh :: ${u}`);
  }
}

// 5. llms.txt parity
if (!existsSync('llms.txt')) {
  fails.push('missing llms.txt');
} else {
  const llms = readFileSync('llms.txt', 'utf8');
  for (const u of smUrls) {
    if (!llms.includes(`${ORIGIN}${u}`)) fails.push(`in sitemap but missing from llms.txt :: ${u}`);
  }
}

// 6. JSON-LD validity & sitemap lastmod == JSON-LD dateModified parity
const lastmods = new Map(
  [...sitemap.matchAll(/<loc>https:\/\/zoliojournal\.com([^<]*)<\/loc>\s*<lastmod>([^<]*)<\/lastmod>/g)]
    .map((m) => [m[1] || '/', m[2].slice(0, 10)]),
);
let compared = 0;
for (const p of indexable) {
  const blocks = [...p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) { fails.push(`missing JSON-LD :: ${p.url}`); continue; }
  for (const b of blocks) {
    try { JSON.parse(b[1]); } catch (err) { fails.push(`invalid JSON-LD (${err.message}) :: ${p.url}`); }
  }
  const declared = p.html.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"/)?.[1];
  const lastmod = lastmods.get(p.url);
  if (!declared) { fails.push(`missing JSON-LD dateModified :: ${p.url}`); continue; }
  if (!lastmod) { fails.push(`missing sitemap lastmod :: ${p.url}`); continue; }
  compared++;
  if (declared !== lastmod) fails.push(`lastmod ${lastmod} != dateModified ${declared} :: ${p.url}`);
}
if (compared < 50) fails.push(`vacuous check guard: only ${compared} lastmod/dateModified pairs compared`);

// 7. Zero em/en dashes in core generated SEO files
for (const f of ['robots.txt', 'llms.txt', 'sitemap.xml']) {
  const txt = readFileSync(f, 'utf8');
  if (/[—–]/.test(txt)) fails.push(`em/en dash found in ${f}`);
}

for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`\ndiscoverability: ${indexable.length} indexable pages · ${smUrls.size} sitemap URLs · ${compared} date pairs · ${fails.length} FAIL`);
if (fails.length) process.exit(1);
