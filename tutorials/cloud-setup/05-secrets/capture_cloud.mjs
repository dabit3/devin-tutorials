// Captures real 4K 60fps dark-mode footage of the Devin Cloud web app Secrets settings page
// showing the two secrets sent from Devin Desktop (values hidden/redacted) and confirming
// that an unselected local secret is not present in Devin Cloud.
// Prerequisites:
//   - Chrome running with --remote-debugging-port=9336 in fullscreen --app mode on the 3840x2160
//     HiDPI virtual display at native zoom_level=2.0 (144%, matching Desktop zoomLevel 2)
//   - Open on https://app.devin.ai/org/<org>/settings/secrets?tab=personal
// Usage:
//   OUT_DIR=/tmp/cs05_work node capture_cloud.mjs

import { spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

const CDP_BASE = process.env.CLOUD_CDP || 'http://127.0.0.1:9336';
const AVF_INDEX = process.env.AVF_INDEX || '1';
const FILTER_PREFIX = process.env.FILTER_PREFIX || 'CS05_';
const SENT_SECRET = process.env.SECRET_1 || 'CS05_PAYMENT_API_KEY';
const UNSELECTED_SECRET = process.env.UNSELECTED_SECRET || 'CS05_DATABASE_URL';

const OUT_DIR = process.env.OUT_DIR
  ? path.resolve(process.env.OUT_DIR)
  : fs.mkdtempSync(path.join(os.tmpdir(), 'cs05-cloud-'));

if (process.env.OUT_DIR) {
  let st = null;
  try {
    st = fs.lstatSync(OUT_DIR);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  if (st) {
    if (!st.isDirectory() || st.isSymbolicLink() || (process.getuid && st.uid !== process.getuid())) {
      throw new Error(`Refusing to write to untrusted OUT_DIR: ${OUT_DIR}`);
    }
  } else {
    fs.mkdirSync(OUT_DIR, { recursive: true, mode: 0o700 });
    fs.chmodSync(OUT_DIR, 0o700);
  }
}

const runId = crypto.randomUUID();
const RAW_MP4 = path.join(OUT_DIR, 'cloud_raw.mp4');
const TMP_RAW_MP4 = path.join(OUT_DIR, `cloud_raw.${runId}.tmp.mp4`);
const EVENTS_JSON = path.join(OUT_DIR, 'cloud_events.json');
const TMP_EVENTS_JSON = path.join(OUT_DIR, `cloud_events.${runId}.tmp.json`);

let activeFfmpeg = null;
const createdTempFiles = new Set();
const cleanupTempFiles = () => {
  for (const p of createdTempFiles) {
    fs.rmSync(p, { force: true });
  }
  createdTempFiles.clear();
};
process.on('exit', cleanupTempFiles);
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (activeFfmpeg && !activeFfmpeg.killed) activeFfmpeg.kill('SIGKILL');
    cleanupTempFiles();
    process.exit(130);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const targets = await (await fetch(`${CDP_BASE}/json/list`)).json();
const page = targets.find(t => t.type === 'page');
if (!page) throw new Error('No Chrome page target found on ' + CDP_BASE);

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});

const send = (method, params = {}) =>
  new Promise(resolve => {
    const id = Math.floor(Math.random() * 1e9);
    const handler = e => {
      const m = JSON.parse(e.data);
      if (m.id === id) {
        ws.removeEventListener('message', handler);
        resolve(m.result ?? m.error);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });

const evalJS = async expression => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  return r?.result?.value;
};

const dims = await evalJS('({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })');
console.log('Cloud viewport:', dims);

const SX = 3840 / dims.w;
const SY = 2160 / dims.h;

const getSearchInputBox = () =>
  evalJS(`(() => {
    const i = document.querySelector("input[placeholder='Search secrets']");
    if (!i) return null;
    const b = i.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  })()`);

const getRowActionsBox = name =>
  evalJS(`(() => {
    const tr = [...document.querySelectorAll('tbody tr')].find(r => r.innerText.includes(${JSON.stringify(name)}));
    if (!tr) return null;
    const b = tr.querySelector("button[aria-label='Actions']") || tr.querySelector('button');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  })()`);

const getMenuItemBox = text =>
  evalJS(`(() => {
    const el = [...document.querySelectorAll('[role=menuitem]')].find(e => (e.innerText || '').trim() === ${JSON.stringify(text)} && e.getBoundingClientRect().width > 0);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  })()`);

const getDialogButtonBox = text =>
  evalJS(`(() => {
    const el = [...document.querySelectorAll('[role=dialog] button')].find(e => (e.innerText || '').trim() === ${JSON.stringify(text)} && e.getBoundingClientRect().width > 0);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  })()`);

const clickInstant = async box => {
  const x = box.x + box.w / 2;
  const y = box.y + box.h / 2;
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await sleep(50);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(40);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
};

const clearAndType = async (text, perCharMs = 0) => {
  await evalJS(`(() => {
    const i = document.querySelector("input[placeholder='Search secrets']");
    if (!i) return;
    i.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(i, '');
    i.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await sleep(120);
  if (perCharMs <= 0) {
    await send('Input.insertText', { text });
  } else {
    for (const ch of text) {
      await send('Input.insertText', { text: ch });
      await sleep(perCharMs);
    }
  }
};

// Prepare clean Frame 0: collapse sidebar if open, pre-filter to FILTER_PREFIX, blur focus
const collapseBtn = await evalJS(`(() => {
  const b = document.querySelector("button[aria-label='Collapse sidebar']");
  if (!b) return null;
  const r = b.getBoundingClientRect();
  return r.width > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
})()`);
if (collapseBtn) {
  await clickInstant(collapseBtn);
  await sleep(400);
}

const searchBox = await getSearchInputBox();
if (!searchBox) throw new Error('Search secrets input not found');
await clickInstant(searchBox);
await clearAndType(FILTER_PREFIX, 0);
await sleep(500);

// Verify the sent secret row is present before starting capture
const initialActions = await getRowActionsBox(SENT_SECRET);
if (!initialActions) throw new Error(`Expected secret row ${SENT_SECRET} not found under filter ${FILTER_PREFIX}`);

await evalJS('if (document.activeElement) document.activeElement.blur(); getSelection()?.removeAllRanges();');
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 60, y: 500 });
await sleep(700);

// Start native 4K 60fps avfoundation capture
const ffArgs = [
  '-y',
  '-f', 'avfoundation',
  '-capture_cursor', '0',
  '-framerate', '60',
  '-pixel_format', 'nv12',
  '-i', `${AVF_INDEX}:none`,
  '-c:v', 'h264_videotoolbox',
  '-b:v', '45M',
  '-pix_fmt', 'yuv420p',
  TMP_RAW_MP4,
];

fs.closeSync(fs.openSync(TMP_RAW_MP4, fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY, 0o600));
createdTempFiles.add(TMP_RAW_MP4);
fs.chmodSync(TMP_RAW_MP4, 0o600);

console.log('Starting cloud ffmpeg capture ->', TMP_RAW_MP4);
const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'pipe', 'pipe'] });
activeFfmpeg = ff;
let ffStarted = false;
let t0 = 0;
let ffStderr = '';

try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (!ffStarted) {
        ff.kill('SIGKILL');
        reject(new Error(`ffmpeg did not start recording within 5s (AVF_INDEX=${AVF_INDEX}): ${ffStderr.slice(-400)}`));
      }
    }, 5000);

    ff.stderr.on('data', chunk => {
      const s = chunk.toString();
      ffStderr = (ffStderr + s).slice(-2000);
      if (!ffStarted && s.includes('frame=')) {
        ffStarted = true;
        t0 = performance.now();
        clearTimeout(timer);
        resolve();
      }
    });
    ff.once('error', err => {
      clearTimeout(timer);
      reject(err);
    });
    ff.once('exit', (code, signal) => {
      if (!ffStarted) {
        clearTimeout(timer);
        reject(new Error(`ffmpeg exited before recording started (code=${code}, signal=${signal}): ${ffStderr.slice(-400)}`));
      }
    });
  });
} catch (err) {
  cleanupTempFiles();
  throw err;
}

const nowSec = () => +((performance.now() - t0) / 1000).toFixed(4);
const events = {
  dims,
  scale: { sx: SX, sy: SY },
  marks: {},
  cursor: [],
  clicks: [],
};

let curX = 680;
let curY = 460;

const smoothMove = async (targetCssX, targetCssY, durationMs = 480) => {
  const x0 = curX;
  const y0 = curY;
  const steps = Math.max(12, Math.round(durationMs / 16));
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const x = x0 + (targetCssX - x0) * e;
    const y = y0 + (targetCssY - y0) * e;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    events.cursor.push({ t: nowSec(), x: Math.round(x * SX), y: Math.round(y * SY) });
    if (i < steps) await sleep(durationMs / steps);
  }
  curX = targetCssX;
  curY = targetCssY;
};

const clickBox = async (box, moveMs = 480, prePauseMs = 150, postPauseMs = 350, name = '') => {
  const tx = box.x + box.w / 2;
  const ty = box.y + box.h / 2;
  await smoothMove(tx, ty, moveMs);
  await sleep(prePauseMs);
  const tClick = nowSec();
  events.clicks.push({ t: tClick, x: Math.round(tx * SX), y: Math.round(ty * SY), name });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: tx, y: ty, button: 'left', clickCount: 1 });
  await sleep(50);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: tx, y: ty, button: 'left', clickCount: 1 });
  await sleep(postPauseMs);
  return tClick;
};

// --- BEAT 0: Hold 1.1s on clean filtered Secrets list showing ONLY the 2 sent secrets ---
events.marks.openStart = nowSec();
await sleep(1100);

// --- BEAT 1: Open CS05_PAYMENT_API_KEY via Actions -> Edit to show value is hidden/redacted ---
const actionsBox = await getRowActionsBox(SENT_SECRET);
curX = actionsBox.x - 160;
curY = actionsBox.y + 80;
events.marks.cursorAppear = nowSec();
events.cursor.push({ t: events.marks.cursorAppear, x: Math.round(curX * SX), y: Math.round(curY * SY) });

events.marks.actionsClick = await clickBox(actionsBox, 480, 150, 320, 'open_actions');

const editBox = await getMenuItemBox('Edit');
if (!editBox) throw new Error('Edit menu item not found');
events.marks.editClick = await clickBox(editBox, 320, 140, 1950, 'open_edit');

const closeBox = await getDialogButtonBox('Close');
if (!closeBox) throw new Error('Close button not found');
events.marks.closeClick = await clickBox(closeBox, 420, 140, 450, 'close_modal');

// --- BEAT 2: Search for unselected secret (CS05_DATABASE_URL) to confirm it is not in Devin Cloud ---
const searchBox2 = await getSearchInputBox();
events.marks.searchClick = await clickBox(
  { x: searchBox2.x + 120, y: searchBox2.y, w: 60, h: searchBox2.h },
  460,
  140,
  120,
  'focus_search'
);
events.marks.cursorHide = nowSec();
await clearAndType(UNSELECTED_SECRET, 42);
events.marks.searchDone = nowSec();

// Hold 2.0s on empty search result ("No secrets found")
await sleep(2000);
events.marks.end = nowSec();

// Stop ffmpeg cleanly, stage events first, then publish both
ff.stdin.write('q');
await new Promise(resolve => ff.on('close', resolve));
activeFfmpeg = null;

const evFd = fs.openSync(TMP_EVENTS_JSON, fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY, 0o600);
createdTempFiles.add(TMP_EVENTS_JSON);
try {
  fs.writeFileSync(evFd, JSON.stringify(events, null, 2));
} finally {
  fs.closeSync(evFd);
}
fs.chmodSync(TMP_EVENTS_JSON, 0o600);

fs.renameSync(TMP_RAW_MP4, RAW_MP4);
createdTempFiles.delete(TMP_RAW_MP4);
fs.renameSync(TMP_EVENTS_JSON, EVENTS_JSON);
createdTempFiles.delete(TMP_EVENTS_JSON);
console.log('Saved:', RAW_MP4, EVENTS_JSON);
console.log('Marks:', events.marks);
ws.close();
