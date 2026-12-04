// Opening shot: the real local agent files in Ghostty (full screen on the same display), typed with real keystrokes.
// Records the display with ffmpeg and logs event times to raw/intro.events.json (edit.py cuts on them).
import { spawn, execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const DEV = +(process.env.DEV || 1), OUT = process.env.OUT || 'raw/intro.mp4';
const CMDS = [['tree -a --noreport .claude .agents', 1300], ['cat CLAUDE.md', 1100], ["jq -c '.mcpServers | keys' .mcp.json", 1800]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const osa = (...lines) => execFileSync('osascript', lines.flatMap(l => ['-e', l]));
const type = s => execFileSync('osascript', ['-e', 'on run argv', '-e', 'tell application "System Events"',
  '-e', 'repeat with c in characters of (item 1 of argv)', '-e', 'keystroke c', '-e', 'delay 0.03', '-e', 'end repeat',
  '-e', 'end tell', '-e', 'end run', s]);
const enter = () => osa('tell application "System Events" to key code 36');
const ev = []; let t0;
const log = name => { const e = { name, t: (Date.now() - t0) / 1000 }; ev.push(e); console.log(JSON.stringify(e)); };
osa('tell application "System Events" to set frontmost of process "ghostty" to true');
execFileSync('tools/mouse', ['move', '800', '600', '0.05']);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '1', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${DEV}:none`, '-c:v', 'h264_videotoolbox', '-b:v', '70M', '-g', '60', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
t0 = Date.now(); await sleep(2000); log('start');
for (const [i, [cmd, hold]] of CMDS.entries()) { log(`type${i}`); type(cmd); await sleep(150); enter(); log(`run${i}`); await sleep(hold); }
log('end');
ff.stdin.write('q'); await new Promise(r => ff.on('exit', r));
fs.writeFileSync(OUT.replace(/\.mp4$/, '.events.json'), JSON.stringify(ev, null, 1));
