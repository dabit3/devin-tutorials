// Records one real /cloud-setup -> Blueprint -> Send take. node take.mjs takes/desktop.mp4 ['/cloud-setup blueprint' for a repo that has one]
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
const out = process.argv[2], command = process.argv[3] || '/cloud-setup';
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const S = 1.44, OX = 1600, OY = 0;           // CSS px -> global points (zoomLevel 2, Desktop full screen on the cs07 4K display at CG origin 1600,0)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = [];
let t0;
const mark = n => { log.push([n, (Date.now() - t0) / 1000]); console.log(n, log.at(-1)[1]); };

const ts = await (await fetch('http://127.0.0.1:9335/json')).json();
const t = ts.find(x => x.type === 'page' && x.title);
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } };
const cdp = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value;
const rect = sel => ev(`(()=>{const e=(${sel})();if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
const move = (x, y, ms = 700) => execFileSync('./mouse', ['move', String(OX + x * S), String(OY + y * S), String(ms)]);
const click = async (x, y, ms = 700) => {
  move(x, y, ms); await sleep(150);
  for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
};
const until = async (fn, ms = 120000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await sleep(250); } throw new Error('timeout'); };

execFileSync('./mouse', ['move', '700', '600', '50']);        // park pointer on the other display
await ev(`document.activeElement&&document.activeElement.blur()`);
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '1', '-framerate', '60',
  '-pixel_format', 'nv12', '-i', '1:none', '-c:v', 'h264_videotoolbox', '-b:v', '45M', '-r', '60', out], { stdio: ['pipe', 'inherit', 'inherit'] });
await sleep(1500); t0 = Date.now(); mark('rec');
await sleep(800);

const ed = `()=>[...document.querySelectorAll('[contenteditable=true]')].pop()`;
let [x, y] = await rect(ed);
await click(x - 200, y, 900);
await ev(`(${ed})().focus()`); mark('type');
for (const ch of command) { await cdp('Input.insertText', { text: ch }); await sleep(75); }
await sleep(500);
const send = `()=>[...document.querySelectorAll('button[aria-label=Send]')].pop()`;
[x, y] = await rect(send); move(x, y, 600); await sleep(200);
mark('send'); await ev(`(${send})().click()`);
await sleep(150); execFileSync('./mouse', ['move', '700', '600', '50']);   // park pointer off the capture display

const bpCard = `()=>[...document.querySelectorAll('[role=button],button')].filter(e=>/^Blueprint\\s+Review, then send/.test(e.innerText.trim())).pop()`;
const anyBp = `()=>[...document.querySelectorAll('[role=button],button')].filter(e=>/^Blueprint/.test(e.innerText.trim())).pop()`;
await until(async () => await rect(anyBp), 300000); mark('cards');
await sleep(400); [x, y] = await rect(anyBp); move(x - 60, y, 900);
await until(async () => await rect(bpCard), 150000);
await sleep(600); mark('bp-ready');
[x, y] = await rect(bpCard); await click(x - 60, y, 500); mark('bp-click');
await sleep(1200);
const yaml = `()=>[...document.querySelectorAll('pre,code,.cm-content,.monaco-editor,[class*=code]')].filter(e=>e.getBoundingClientRect().x>700).sort((a,b)=>b.getBoundingClientRect().height-a.getBoundingClientRect().height)[0]`;
const yr = await rect(yaml);
if (yr) { move(yr[0] - 150, yr[1] - 200, 900); await sleep(300); move(yr[0] - 150, yr[1] + 180, 2600); }
await sleep(500);
const sendCloud = `()=>[...document.querySelectorAll('button')].filter(e=>e.innerText.trim()==='Send to Devin Cloud'&&e.offsetParent).pop()`;
[x, y] = await rect(sendCloud); await click(x, y, 1000); mark('sent-click');
const sentRe = `/\\bSent\\b/`;
await until(async () => await ev(`${sentRe}.test(document.body.innerText)`), 60000); mark('sent');
await sleep(3500); mark('end');
ff.stdin.write('q'); await new Promise(r => ff.on('exit', r));
fs.writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify(Object.fromEntries(log), null, 1));
ws.close();
