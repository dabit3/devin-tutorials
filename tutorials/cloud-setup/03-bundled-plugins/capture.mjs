// One real take of /cloud-setup -> Bundled plugins -> leave Gemini CLI out -> Send to Devin Cloud.
// Records the 4K virtual display with ffmpeg and logs event times to raw/take.events.json (edit.py cuts on them).
import { spawn, execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
import puppeteer from 'puppeteer-core';
const OX = 1600, OY = 0, K = 1.44, DEV = +(process.env.DEV || 1), OUT = process.env.OUT || 'raw/take.mp4';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9335', defaultViewport: null });
const p = (await b.pages()).find(p => p.url().includes('workbench'));
const mouse = (...a) => execFileSync('tools/mouse', a.map(String));
const ev = []; let t0;
const log = (name, extra = {}) => { const e = { name, t: (Date.now() - t0) / 1000, ...extra }; ev.push(e); console.log(JSON.stringify(e)); };
const text = () => p.evaluate(() => document.body.innerText);
const until = async (ms, f) => { const s = Date.now(); while (Date.now() - s < ms) { if (await f()) return true; await sleep(250); } return false; };
const find = fn => p.evaluate(fn);
const go = async (pt, dur = 0.7) => { mouse('move', OX + pt.x * K, OY + pt.y * K, dur); };
const click = async (pt, name, dur = 0.7) => { await go(pt, dur); await sleep(260); log(name, { css: pt }); mouse('click', OX + pt.x * K, OY + pt.y * K); };
mouse('move', 800, 600, 0.05);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '1', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${DEV}:none`, '-c:v', 'h264_videotoolbox', '-b:v', '70M', '-g', '60', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const bail = e => { console.error(e); ff.stdin.write('q'); ff.on('exit', () => process.exit(1)); };
process.on('unhandledRejection', bail); process.on('uncaughtException', bail);
t0 = Date.now(); await sleep(2500); log('start');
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
await sleep(800); await go({ x: send.x - 120, y: send.y - 260 }, 1.2); await sleep(3500); log('end');
ff.stdin.write('q'); await new Promise(r => ff.on('exit', r));
fs.writeFileSync(OUT.replace(/\.mp4$/, '.events.json'), JSON.stringify(ev, null, 1));
fs.writeFileSync(OUT.replace(/\.mp4$/, '.after.txt'), await text());
b.disconnect();
