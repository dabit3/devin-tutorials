// Records the Connections flow of /cloud-setup in Devin Desktop at native 3840x2160/60, one fixed full-screen frame.
// Then hard-cuts to the Devin Cloud web app (app.devin.ai) to show the same items installed there.
// Prereqs: vdisplay running (1920x1080@2x at global x=1600), Devin fullscreen on it,
// started with --remote-debugging-port=9335, window.zoomLevel 3, project folder chosen.
// A signed-in Chrome, fullscreen on the same display in --app mode, page zoom 175%, --remote-debugging-port=$WEB_PORT.
import { connect } from './cdp.mjs';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
const OUT = process.env.OUT || 'raw.mov';
const VX = 1600;                                 // display origin
const sleep = ms => new Promise(r => setTimeout(r, ms));
const c = await connect();
const Z = 1920 / await c.ev(() => innerWidth);   // CSS px -> display points
const pt = p => [VX + p.x * Z, p.y * Z];
const mouse = (...a) => execFileSync('./mouse', a.map(String));
const moveTo = async (p, ms = 650) => mouse('move', ...pt(p), ms);
const clickAt = async (p, ms = 650) => { await moveTo(p, ms); await sleep(160); mouse('click', ...pt(p)); };
const log = []; let T0 = 0; const mark = n => { log.push({ n, t: (Date.now() - T0) / 1000 }); console.log(n, log.at(-1).t); };
const waitFor = async (fn, ms = 180000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await fn(); if (v) return v; await sleep(250); } console.log('timeout'); globalThis.ff?.stdin.write('q'); await sleep(3000); save(); process.exit(1); };
const save = (extra = {}) => fs.writeFileSync(OUT.replace(/\.\w+$/, '.json'), JSON.stringify({ log, ...extra }, null, 1)); // marks survive a timeout
let ff, ffDone;
const startRec = async () => {
  ff = globalThis.ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '1', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${process.env.SCREEN || '1'}:none`,
    '-c:v', 'h264_videotoolbox', '-b:v', '40M', '-pix_fmt', 'yuv420p', OUT], { stdio: ['pipe', 'inherit', 'inherit'] }); ffDone = new Promise(r => ff.on('close', r));
  T0 = Date.now(); await sleep(1500);
  if (ff.exitCode !== null || !fs.existsSync(OUT) || fs.statSync(OUT).size === 0) { console.log('ffmpeg is not recording'); ff.kill('SIGKILL'); process.exit(1); }
};
const tidy = () => c.ev(() => { for (const e of document.querySelectorAll('[aria-label^="Clear Notification"],.notification-toast .codicon-notifications-clear,[aria-label="Dismiss notification"]')) e.click(); getSelection().removeAllRanges(); document.activeElement?.blur(); });

// ONLY=web records just the web app part (for a retake after the Desktop install already ran).
const DESKTOP = process.env.ONLY !== 'web';
let panelText = '';
if (DESKTOP) {
// --- prep: fresh local session, sidebar hidden
for (let i = 0; i < 3 && !(await c.text()).includes('Your Bots'); i++) { await c.ev(() => document.querySelector('[aria-label="Close tab"]')?.click()); await sleep(1500); }
if (await c.find('New session')) { const t = await c.find('Collapse sidebar'); if (t) { await c.click(t.x, t.y); await sleep(900); } }
const loc = await c.find('Local'); await c.click(loc.x, loc.y); await sleep(700);
await tidy(); await sleep(300);
const box = await c.ev(() => { const e = document.querySelector('[contenteditable=true], textarea'); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
await clickAt({ x: box.x + 200, y: box.y }, 300); await sleep(300); mouse('move', ...pt({ x: box.x + 120, y: box.y + 150 }), 300); await sleep(400);
await c.ev(() => document.querySelector('[contenteditable=true], textarea').focus());
for (const ch of '/cloud-setup') { await c.send('Input.insertText', { text: ch }); await sleep(55); }
await sleep(450);
await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await clickAt(await c.find('Send'), 300);
await waitFor(async () => !(await c.text()).includes('Your Bots'), 20000);
await sleep(1500);
if ((await c.text()).includes('Ran hook')) { console.log('a hook message is in the chat: remove the plugin that adds it'); process.exit(1); }
mouse('move', VX - 100, 540, 300); await sleep(600); await tidy(); await sleep(300); // pointer parked off the captured display

// --- record (starts on the chat with /cloud-setup sent: no home rows, no slash menu, pointer parked off-screen)
await startRec(); mark('start');
const card = await waitFor(async () => /Click a card to continue[\s\S]*Connections\n/.test(await c.text()) && c.ev(() => {
  const e = [...document.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === 'Connections') && e.getBoundingClientRect().x < 900 && e.getBoundingClientRect().width).pop();
  const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 + 4 }; }));
mark('cards'); await sleep(1200); await tidy();
await clickAt(card, 800); mark('card-click');
const cb = await waitFor(() => c.find('commit-commands@claude-plugins-official', '[role=checkbox]'), 20000);
if (/Already in Devin|Not connected/.test(await c.text())) { console.log('items already in the org: pick new ones'); ff.stdin.write('q'); await ffDone; process.exit(1); }
await sleep(1100); mark('panel');
await clickAt(cb, 750); mark('uncheck'); await sleep(700);
const inst = await c.find('Install', 'button, button *');
await clickAt(inst, 800); mark('install');
await waitFor(async () => !/Installing…/.test(await c.text()) && (await c.find('Done', 'button, button *')), 240000);
mark('added'); await sleep(1500);
const si = await c.find('Sign in');
if (si) { await moveTo(si, 900); mark('hover-signin'); }
await sleep(2500); mark('desktop-end');
panelText = (await c.text()).slice(-1500);
} else { mouse('move', VX - 100, 540, 300); await startRec(); }

// --- Devin Cloud web app: the run, the MCP waiting for sign-in, and an installed plugin
const W = await webPage(process.env.WEB_PORT || 29229);
const ORG = 'https://app.devin.ai/org/' + (process.env.ORG || 'thequantexplorer') + '/customize';
const PLUGIN = process.env.PLUGIN || 'mcp-server-dev';
const ready = async (url, test, ms = 30000) => { await W.nav(url); return waitFor(async () => (await W.ev('document.readyState')) === 'complete' && W.ev(test), ms); };
const runHref = await ready(ORG + '?tab=cloud-setup', `[...document.querySelectorAll('a[href*="run="]')].find(a => a.innerText.split('\\n')[0].trim() === 'Sent' && a.innerText.includes('${process.env.REPO || 'orbit-demo'}'))?.href`);
await ready(runHref, `document.body.innerText.includes('${PLUGIN}') && !/Adding|Pending/.test(document.body.innerText)`);
const clean = () => W.ev(`document.querySelectorAll('[data-sonner-toast] [data-close-button], [data-sonner-toast] button[aria-label="Close toast"]').forEach(b => b.click()); document.activeElement?.blur(); !document.querySelector('[data-sonner-toast]')`);
const hold = async ms => { const t = Date.now(); while (Date.now() - t < ms) { if (await W.ev(`!!document.querySelector('[data-sonner-toast]')`)) mark('toast'); await sleep(200); } };
mouse('move', VX - 100, 540, 300); await clean(); await sleep(500);
execFileSync('osascript', ['-e', `tell application "System Events" to set frontmost of (first process whose unix id is ${process.env.WEB_PID}) to true`]);
await sleep(2000); await clean(); mark('web-run'); await hold(4000);
await ready(ORG + '?tab=mcps', `!!document.querySelector('[aria-label="Search MCPs"]') && document.body.innerText.includes('Installed for you') && !document.querySelector('main .animate-pulse')`);
await sleep(700); await clean(); mark('web-mcps');
await W.ev(`document.querySelector('[aria-label="Search MCPs"]').focus()`); await sleep(500);
for (const ch of process.env.MCP_QUERY || 'miro') { await W.send('Input.insertText', { text: ch }); await sleep(90); }
if (!(await W.ev(`document.querySelector('[aria-label="Search MCPs"]').value`))) { console.log('search text missed the input'); ff.stdin.write('q'); await ffDone; process.exit(1); }
mark('web-typed'); await hold(3200);
const mcpRow = await W.ev('document.body.innerText.slice(0, 600)');
await ready(ORG + '?tab=plugins&details=https://github.com/anthropics/claude-plugins-official%23plugins/' + PLUGIN, `[...document.querySelectorAll('[role=dialog]')].some(d => d.innerText.includes('${PLUGIN}') && d.innerText.includes('Uninstall') && !d.innerText.includes('Installing'))`, 240000);
await sleep(900); await clean(); mark('web-plugin'); await hold(3800); mark('end');
if (ff.exitCode === null) ff.stdin.write('q'); await ffDone;
execFileSync('osascript', ['-e', 'tell application "System Events" to set frontmost of (first process whose name is "Devin") to true']);
save({ panelText, mcpRow });
process.exit(0);

async function webPage(port) {
  const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const j = JSON.parse(m.data); pend[j.id]?.(j); };
  const send = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.result?.value;
  return { send, ev, nav: url => send('Page.navigate', { url }) };
}
