// Captures a short (~4s) real 4K 60fps opening shot in fullscreen Ghostty
// (GitHub Dark High Contrast, no window chrome) showing the local .env and .env.local
// files with their secret values masked before hard-cutting to Devin Desktop.
// Prerequisites:
//   - Ghostty installed at /Applications/Ghostty.app with theme = GitHub Dark High Contrast
//   - 3840x2160 HiDPI macOS virtual display active at bounds (1600, 0, 1920, 1080) on AVF_INDEX=1
//   - Local demo project at PROJECT_DIR containing fake .env and .env.local files
// Usage:
//   OUT_DIR=/tmp/cs05_work PROJECT_DIR=/Users/devin/repos/cs05-checkout-api node capture_local.mjs

import { execFileSync, spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

const AVF_INDEX = process.env.AVF_INDEX || '1';
const PROJECT_DIR = path.resolve(
  process.env.PROJECT_DIR || path.join(os.homedir(), 'repos', 'cs05-checkout-api')
);
const PROJECT_NAME = path.basename(PROJECT_DIR);

const OUT_DIR = process.env.OUT_DIR
  ? path.resolve(process.env.OUT_DIR)
  : fs.mkdtempSync(path.join(os.tmpdir(), 'cs05-local-'));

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

for (const envFile of ['.env', '.env.local']) {
  const full = path.join(PROJECT_DIR, envFile);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required local file: ${full}`);
  }
}

const runId = crypto.randomUUID();
const LOCAL_RAW_MP4 = path.join(OUT_DIR, 'local_raw.mp4');
const TMP_LOCAL_RAW_MP4 = path.join(OUT_DIR, `local_raw.${runId}.tmp.mp4`);
const TMP_SCRIPT = path.join(OUT_DIR, `local_demo.${runId}.sh`);
const TMP_GHOSTTY_CONFIG = path.join(OUT_DIR, `ghostty.${runId}.conf`);
const TRIGGER_FILE = path.join(OUT_DIR, `local_start.${runId}.flag`);

let activeFfmpeg = null;
let ghosttyPid = null;
const stopGhostty = () => {
  if (ghosttyPid !== null) {
    try {
      process.kill(ghosttyPid, 'SIGTERM');
    } catch {}
    ghosttyPid = null;
  }
};
const createdTempFiles = new Set();
const cleanup = () => {
  stopGhostty();
  for (const p of createdTempFiles) {
    fs.rmSync(p, { force: true });
  }
  createdTempFiles.clear();
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (activeFfmpeg && !activeFfmpeg.killed) activeFfmpeg.kill('SIGKILL');
    cleanup();
    process.exit(130);
  });
}

const listGhosttyPids = () => {
  try {
    return execFileSync('pgrep', ['-x', 'ghostty'], { encoding: 'utf8' })
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(Number);
  } catch {
    return [];
  }
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

const shQuote = s => `'${s.replace(/'/g, "'\\''")}'`;

// Write the terminal script that runs inside Ghostty once recording begins
const demoScript = `#!/usr/bin/env bash
set -euo pipefail
cd ${shQuote(PROJECT_DIR)}
clear
printf '\\033[38;5;75m%s\\033[0m \\033[38;5;245m$\\033[0m ' ${shQuote(PROJECT_NAME)}
while [ ! -f ${shQuote(TRIGGER_FILE)} ]; do
  sleep 0.05
done
sleep 0.30
cmd="head .env .env.local | sed '/^==>/!s/=.*/=••••••••/'"
for ((i=0; i<\${#cmd}; i++)); do
  printf '%s' "\${cmd:\$i:1}"
  sleep 0.018
done
sleep 0.12
printf '\\n'
head .env .env.local | sed '/^==>/!s/=.*/=••••••••/'
printf '\\n\\033[38;5;75m%s\\033[0m \\033[38;5;245m$\\033[0m ' ${shQuote(PROJECT_NAME)}
sleep 10
`;

fs.writeFileSync(TMP_SCRIPT, demoScript, { mode: 0o700 });
createdTempFiles.add(TMP_SCRIPT);
createdTempFiles.add(TRIGGER_FILE);

// Write an isolated Ghostty config so the user's ~/.config/ghostty/config is never modified
fs.writeFileSync(
  TMP_GHOSTTY_CONFIG,
  [
    'theme = GitHub Dark High Contrast',
    'font-size = 28',
    'font-feature = -calt',
    'font-feature = -liga',
    'window-padding-x = 96',
    'window-padding-y = 84',
    'macos-titlebar-style = hidden',
    'macos-non-native-fullscreen = true',
    'cursor-style = bar',
    'cursor-style-blink = false',
    'auto-update = off',
    '',
  ].join('\n'),
  { mode: 0o600 }
);
createdTempFiles.add(TMP_GHOSTTY_CONFIG);

// Launch a dedicated Ghostty instance without touching any existing Ghostty sessions
const priorGhosttyPids = new Set(listGhosttyPids());
execFileSync('open', [
  '-na',
  'Ghostty.app',
  '--args',
  '--config-default-files=false',
  `--config-file=${TMP_GHOSTTY_CONFIG}`,
  `--command=${TMP_SCRIPT}`,
]);
await sleep(1600);

const newGhosttyPids = listGhosttyPids().filter(pid => !priorGhosttyPids.has(pid));
if (newGhosttyPids.length === 0) {
  throw new Error('Could not find newly launched Ghostty process');
}
ghosttyPid = newGhosttyPids[newGhosttyPids.length - 1];

// Move only our Ghostty instance to the 3840x2160 HiDPI virtual display and enter fullscreen
execFileSync('osascript', [
  '-e',
  `tell application "System Events"
    tell (first process whose unix id is ${ghosttyPid})
      set frontmost to true
      set position of window 1 to {1600, 0}
      set size of window 1 to {1920, 1080}
      delay 0.3
      keystroke "f" using {command down, control down}
    end tell
  end tell`,
]);
await sleep(800);

// Start native 4K 60fps avfoundation capture
const ffArgs = [
  '-y',
  '-f', 'avfoundation',
  '-capture_cursor', '0',
  '-framerate', '60',
  '-pixel_format', 'nv12',
  '-i', `${AVF_INDEX}:none`,
  '-c:v', 'libx264',
  '-preset', 'ultrafast',
  '-crf', '14',
  '-pix_fmt', 'yuv420p',
  TMP_LOCAL_RAW_MP4,
];

const mp4Fd = fs.openSync(
  TMP_LOCAL_RAW_MP4,
  fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY,
  0o600
);
fs.closeSync(mp4Fd);
createdTempFiles.add(TMP_LOCAL_RAW_MP4);

const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'pipe', 'pipe'] });
activeFfmpeg = ff;
let ffStarted = false;
let ffStderr = '';

try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (!ffStarted) {
        ff.kill('SIGKILL');
        reject(
          new Error(`ffmpeg did not start recording within 5s (AVF_INDEX=${AVF_INDEX}): ${ffStderr.slice(-400)}`)
        );
      }
    }, 5000);

    ff.stderr.on('data', chunk => {
      const s = chunk.toString();
      ffStderr = (ffStderr + s).slice(-2000);
      if (!ffStarted && s.includes('frame=')) {
        ffStarted = true;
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
        reject(
          new Error(
            `ffmpeg exited before recording started (code=${code}, signal=${signal}): ${ffStderr.slice(-400)}`
          )
        );
      }
    });
  });

  // Trigger the typing animation now that ffmpeg is capturing
  fs.writeFileSync(TRIGGER_FILE, 'go\n');
  // 0.30s prompt hold + ~1.3s typing + ~2.8s reading hold = ~4.4s captured
  await sleep(4600);
} catch (err) {
  cleanup();
  throw err;
}

if (ff.exitCode === null && ff.signalCode === null) {
  const closed = new Promise(resolve => ff.once('close', resolve));
  ff.stdin.write('q');
  await closed;
} else {
  throw new Error(`ffmpeg exited early (code=${ff.exitCode}, signal=${ff.signalCode}): ${ffStderr.slice(-500)}`);
}
activeFfmpeg = null;

stopGhostty();

fs.renameSync(TMP_LOCAL_RAW_MP4, LOCAL_RAW_MP4);
createdTempFiles.delete(TMP_LOCAL_RAW_MP4);
cleanup();

console.log('Saved:', LOCAL_RAW_MP4);
