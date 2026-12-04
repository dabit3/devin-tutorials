// Drives one take in Devin Desktop over CDP (port 9335) and logs epoch times of each beat.
// Start state: Agents view > Home, composer set to Local / project folder / Devin Local.
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const out = process.argv[2] || 'beats.json';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9335', defaultViewport: null });
const p = (await b.pages()).find(p => p.url().includes('workbench'));
const beats = {};
const mark = k => { beats[k] = Date.now() / 1000; console.log(k, beats[k]); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const center = text => p.evaluate(t => {
  const els = [...document.querySelectorAll('span,div,button,p')].filter(e => {
    const r = e.getBoundingClientRect();
    return r.width && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === t);
  });
  if (!els.length) return null;
  const r = els[0].getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2];
}, text);
const waitFor = async (text, ms = 60000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { const c = await center(text); if (c) return c; await sleep(100); }
  throw new Error('timeout waiting for ' + text);
};
const click = async ([x, y]) => { await p.mouse.move(x, y, { steps: 8 }); await p.mouse.click(x, y); };

mark('start');
await sleep(1500);
const box = await p.evaluate(() => {
  const e = document.querySelector('[contenteditable="true"], textarea');
  e.focus(); const r = e.getBoundingClientRect(); return [r.x + 40, r.y + r.height / 2];
});
mark('typing');
{ const c = await p.createCDPSession(); await c.send('Input.insertText', { text: '/cl' }); }
await sleep(90);
await p.keyboard.type('oud-setup', { delay: 70 });
await sleep(700);
await p.keyboard.press('Enter');
await sleep(250);
await p.keyboard.press('Enter');
mark('sent');
await waitFor('Send to Devin Cloud');
mark('cards');
await sleep(3000);
await click(await waitFor('Secrets'));
mark('secrets');
await waitFor('Skip this step');
await sleep(3500);
mark('end');
writeFileSync(out, JSON.stringify(beats, null, 1));
await b.disconnect();
