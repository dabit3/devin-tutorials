// One real take: record the 4K display while driving /cloud-setup memory in Devin Desktop over CDP.
// Writes raw.mp4 and events.json (seconds from recording start) for edit.py.
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
const SCREEN = process.env.SCREEN ?? '1';
const PICK1 = process.env.PICK1 ?? 'cs06-seed-data.md', PICK2 = process.env.PICK2 ?? 'Logs go to'; // the fresh rows to send
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t = (await (await fetch('http://127.0.0.1:9335/json')).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(r => { const id = Math.floor(Math.random() * 1e9); const h = e => { const m = JSON.parse(e.data); if (m.id === id) { ws.removeEventListener('message', h); r(m.result ?? m.error); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;
const click = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); };
const key = async () => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await send('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', text: '\r', windowsVirtualKeyCode: 13 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); };
const rowBox = label => ev(`(()=>{const c=[...document.querySelectorAll('[role=checkbox]')].find(e=>(e.getAttribute('aria-label')||'').includes(${JSON.stringify(label)}));if(!c)return null;const b=c.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
const textBox = text => ev(`(()=>{const e=[...document.querySelectorAll('button,[role=button]')].find(e=>e.textContent.trim()===${JSON.stringify(text)}&&e.getBoundingClientRect().width);if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,b.x,b.y,b.width,b.height]})()`);

execFileSync('open', ['-a', 'Devin']); await sleep(1500); // the web-shot kiosk may be in front on the capture display
await ev(`document.activeElement&&document.activeElement.blur()`);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1100, y: 120, button: 'none' }); // park the page pointer on empty canvas
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '0', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${SCREEN}:none`, '-c:v', 'h264_videotoolbox', '-b:v', '80M', '-color_range', 'tv', 'raw.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
let ffExit = null; ff.on('exit', c => { ffExit = c; });
const fail = msg => { console.error(msg); if (ffExit === null) ff.kill('SIGINT'); process.exit(1); };
const until = async (fn, ms, what) => { const end = Date.now() + ms; let v; while (!(v = await fn())) { if (ffExit !== null) fail('ffmpeg exited'); if (Date.now() > end) fail(`timed out waiting for ${what}`); await sleep(100); } return v; };
await sleep(1200); // avfoundation warm-up; its first frame is t=0
const t0 = Date.now() - 1000; const E = {}; const mark = (k, extra) => { E[k] = { t: (Date.now() - t0) / 1000, ...extra }; console.log(k, E[k]); };
const prompt = await ev(`(()=>{const b=document.querySelector('[aria-label=Prompt]').getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()`);
await sleep(600);
mark('type', { box: prompt });
await ev(`document.querySelector('[aria-label=Prompt]').focus()`);
for (const ch of '/cloud-setup memory') { await send('Input.insertText', { text: ch }); await sleep(55); }
await sleep(350); mark('enter'); await key();
const tEnter = Date.now(); let retried = false; // a first Enter can leave the command in the Home composer
await until(async () => {
  if (!retried && Date.now() - tEnter > 700 && await ev(`!!document.querySelector('[aria-label=Prompt]')&&document.querySelector('[aria-label=Prompt]').textContent.includes('cloud-setup')`)) { retried = true; await key(); mark('enter2'); }
  return ev(`!document.body.innerText.includes('Your Bots')`);
}, 15000, 'the session view'); mark('view');
await until(() => rowBox(PICK2), 120000, 'the Memory panel');
mark('panel', { box: await ev(`(()=>{const c=[...document.querySelectorAll('[role=checkbox]')].map(e=>e.getBoundingClientRect());return [c[0].x,c[0].y]})()`) });
await sleep(1600);
for (const [k, label] of [['pick1', PICK1], ['pick2', PICK2]]) { const b = await rowBox(label); if (!b) fail(`no Memory row for ${label}`); mark(k, { at: b }); await click(...b); await sleep(650); }
await sleep(300);
if (ffExit !== null) fail('ffmpeg exited before Send');
const s = await textBox('Send to Devin Cloud'); if (!s) fail('no Send to Devin Cloud button'); mark('send', { at: s }); await click(s[0], s[1]);
const run = await until(() => ev(`(()=>{const t=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()==='Cloud setup run');return t&&t.parentElement.parentElement.innerText})()`), 60000, 'the Cloud setup run card');
if (!/^Sent\b/m.test(run)) fail(`run card is not Sent: ${run}`);
mark('result');
await sleep(3500); mark('end');
ff.stdin.write('q'); await new Promise(r => ff.on('exit', r));
fs.writeFileSync('events.json', JSON.stringify(E, null, 1));
process.exit(0);
