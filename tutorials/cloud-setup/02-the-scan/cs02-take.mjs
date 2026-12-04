// Drives one take in Devin Desktop over CDP (port 9335) and logs epoch times of each beat.
// Start state: Agents view > Home, composer set to Local / project folder / Devin Local.
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const out = process.argv[2] || 'beats.json';
const SECRET = process.env.SECRET || 'CS02C_STRIPE_KEY';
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
// keep the (uncaptured) pointer on empty space so nothing shows a hover state
const [vw, vh] = await p.evaluate(() => [innerWidth, innerHeight]);
const park = () => p.mouse.move(vw * 0.49, vh * 0.945, { steps: 6 });

mark('start');
await p.mouse.move(vw * 0.76, vh * 0.58, { steps: 6 });
await sleep(1500);
await p.evaluate(() => document.querySelector('[contenteditable="true"], textarea').focus());
mark('typing');
{ const c = await p.createCDPSession(); await c.send('Input.insertText', { text: '/cloud-se' }); }
await sleep(90);
await p.keyboard.type('tup', { delay: 90 });
await sleep(700);
await p.keyboard.press('Enter');
await sleep(250);
await p.keyboard.press('Enter');
mark('sent');
await waitFor('Scanning your local setup for what to send to Devin Cloud', 20000).catch(() => {});
mark('scanning');
await waitFor('Choose what to send.');
mark('cards');
await sleep(1800);
await click(await waitFor('Bundled plugins'));
await park();
await waitFor('Send to Devin Cloud');
mark('plugins');
await sleep(2200);
await p.evaluate(() => {
  const t = [...document.querySelectorAll('span,div')].find(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === 'Gemini CLI'));
  let e = t;
  while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
  e.scrollTo({ top: e.scrollHeight, behavior: 'smooth' });
});
mark('scrolled');
await sleep(2200);
// Devin Cloud does not list a Copilot plugin, so leave it out to keep the sent and listed counts equal
await p.evaluate(() => document.querySelector('[role="checkbox"][aria-label$="-copilot"]').click());
mark('deselected');
await sleep(1500);
await click(await waitFor('Send to Devin Cloud'));
await park();
mark('sentplugins');
await waitFor('Skip this step');   // the panel moves on to Secrets
mark('secrets');
await sleep(1500);
await p.evaluate(n => document.querySelector(`[aria-label="Add secret ${n}"]`).click(), SECRET);
mark('selected');
await sleep(1800);
await click(await waitFor('Send to Devin Cloud'));
await park();
mark('sentsecret');
await sleep(1500);
// the panel turns into a New tab launcher; close it so the chat shows both cards as Sent
await p.evaluate(() => document.querySelector('[aria-label="Exit full width"]')?.click());
await waitFor('Cloud setup run');
mark('after');
await sleep(3000);
mark('end');
writeFileSync(out, JSON.stringify(beats, null, 1));
await b.disconnect();
