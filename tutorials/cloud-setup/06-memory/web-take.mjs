// Second real take: record the same display while the Devin web app (kiosk Chrome, CDP 9336) opens the run that
// take.mjs just sent, then the sent memory file and note. Usage: node web-take.mjs <run-url> <file-prefix> <note-text>
// The Memory tab's file tree renders inside a shadow root, so text lookups walk shadow roots too.
// Writes web.mp4 and web-events.json for edit.py.
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
const [RUN, FILE, NOTE] = process.argv.slice(2);
const SCREEN = process.env.SCREEN ?? '1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t = (await (await fetch('http://127.0.0.1:9336/json')).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(r => { const id = Math.floor(Math.random() * 1e9); const h = e => { const m = JSON.parse(e.data); if (m.id === id) { ws.removeEventListener('message', h); r(m.result ?? m.error); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;
const click = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); };
const leafBox = (test, leftmost) => ev(`(()=>{const R=[document.body],m=[];for(let i=0;i<R.length;i++)R[i].querySelectorAll('*').forEach(e=>e.shadowRoot&&R.push(e.shadowRoot));for(const root of R){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const e=n.parentElement;if(e&&(${test})(n.data.trim())&&e.getBoundingClientRect().width)m.push(e)}}m.sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x);const e=${leftmost ? 'm[0]' : 'm[m.length-1]'};if(!e)return null;const r=e.getBoundingClientRect();return [r.x+Math.min(r.width/2,90),r.y+r.height/2,e.textContent.trim()]})()`);
let ff = null, ffExit = null;
const fail = msg => { console.error(msg); if (ff && ffExit === null) ff.kill('SIGINT'); process.exit(1); };
const until = async (fn, ms, what) => { const end = Date.now() + ms; let v; while (!(v = await fn())) { if (ffExit !== null) fail('ffmpeg exited'); if (Date.now() > end) fail(`timed out waiting for ${what}`); await sleep(100); } return v; };
const text = s => ev(`document.body.innerText.includes(${JSON.stringify(s)})`);

await send('Page.navigate', { url: RUN });
await until(() => ev(`document.body.innerText.includes('Created')&&document.body.innerText.includes(${JSON.stringify(FILE)})`), 30000, 'the run page');
const note = await leafBox(`s=>/^claude-memory-.*\\.md$/.test(s)`, true); if (!note) fail('no note item on the run page');
await sleep(1500);
await ev(`document.activeElement&&document.activeElement.blur()`);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1270, y: 700, button: 'none' });
execFileSync('osascript', ['-e', `tell application "System Events" to set frontmost of (first process whose unix id is ${process.env.CHROME_PID}) to true`]);
await sleep(1500);
ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '0', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${SCREEN}:none`, '-c:v', 'h264_videotoolbox', '-b:v', '80M', '-color_range', 'tv', 'web.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
ff.on('exit', c => { ffExit = c; });
await sleep(1200);
const t0 = Date.now() - 1000; const E = { note: note[2] }; const mark = (k, extra) => { E[k] = { t: (Date.now() - t0) / 1000, ...extra }; console.log(k, E[k]); };
mark('run');
await sleep(3000);
const f = await leafBox(`s=>s.startsWith(${JSON.stringify(FILE)})`, true); if (!f) fail(`no ${FILE} item on the run page`);
mark('pick1', { at: f.slice(0, 2) }); await click(f[0], f[1]);
await until(() => ev(`location.href.includes('tab=memory')`), 15000, 'the Memory tab');
await until(() => ev(`document.body.innerText.includes('Imported from claude (memory/')`), 15000, 'the memory file content');
await ev(`(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()==='Memory files');let p=h;while(p&&!(p.getBoundingClientRect().width>800))p=p.parentElement;p&&p.scrollIntoView({block:'start',behavior:'instant'})})()`);
await sleep(150); mark('file');
await sleep(4000);
const n = await leafBox(`s=>s===${JSON.stringify(note[2])}||s===${JSON.stringify(note[2].replace(/md$/, ''))}`, true); // the tree splits off the extension if (!n) fail(`no ${note[2]} in the memory tree`);
mark('pick2', { at: n.slice(0, 2) }); await click(n[0], n[1]);
await until(() => text(NOTE), 15000, 'the note content');
await sleep(150); mark('note');
await sleep(4000); mark('end');
ff.stdin.write('q'); await new Promise(r => ff.on('exit', r));
fs.writeFileSync('web-events.json', JSON.stringify(E, null, 1));
process.exit(0);
