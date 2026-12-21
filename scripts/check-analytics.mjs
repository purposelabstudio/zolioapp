// scripts/check-analytics.mjs — blocking analytics & privacy gate for zoliojournal.com.
// Ensures:
//  1. Every indexable core HTML page (excluding world/) loads GoatCounter + single Clarity project (xjkggf7dd9).
//  2. ZERO analytics or session replay trackers exist on any /world/ page (strict privacy & prototype rule).
import { readFileSync, readdirSync } from 'node:fs';

const EXPECTED_CLARITY_ID = 'xjkggf7dd9';
// Privacy-sensitive pages where visitors type private free text: keep cookie-free GoatCounter,
// never load Microsoft Clarity session replay.
const CLARITY_EXEMPT = new Set(['burn-a-thought.html']);
const SKIP = /(^|\/)\.|^(docs|node_modules|scripts)\//;
const allHtml = readdirSync('.', { recursive: true })
  .filter((f) => typeof f === 'string' && f.endsWith('.html'))
  .filter((f) => !SKIP.test(f) && f !== '404.html')
  .sort();

const worldFiles = allHtml.filter((f) => f.startsWith('world/'));
const coreIndexable = allHtml
  .filter((f) => !f.startsWith('world/'))
  .filter((f) => !/<meta[^>]+name="robots"[^>]+noindex/i.test(readFileSync(f, 'utf8')));

const fails = [];
if (coreIndexable.length < 50) fails.push(`vacuous guard: only ${coreIndexable.length} core pages scanned`);

const clarityIds = new Set();
for (const f of coreIndexable) {
  const html = readFileSync(f, 'utf8');
  if (!html.includes('data-goatcounter="https://purposelabstudio.goatcounter.com/count"')) {
    fails.push(`missing GoatCounter :: ${f}`);
  }
  if (CLARITY_EXEMPT.has(f)) {
    if (html.includes('clarity.ms')) fails.push(`Clarity found on privacy-exempt page :: ${f}`);
  } else {
    if (!html.includes('clarity.ms/tag')) fails.push(`missing Clarity :: ${f}`);
    for (const m of html.matchAll(/"clarity",\s*"script",\s*"([a-z0-9]+)"/g)) {
      clarityIds.add(m[1]);
    }
  }
}

if (clarityIds.size !== 1 || !clarityIds.has(EXPECTED_CLARITY_ID)) {
  fails.push(`Clarity project mismatch: found [${[...clarityIds].join(', ')}], expected ${EXPECTED_CLARITY_ID}`);
}

for (const f of worldFiles) {
  const html = readFileSync(f, 'utf8');
  if (html.includes('clarity.ms') || html.includes('goatcounter')) {
    fails.push(`tracking snippet found on privacy-exempt /world/ page :: ${f}`);
  }
}

for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`analytics: ${coreIndexable.length} core pages (GoatCounter + Clarity ${EXPECTED_CLARITY_ID}) · ${worldFiles.length} /world/ pages verified tracker-free · ${fails.length} FAIL`);
if (fails.length) process.exit(1);
