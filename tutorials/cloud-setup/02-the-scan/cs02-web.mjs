// Drives one web-app shot in Chrome over CDP (port 9336) and logs epoch times of each beat.
// usage: node cs02-web.mjs plugins|secrets beats.json
// Start state: a Chrome profile signed in to app.devin.ai (thequantexplorer), launched with
//   --remote-debugging-port=9336 --force-dark-mode --app=https://app.devin.ai
// The window is put in fullscreen first so no browser chrome is in frame.
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const [shot, out = 'beats.json'] = process.argv.slice(2);
const ORG = 'https://app.devin.ai/org/thequantexplorer';
const SHOTS = {
  plugins: { url: `${ORG}/customize?tab=plugins`, open: 'button[aria-label="Search plugins"]', query: process.env.PROJECT || 'cs02c-ledger' },
  secrets: { url: `${ORG}/settings/secrets?tab=personal`, open: 'input[placeholder="Search secrets"]', query: process.env.SECRET || 'CS02C_STRIPE' },
};
const s = SHOTS[shot];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9336', defaultViewport: null });
const p = (await b.pages()).find(p => p.url().includes('app.devin'));
const c = await p.createCDPSession();
const { windowId } = await c.send('Browser.getWindowForTarget');
await c.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'fullscreen' } });
await sleep(4000); // let the "press and hold esc" hint fade before the beat
const beats = {};
const mark = k => { beats[k] = Date.now() / 1000; console.log(k, beats[k]); };
const [vw, vh] = await p.evaluate(() => [innerWidth, innerHeight]);
const park = () => p.mouse.move(vw * 0.6, vh * 0.97);

await p.goto(s.url, { waitUntil: 'domcontentloaded' });
await p.waitForSelector(s.open, { timeout: 30000 });
await park();
await sleep(2500);
mark('page');
await p.click(s.open);
await park();
await sleep(300);
await p.keyboard.type(s.query, { delay: 70 });
mark('typed');
await sleep(2500);
mark('end');
writeFileSync(out, JSON.stringify(beats, null, 1));
await b.disconnect();
