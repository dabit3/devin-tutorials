// Records one fixed web shot of app.devin.ai. node web.mjs takes/web-build.mp4 <url> [seconds] [repo whose build logs to open] ['logs': filter to that repo and scroll to its logs]
// Chrome: separate signed-in profile, --force-dark-mode --remote-debugging-port=9336 --app=<url>, View > Enter Full Screen and Cmd+= to 150 % on the cs07 display.
import { spawn } from 'child_process';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
const [out, url, secs = '7', repo, logs] = process.argv.slice(2);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ts = await (await fetch('http://127.0.0.1:9336/json')).json();
const t = ts.find(x => x.type === 'page' && x.url.startsWith('https://app.devin.ai'));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } };
const ev = expression => new Promise(r => { pend[++id] = m => r(m?.result?.value); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); });

execFileSync('./mouse', ['move', '700', '600', '50']);   // pointer off the capture display
const cmd = method => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method })); });
await cmd('Page.bringToFront'); await sleep(1500); // switch to Chrome's full-screen Space, away from Desktop's
await ev(`location.href=${JSON.stringify(url)}`); await sleep(7000);
if (repo) {
  if (logs) {
    await ev(`(()=>{const i=document.querySelector('input[placeholder="Filter repositories"]');i.focus();document.execCommand('insertText',false,${JSON.stringify(repo)})})()`);
    await sleep(800);
  }
  await ev(`(()=>{const e=[...document.querySelectorAll('main *')].filter(e=>e.childElementCount===0&&e.innerText?.trim().endsWith(${JSON.stringify(repo)})).pop();(e.closest('button,a,[role=button],[role=option],li')||e).click()})()`);
  await sleep(2500);
  if (logs) {
    await ev(`[...document.querySelectorAll('main *')].find(e=>e.childElementCount===0&&e.innerText?.trim()==='Build logs').scrollIntoView({block:'start'})`);
    await ev(`[...document.querySelectorAll('main *')].filter(e=>e.innerText?.includes('exit_code')&&e.scrollHeight>e.clientHeight+20&&/auto|scroll/.test(getComputedStyle(e).overflowY)).sort((a,b)=>a.innerText.length-b.innerText.length)[0].scrollTop=0`);
    await sleep(800);
  }
}
await ev(`document.activeElement&&document.activeElement.blur()`);
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '1', '-framerate', '60',
  '-pixel_format', 'nv12', '-i', '1:none', '-t', secs, '-c:v', 'h264_videotoolbox', '-b:v', '30M', '-r', '60', out], { stdio: 'inherit' });
const code = await new Promise(r => ff.on('exit', r));
ws.close();
if (code !== 0) { console.error(`ffmpeg exited ${code}`); process.exit(1); }
