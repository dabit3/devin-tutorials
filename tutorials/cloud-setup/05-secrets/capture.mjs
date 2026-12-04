// Captures real 4K 60fps dark-mode footage of the Devin Desktop /cloud-setup Secrets card flow.
// Prerequisites:
//   - Devin Desktop running with --remote-debugging-port=9335 in fullscreen on a 3840x2160 HiDPI virtual display
//   - Local session open with `/cloud-setup secrets` showing the Secrets side panel (all unselected)
// Usage:
//   OUT_DIR=/tmp/cs05_work node capture.mjs

import { spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

const CDP_BASE = process.env.CDP || 'http://127.0.0.1:9335';
const AVF_INDEX = process.env.AVF_INDEX || '1';
const OUT_DIR = process.env.OUT_DIR
  ? path.resolve(process.env.OUT_DIR)
  : fs.mkdtempSync(path.join(os.tmpdir(), 'cs05-work-'));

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
const RAW_MP4 = path.join(OUT_DIR, 'raw.mp4');
const TMP_RAW_MP4 = path.join(OUT_DIR, `raw.${runId}.tmp.mp4`);
const EVENTS_JSON = path.join(OUT_DIR, 'events.json');
const TMP_EVENTS_JSON = path.join(OUT_DIR, `events.${runId}.tmp.json`);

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
if (!page) throw new Error('No Devin Desktop page target found on ' + CDP_BASE);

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
console.log('Viewport:', dims);

// Scale CSS coords -> 3840x2160 pixel coords
const SX = 3840 / dims.w;
const SY = 2160 / dims.h;
const to4k = box =>
  box
    ? {
        x: Math.round(box.x * SX),
        y: Math.round(box.y * SY),
        w: Math.round(box.w * SX),
        h: Math.round(box.h * SY),
        cx: Math.round((box.x + box.w / 2) * SX),
        cy: Math.round((box.y + box.h / 2) * SY),
      }
    : null;

const getBoxByLabel = (label, minX = 0) =>
  evalJS(`(() => {
    const els = [...document.querySelectorAll('[aria-label=' + JSON.stringify(${JSON.stringify(label)}) + ']')]
      .filter(el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.x >= ${minX}; });
    const el = els[els.length - 1];
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  })()`);

const getBoxByText = (text, selector = 'button') =>
  evalJS(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .filter(e => (e.innerText || '').trim() === ${JSON.stringify(text)} && e.getBoundingClientRect().width > 0);
    const el = els[els.length - 1];
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  })()`);

const getPanelBounds = () =>
  evalJS(`(() => {
    const el = [...document.querySelectorAll('h1,h2,h3,div,span')]
      .find(e => e.textContent?.trim() === 'Grouped by the file each one was found in. Select the ones that go to Devin Cloud.');
    if (!el) return null;
    let p = el;
    while (p && p.getBoundingClientRect().height < 400) p = p.parentElement;
    const b = p.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  })()`);

const getAvailableSecrets = () =>
  evalJS(`(() => {
    const prefix = 'Add secret ';
    return [...document.querySelectorAll('[aria-label^="Add secret "]')]
      .filter(el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; })
      .map(el => el.getAttribute('aria-label').slice(prefix.length));
  })()`);

// Clean Frame 0: blur active element, dismiss notifications, park pointer in empty dark canvas
const cleanCanvas = async () => {
  await evalJS(`(() => {
    if (document.activeElement) document.activeElement.blur();
    getSelection()?.removeAllRanges();
    for (const e of document.querySelectorAll('[aria-label="Dismiss notification"], [aria-label^="Clear Notification"]')) {
      if (e.getBoundingClientRect().width) e.click();
    }
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 60, y: 500 });
};

await cleanCanvas();
await sleep(600);

// Resolve the two fake secrets to demonstrate before starting capture
const availableSecrets = await getAvailableSecrets();
const primarySecret =
  process.env.SECRET_1 ||
  (availableSecrets.includes('CS05_STRIPE_API_KEY') ? 'CS05_STRIPE_API_KEY' : availableSecrets[0]);
const secondarySecret =
  process.env.SECRET_2 ||
  (availableSecrets.includes('CS05_WEBHOOK_SIGNING_SECRET') &&
  primarySecret !== 'CS05_WEBHOOK_SIGNING_SECRET'
    ? 'CS05_WEBHOOK_SIGNING_SECRET'
    : availableSecrets.find(name => name !== primarySecret));
if (!primarySecret || !secondarySecret || primarySecret === secondarySecret) {
  throw new Error(
    `Expected 2 distinct secrets in the Secrets panel (found: ${JSON.stringify(availableSecrets)}). ` +
      'Create fake .env / .env.local entries or set distinct SECRET_1 and SECRET_2.'
  );
}
console.log('Using secrets:', { primarySecret, secondarySecret });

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

// Exclusively create temp recording file (mode 0600, no symlink follow, preserves prior raw.mp4 on failure)
fs.closeSync(fs.openSync(TMP_RAW_MP4, fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY, 0o600));
createdTempFiles.add(TMP_RAW_MP4);
fs.chmodSync(TMP_RAW_MP4, 0o600);

console.log('Starting ffmpeg capture ->', TMP_RAW_MP4);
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

    const onData = chunk => {
      const s = chunk.toString();
      ffStderr = (ffStderr + s).slice(-2000);
      if (!ffStarted && s.includes('frame=')) {
        ffStarted = true;
        t0 = performance.now();
        clearTimeout(timer);
        resolve();
      }
    };
    ff.stderr.on('data', onData);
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
  fs.rmSync(TMP_RAW_MP4, { force: true });
  throw err;
}

const nowSec = () => +( (performance.now() - t0) / 1000 ).toFixed(4);

const events = {
  dims,
  scale: { sx: SX, sy: SY },
  marks: {},
  cursor: [],
  clicks: [],
  boxes: {},
};

let curX = 960;
let curY = 520;

const smoothMove = async (targetCssX, targetCssY, durationMs = 520) => {
  const x0 = curX;
  const y0 = curY;
  const steps = Math.max(12, Math.round(durationMs / 16));
  const startT = nowSec();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    // Cubic ease-in-out
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const x = x0 + (targetCssX - x0) * e;
    const y = y0 + (targetCssY - y0) * e;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    events.cursor.push({ t: nowSec(), x: Math.round(x * SX), y: Math.round(y * SY) });
    if (i < steps) await sleep(durationMs / steps);
  }
  curX = targetCssX;
  curY = targetCssY;
  return startT;
};

const clickBox = async (box, moveMs = 520, prePauseMs = 180, postPauseMs = 350, name = '') => {
  const tx = box.x + box.w / 2;
  const ty = box.y + box.h / 2;
  await smoothMove(tx, ty, moveMs);
  await sleep(prePauseMs);
  const tClick = nowSec();
  events.clicks.push({ t: tClick, x: Math.round(tx * SX), y: Math.round(ty * SY), name });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: tx, y: ty, button: 'left', clickCount: 1 });
  await sleep(55);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: tx, y: ty, button: 'left', clickCount: 1 });
  await sleep(postPauseMs);
  return tClick;
};

// --- BEAT 0: Clean opening frame (no cursor visible yet) ---
events.marks.openStart = nowSec();
events.boxes.panel = to4k(await getPanelBounds());
await sleep(1100);

// --- BEAT 1: Click primarySecret to inspect, then reveal with eye icon ---
const stripeRow = await getBoxByLabel(primarySecret);
if (!stripeRow) throw new Error(`${primarySecret} row not found`);
events.boxes.stripeRow = to4k(stripeRow);

// Start cursor gently near the right side of the panel
curX = stripeRow.x + 260;
curY = stripeRow.y + 120;
events.marks.cursorAppear = nowSec();
events.cursor.push({ t: events.marks.cursorAppear, x: Math.round(curX * SX), y: Math.round(curY * SY) });

events.marks.openSecret = await clickBox(
  { x: stripeRow.x + 80, y: stripeRow.y, w: 180, h: stripeRow.h },
  520,
  180,
  650,
  'open_secret'
);

const eyeBtn = await getBoxByLabel(`Show value: ${primarySecret}`);
const valInput = await getBoxByLabel(`Value of ${primarySecret}`);
if (!eyeBtn) throw new Error('Eye button not found');
events.boxes.eyeBtn = to4k(eyeBtn);
events.boxes.valInput = to4k(valInput);

events.marks.revealClick = await clickBox(eyeBtn, 560, 260, 1450, 'reveal_eye');

const backBtn = await getBoxByLabel('Back', Math.round(dims.w * 0.45));
if (!backBtn) throw new Error('Back button not found');
events.boxes.backBtn = to4k(backBtn);
events.marks.backClick = await clickBox(backBtn, 460, 160, 550, 'back_to_list');

// --- BEAT 2: Select ONLY 2 secrets (primarySecret + secondarySecret) ---
const chkStripe = await getBoxByLabel(`Add secret ${primarySecret}`);
const chkWebhook = await getBoxByLabel(`Add secret ${secondarySecret}`);
if (!chkStripe || !chkWebhook) throw new Error('Checkboxes not found');
events.boxes.chkStripe = to4k(chkStripe);
events.boxes.chkWebhook = to4k(chkWebhook);

events.marks.select1 = await clickBox(chkStripe, 500, 180, 480, 'select_stripe');
events.marks.select2 = await clickBox(chkWebhook, 440, 180, 620, 'select_webhook');

// --- BEAT 3: Click "Send to Devin Cloud" ---
const countConfirmations = () =>
  evalJS(`(() => {
    const txt = document.body.innerText || '';
    const runs = (txt.match(/Cloud setup run/g) || []).length;
    const sents = (txt.match(/\\bSent\\b/g) || []).length;
    const hasTwoSent = txt.includes('2 sent') || txt.includes('Sent to Devin Cloud');
    return { runs, sents, hasTwoSent };
  })()`);

const beforeSend = await countConfirmations();
const sendBtn = await getBoxByText('Send to Devin Cloud', 'button');
if (!sendBtn) throw new Error('Send to Devin Cloud button not found');
events.boxes.sendBtn = to4k(sendBtn);

events.marks.sendClick = await clickBox(sendBtn, 620, 260, 300, 'send_to_cloud');

// Wait for a NEW Sent confirmation after clicking Send (ignoring earlier chat text)
events.marks.sendConfirmed = null;
for (let i = 0; i < 100; i++) {
  await sleep(250);
  const afterSend = await countConfirmations();
  const sendStillVisible = Boolean(await getBoxByText('Send to Devin Cloud', 'button'));
  if (
    !sendStillVisible &&
    (afterSend.runs > beforeSend.runs ||
      afterSend.sents > beforeSend.sents ||
      (afterSend.hasTwoSent && !beforeSend.hasTwoSent))
  ) {
    events.marks.sendConfirmed = nowSec();
    console.log('Confirmed sent at', events.marks.sendConfirmed, 's');
    break;
  }
}

// Park cursor off-target and hold 2.2s on final confirmed state
await sleep(2200);
events.marks.end = nowSec();

// Stop ffmpeg cleanly, stage events first, then publish both outputs together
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
