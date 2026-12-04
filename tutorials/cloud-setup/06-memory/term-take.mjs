// Opening real take: Ghostty (full screen on the capture display) lists and prints the local Claude Code memory
// that take.mjs then sends. Usage: GHOSTTY_PID=<pid> node term-take.mjs. Writes term.mp4 and term-events.json.
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
const SCREEN = process.env.SCREEN ?? '1';
const PICK1 = process.env.PICK1 ?? 'cs06-seed-data.md'; // the memory file take.mjs sends; use the same PICK1
const CMDS = ['cd ~/.claude/projects/*cs06-orbit/memory', 'ls', `cat ${PICK1}`, 'cat MEMORY.md'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const osa = s => execFileSync('osascript', ['-e', `tell application "System Events" to ${s}`]);
osa(`set frontmost of (first process whose unix id is ${process.env.GHOSTTY_PID}) to true`);
await sleep(800);
osa('keystroke "k" using command down'); // clear the screen and scrollback
await sleep(800);
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '0', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${SCREEN}:none`, '-c:v', 'h264_videotoolbox', '-b:v', '80M', '-color_range', 'tv', 'term.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
let ffExit = null; ff.on('exit', c => { ffExit = c; });
await sleep(1200); // avfoundation warm-up; its first frame is t=0
const t0 = Date.now() - 1000; const E = {}; const mark = k => { E[k] = { t: (Date.now() - t0) / 1000 }; console.log(k, E[k]); };
mark('start');
for (const [i, c] of CMDS.entries()) {
  await sleep(i ? 700 : 400);
  osa(`keystroke ${JSON.stringify(c)}`); await sleep(150); osa('key code 36');
  mark(`cmd${i}`);
}
await sleep(1800);
mark('end');
if (ffExit !== null) { console.error('ffmpeg exited early'); process.exit(1); }
ff.stdin.write('q');
await new Promise(r => ff.on('exit', r));
fs.writeFileSync('term-events.json', JSON.stringify(E, null, 1));
