// node go.mjs <move|click|hover> "<own text or aria-label>" [index] [seconds] [scope: x>min css]
// Moves the real macOS pointer (eased) to an element of the Devin window on the virtual display and optionally clicks it.
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
const [act, t, idx = '0', dur = '0.7', minx = '-1'] = process.argv.slice(2);
const OX = 1600, OY = 0, Z = 1.728;
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9335', defaultViewport: null });
const p = (await b.pages()).find(p => p.url().includes('workbench'));
const box = await p.evaluate((t, i, minx) => {
  const es = [...document.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.x > minx && r.y >= 0 && r.y < innerHeight && (e.getAttribute('aria-label') === t || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === t)); });
  const e = es[i]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, n: es.length };
}, t, +idx, +minx);
await b.disconnect();
if (!box) { console.log('NOT FOUND', t); process.exit(1); }
const gx = (OX + box.x * Z).toFixed(1), gy = (OY + box.y * Z).toFixed(1);
execFileSync('/tmp/mouse', ['move', gx, gy, dur]);
if (act === 'click') { execFileSync('sleep', ['0.25']); execFileSync('/tmp/mouse', ['click', gx, gy]); }
console.log(JSON.stringify(box));
