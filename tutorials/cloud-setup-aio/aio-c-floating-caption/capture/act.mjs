// Drive Devin Desktop over CDP and log each action's wall time for the edit.
import { connect, sleep } from './drv.mjs';
import fs from 'node:fs';
const [cmd, arg, label] = process.argv.slice(2);
const c = await connect();
const log = l => fs.appendFileSync(process.env.EVENTS || 'events.log', `${Date.now()} ${l}\n`);
const mouse = async (x, y, click) => {
  await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  if (!click) return;
  await sleep(120);
  await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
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
else if (cmd === 'wait') {   // wait until the JS predicate is true (timeout 180 s)
  const t0 = Date.now();
  while (!(await c.ev(arg))) { if (Date.now() - t0 > 180000) { console.log('TIMEOUT', arg); process.exit(1); } await sleep(250); }
  if (label) log(label);
} else if (cmd === 'cbox') {   // click the checkbox in the row whose label is exactly arg
  const p = await c.ev(`(()=>{const l=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()===${JSON.stringify(arg)}&&e.getBoundingClientRect().width);if(!l)return null;let r=l;for(let i=0;i<6&&r;i++,r=r.parentElement){const b=r.querySelector('[role=checkbox],input[type=checkbox],button[aria-checked]');if(b){const q=b.getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2]}}return null})()`);
  if (!p) { console.log('NOT FOUND', arg); process.exit(1); }
  await mouse(p[0], p[1], true); log(label || `cbox ${arg}`); console.log('clicked', p);
} else if (cmd === 'text') {
  console.log(await c.ev(`[...document.querySelectorAll('.part.editor, .part.auxiliarybar, main, [class*=panel]')].map(e=>e.innerText).join('\\n=====\\n').slice(0,${arg||3000})`));
}
c.ws.close();
