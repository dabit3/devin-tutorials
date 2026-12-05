// Drive Devin Desktop over CDP and log each action's wall time for the edit.
import { connect, sleep } from './drv.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const [cmd, arg, label] = process.argv.slice(2);
const c = await connect();
const log = l => fs.appendFileSync(process.env.EVENTS || 'events.log', `${Date.now()} ${l}\n`);
// Clicks move the real macOS cursor (./mouse, built from mouse.m) so the recording shows it.
const z = 1920 / await c.ev('innerWidth');
const mouse = async (x, y, click) => {
  execFileSync('./mouse', [String(x * z), String(y * z), String(click ? 900 : 700), click ? 'click' : 'move']);
};
const find = t => c.ev(`(()=>{const t=${JSON.stringify(t)};const m=[...document.querySelectorAll('button,[role=button],[role=checkbox],label,a,div,span')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&((e.innerText||'').trim()===t||e.getAttribute('aria-label')===t)});m.sort((a,b)=>a.getBoundingClientRect().width*a.getBoundingClientRect().height-b.getBoundingClientRect().width*b.getBoundingClientRect().height);const e=m.find(e=>e.matches('button,[role=button],[role=checkbox],a'))||m[0];if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
if (cmd === 'click') {
  const p = arg.includes(',') && /^\d/.test(arg) ? arg.split(',').map(Number) : await find(arg);
  if (!p) { console.log('NOT FOUND', arg); process.exit(1); }
  await mouse(p[0], p[1], true); log(label || `click ${arg}`); console.log('clicked', p);
} else if (cmd === 'type') {
  log(label || `type ${arg}`);
  for (const ch of arg) { await c.send('Input.insertText', { text: ch }); await sleep(65 + Math.random() * 40); }
} else if (cmd === 'park') {
  await mouse(...(arg ? arg.split(',').map(Number) : [700, 160]));
} else if (cmd === 'mark') { log(arg); }
else if (cmd === 'eval') console.log(JSON.stringify(await c.ev(arg)));
else if (cmd === 'text') {
  console.log(await c.ev(`[...document.querySelectorAll('.part.editor, .part.auxiliarybar, main, [class*=panel]')].map(e=>e.innerText).join('\\n=====\\n').slice(0,${arg||3000})`));
}
c.ws.close();
