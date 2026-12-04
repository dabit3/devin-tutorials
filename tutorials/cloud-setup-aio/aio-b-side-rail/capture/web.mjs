// node web.mjs <out.mp4|-> <url> [seconds] [anchor text to scroll to top] : nav the full-screen app-mode Chrome (CDP 9336), optional scroll, record fixed shot of capture display ('-' = screenshot only to /tmp/web.png)
import { spawn, execFileSync } from 'child_process';
const [out, url, secs = '6', anchor] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t = (await (await fetch('http://127.0.0.1:9336/json')).json()).find(x => x.type === 'page' && x.url.startsWith('https://app.devin.ai'));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } };
const call = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async expression => (await call('Runtime.evaluate', { expression, returnByValue: true }))?.result?.value;
execFileSync(new URL('./mouse', import.meta.url).pathname, ['move', '700', '600', '50']);
await call('Page.bringToFront');
if (url !== '.') { await ev(`location.href=${JSON.stringify(url)}`); await sleep(7000); }
if (anchor) { console.log(await ev(`(()=>{const e=[...document.querySelectorAll('main *')].find(e=>e.childElementCount===0&&e.innerText?.trim()===${JSON.stringify(anchor)});if(!e)return 'no anchor';e.scrollIntoView({block:'start'});return 'ok'})()`)); await sleep(1000); }
await ev(`document.activeElement&&document.activeElement.blur()`);
if (out === '-') execFileSync('screencapture', ['-x', '-D2', '/tmp/web.png']);
else {
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '0', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${process.env.SCREEN || '1'}:none`, '-t', secs, '-c:v', 'h264_videotoolbox', '-b:v', '30M', '-r', '60', out], { stdio: 'ignore' });
  await new Promise(r => ff.on('exit', r));
}
ws.close();
