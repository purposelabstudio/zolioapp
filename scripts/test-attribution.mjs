// scripts/test-attribution.mjs — blocking store install-attribution gate for zoliojournal.com.
// Verifies every outbound Google Play and Apple App Store link on core pages (and site.js)
// carries valid Play referrer=utm_source=zoliojournal... and Apple pt=129054116&ct=zj_...&mt=8.
import { readFileSync, readdirSync } from 'node:fs';

const SKIP = /(^|\/)\.|^(docs|node_modules|scripts|world)\//;
const files = readdirSync('.', { recursive: true })
  .filter((f) => typeof f === 'string' && f.endsWith('.html'))
  .filter((f) => !SKIP.test(f) && f !== '404.html')
  .sort();

const fails = [];
let playChecked = 0;
let iosChecked = 0;

for (const f of files) {
  const html = readFileSync(f, 'utf8');
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) continue;
  for (const m of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)) {
    const href = m[1];
    if (href.includes('play.google.com/store/apps/details?id=com.purposelab.folio')) {
      playChecked++;
      if (!href.includes('referrer=utm_source%3Dzoliojournal%26utm_medium%3Dwebsite%26utm_campaign%3D')) {
        fails.push(`Play link missing attribution referrer :: ${f} -> ${href}`);
      }
    }
    if (href.includes('apps.apple.com/') && href.includes('id6781551692')) {
      iosChecked++;
      if (!href.includes('pt=129054116') || !href.includes('ct=zj_') || !href.includes('mt=8')) {
        fails.push(`App Store link missing pt=129054116/ct/mt=8 :: ${f} -> ${href}`);
      }
    }
  }
}

const sjs = readFileSync('site.js', 'utf8');
if (!sjs.includes("const APPLE_PT = '129054116'")) fails.push('site.js missing APPLE_PT = 129054116');
if (!sjs.includes('utm_source=zoliojournal&utm_medium=website&utm_campaign=')) fails.push('site.js missing Play referrer builder');

if (playChecked < 5 || iosChecked < 5) {
  fails.push(`vacuous guard: only ${playChecked} Play and ${iosChecked} iOS links checked`);
}

for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`attribution: ${playChecked} Play links · ${iosChecked} App Store links · site.js modal verified · ${fails.length} FAIL`);
if (fails.length) process.exit(1);
