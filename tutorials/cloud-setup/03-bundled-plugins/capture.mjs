// One real take of /cloud-setup -> Bundled plugins -> leave Gemini CLI out -> Send to Devin Cloud,
// then the Devin web app (kiosk Chrome on the same display) -> Plugins -> search the repo -> open the Claude Code plugin -> open the Devin plugin.
// WEB_ONLY=1 records just the web app part.
// Records the 4K virtual display with ffmpeg and logs event times to raw/take.events.json (edit.py cuts on them).
import { spawn, execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
import puppeteer from 'puppeteer-core';
const OX = 1600, OY = 0, K = 1.44, WK = 1.5, DEV = +(process.env.DEV || 1);
const WEB = process.env.WEB || 'http://127.0.0.1:29230', WEB_PID = process.env.WEB_PID, ORG = process.env.ORG || 'thequantexplorer', REPO = process.env.REPO || 'fairshare', WEB_ONLY = !!process.env.WEB_ONLY;
const OUT = process.env.OUT || (WEB_ONLY ? 'raw/web.mp4' : 'raw/take.mp4');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = WEB_ONLY ? null : await puppeteer.connect({ browserURL: 'http://127.0.0.1:9335', defaultViewport: null });
const p = b && (await b.pages()).find(p => p.url().includes('workbench'));
const wb = await puppeteer.connect({ browserURL: WEB, defaultViewport: null });
const w = (await wb.pages()).find(p => p.url().startsWith('https://app.devin.ai'));
const mouse = (...a) => execFileSync('tools/mouse', a.map(String));
const ev = []; let t0;
const log = (name, extra = {}) => { const e = { name, t: (Date.now() - t0) / 1000, ...extra }; ev.push(e); console.log(JSON.stringify(e)); };
const text = () => p.evaluate(() => document.body.innerText);
const until = async (ms, f) => { const s = Date.now(); while (Date.now() - s < ms) { if (await f()) return true; await sleep(250); } return false; };
const find = fn => p.evaluate(fn);
const go = async (pt, dur = 0.7) => { mouse('move', OX + pt.x * K, OY + pt.y * K, dur); };
const click = async (pt, name, dur = 0.7, k = K) => { mouse('move', OX + pt.x * k, OY + pt.y * k, dur); await sleep(260); log(name, { css: pt }); mouse('click', OX + pt.x * k, OY + pt.y * k); };
const center = (pg, sel, txt) => pg.evaluate((sel, txt) => { const e = [...document.querySelectorAll(sel)].find(e => e.checkVisibility() && (!txt || e.textContent.trim() === txt)); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel, txt);
if (!WEB_ONLY) { execFileSync('osascript', ['-e', 'tell application "Devin" to activate']); await sleep(1500); } // back from Ghostty's space
mouse('move', 800, 600, 0.05);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '1', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${DEV}:none`, '-c:v', 'h264_videotoolbox', '-b:v', '70M', '-g', '60', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const bail = e => { console.error(e); ff.stdin.write('q'); ff.on('exit', () => process.exit(1)); };
process.on('unhandledRejection', bail); process.on('uncaughtException', bail);
t0 = Date.now(); await sleep(2500); log('start');
if (!WEB_ONLY) {
const composer = await find(() => { const e = [...document.querySelectorAll('[contenteditable=true],textarea')].find(e => e.getBoundingClientRect().width > 300); const r = e.getBoundingClientRect(); return { x: r.x + 120, y: r.y + r.height / 2 }; });
await click(composer, 'composer', 0.9); await sleep(350);
log('type');
for (const ch of '/cloud-setup') { await p.keyboard.sendCharacter(ch); await sleep(55); }
await sleep(450); log('enter'); await p.keyboard.press('Enter');
await sleep(500); if (/cloud-setup/.test(await find(() => [...document.querySelectorAll('[contenteditable=true],textarea')].map(e => e.innerText || e.value).join('')))) { log('enter2'); await p.keyboard.press('Enter'); }
await sleep(500); mouse('move', 800, 600, 0.05); await sleep(300); log('sent');
if (!await until(240000, async () => /needs your review|Click a card/.test(await text()))) throw new Error('no cards'); log('cards'); await sleep(1400);
const card = await find(() => { const es = [...document.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === 'Bundled plugins') && e.getBoundingClientRect().width); es.sort((a, c) => a.getBoundingClientRect().x - c.getBoundingClientRect().x); const r = es[0].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 + 6 }; });
await click(card, 'card', 0.9);
await until(30000, async () => /Select all/.test(await text())); log('panel'); await sleep(1600);
const cb = await find(() => { const t = [...document.querySelectorAll('*')].find(e => [...e.childNodes].some(n => n.nodeType === 3 && /-gemini$/.test(n.textContent.trim())) && e.checkVisibility()); let e = t; while (e && !e.querySelector('[role=checkbox],input[type=checkbox],button[aria-checked]')) e = e.parentElement; const c = [...e.querySelectorAll('[role=checkbox],input[type=checkbox],button[aria-checked]')].find(c => c.getBoundingClientRect().width) ; const r = (c.getBoundingClientRect().width ? c : c.parentElement).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
await click(cb, 'uncheck', 1.0); await sleep(1500);
const send = await find(() => { const e = [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Send to Devin Cloud' && e.checkVisibility() && (() => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })()); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
if (send.y > 740) throw new Error('send offscreen ' + JSON.stringify(send));
await click(send, 'send', 1.0);
await until(180000, async () => /Sent|Partially failed|Sending failed/.test((await text()).replace(/Send to Devin Cloud/g, ''))); log('result');
const plugins = w.goto(`https://app.devin.ai/org/${ORG}/customize?tab=plugins`, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
await sleep(800); await go({ x: send.x - 120, y: send.y - 260 }, 1.2); await sleep(2600); await plugins; log('desk_end');
} else await w.goto(`https://app.devin.ai/org/${ORG}/customize?tab=plugins`, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
// hard cut target: the web app, already loaded, brought to the front of the same display
execFileSync('osascript', ['-e', `tell application "System Events" to set frontmost of (first process whose unix id is ${WEB_PID}) to true`]);
mouse('move', OX + 1100 * WK, OY + 560 * WK, 0.05); await sleep(2500); log('web');
await click(await center(w, 'button[aria-label="Search plugins"]'), 'search', 0.9, WK); await sleep(450);
for (const ch of REPO) { await w.keyboard.sendCharacter(ch); await sleep(70); } log('typed');
await until(10000, () => w.evaluate(r => [...document.querySelectorAll('*')].filter(e => e.checkVisibility() && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.includes(r))).length >= 4, REPO)); await sleep(1800);
const row = suffix => w.evaluate(re => { const e = [...document.querySelectorAll('*')].find(e => e.checkVisibility() && [...e.childNodes].some(n => n.nodeType === 3 && new RegExp(re).test(n.textContent.trim()))); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, `-${suffix}$`);
await click(await row('claude'), 'detail', 1.0, WK);
await until(10000, () => w.evaluate(() => [...document.querySelectorAll('[role=dialog]')].some(d => /^local-.*-claude/.test(d.innerText) && /MCP/i.test(d.innerText))));
await sleep(500); mouse('move', OX + 1180 * WK, OY + 640 * WK, 1.0); await sleep(3500); log('claude');
// the Devin plugin holds the .agents/skills skill
await w.keyboard.press('Escape'); await until(5000, () => w.evaluate(() => !document.querySelector('[role=dialog]'))); await sleep(1200);
await click(await row('devin'), 'devin', 1.0, WK);
await until(10000, () => w.evaluate(() => [...document.querySelectorAll('[role=dialog]')].some(d => /^local-.*-devin/.test(d.innerText) && /Skills/.test(d.innerText))));
await sleep(500); mouse('move', OX + 1180 * WK, OY + 640 * WK, 1.0); await sleep(2500); log('end');
ff.stdin.write('q'); await new Promise(r => ff.on('exit', r));
fs.writeFileSync(OUT.replace(/\.mp4$/, '.events.json'), JSON.stringify(ev, null, 1));
fs.writeFileSync(OUT.replace(/\.mp4$/, '.after.txt'), (p ? await text() : '') + '\n=====\n' + await w.evaluate(() => document.body.innerText));
b?.disconnect(); wb.disconnect();
