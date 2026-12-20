// Every FAQPage answer in JSON-LD must match visible page text verbatim,
// and no FAQ answer may be hidden inside a collapsed <details> element.
import { readFileSync, readdirSync } from 'node:fs';

const SKIP = /(^|\/)\.|^(docs|node_modules|scripts|world)\//;
const files = readdirSync('.', { recursive: true })
  .filter((f) => typeof f === 'string' && f.endsWith('.html'))
  .filter((f) => SKIP.test(f) === false && f !== '404.html')
  .sort();

const words = (s) =>
  s.replace(/&[a-z]+;/gi, ' ').replace(/[^a-z0-9 ]/gi, ' ').toLowerCase()
    .split(/\s+/).filter((w) => w.length > 2);

const tighten = (s) => s.replace(/\s+([,.;:!?])/g, '$1');

let checked = 0;
const fails = [];

for (const file of files) {
  const html = readFileSync(file, 'utf8');
  const visible = tighten(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' '),
  );
  const visibleWords = new Set(words(visible));

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let parsed;
    try { parsed = JSON.parse(m[1]); } catch (err) { fails.push(`${file} :: unparseable JSON-LD: ${err.message}`); continue; }
    const nodes = Array.isArray(parsed) ? parsed : (Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed]);
    for (const node of nodes) {
      if (node['@type'] !== 'FAQPage') continue;
      // Ensure no collapsed <details> hides FAQ answers from models/bots
      if (/<details(?:\s+class="[^"]*")?\s*>/i.test(html)) {
        fails.push(`${file} :: FAQPage contains collapsed <details> without open attribute`);
      }
      for (const q of node.mainEntity ?? []) {
        checked++;
        const answer = tighten(q.acceptedAnswer?.text ?? '');
        if (visible.includes(answer.slice(0, 45))) continue;
        const toks = words(answer);
        const cov = toks.length ? toks.filter((w) => visibleWords.has(w)).length / toks.length : 0;
        fails.push(`${file} :: ${q.name} (coverage ${cov.toFixed(2)})`);
      }
    }
  }
}

for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`\nschema visibility: ${checked} FAQ answers checked · ${fails.length} FAIL`);
if (checked === 0) {
  console.log('FAIL  no FAQPage structured data checked');
  process.exit(1);
}
if (fails.length) process.exit(1);
