// Records the opening shot: the real local MCP and plugin config, in Ghostty full screen on the virtual display.
// PROJECT is the project folder open in Ghostty.
// Prereqs: Ghostty started with ghostty.conf, full screen on the capture display, frontmost, at an empty prompt in the project.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
const OUT = process.env.OUT || 'local.mov';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const osa = s => execFileSync('osascript', ['-e', `tell application "System Events" to ${s}`]);
const log = []; let T0 = 0; const mark = n => { log.push({ n, t: (Date.now() - T0) / 1000 }); console.log(n, log.at(-1).t); };
const type = async cmd => { for (const ch of cmd) { osa(`keystroke "${ch.replace(/["\\]/g, '\\$&')}"`); await sleep(25); } };
const enter = () => osa('key code 36');

const mcp = fs.readFileSync(`${process.env.PROJECT || '.'}/.mcp.json`, 'utf8'); // the shot prints this file
if (/"(headers|env)"\s*:|token|secret|key|password|bearer/i.test(mcp)) { console.log('.mcp.json may hold credentials: use a demo file with names and URLs only'); process.exit(1); }
try { execFileSync('jq', ['--version']); } catch { console.log('jq is not installed'); process.exit(1); }
if (process.env.MOUSE) execFileSync(process.env.MOUSE, ['move', 1500, 540, 300]); // pointer parked off the captured display
osa('keystroke "l" using control down'); await sleep(800);
const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'avfoundation', '-capture_cursor', '0', '-framerate', '60', '-pixel_format', 'nv12', '-i', `${process.env.SCREEN || '1'}:none`,
  '-c:v', 'h264_videotoolbox', '-b:v', '40M', '-pix_fmt', 'yuv420p', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise(r => ff.on('close', r));
T0 = Date.now(); await sleep(1500);
if (ff.exitCode !== null || !fs.statSync(OUT, { throwIfNoEntry: false })?.size) { console.log('ffmpeg is not recording'); ff.kill('SIGKILL'); process.exit(1); }
mark('start'); await sleep(400);
mark('type-mcp'); await type('cat .mcp.json'); enter(); mark('mcp');
await sleep(1600);
mark('type-plugins'); await type("jq '.plugins | keys' ~/.claude/plugins/installed_plugins.json"); enter(); mark('plugins');
await sleep(2400); mark('end');
ff.stdin.write('q'); await done;
fs.writeFileSync(OUT.replace(/\.\w+$/, '.json'), JSON.stringify({ log }, null, 1));
