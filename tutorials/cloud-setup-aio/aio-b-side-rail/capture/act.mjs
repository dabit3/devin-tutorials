// node act.mjs <cmd> [arg]: drive Devin Desktop (CDP 9335) on the capture display with a real eased pointer.
// cmds: type <text> | send | click <regex> [nth-from-end] | hover <regex> | text | park
import { execFileSync } from 'child_process';
const [cmd, arg, nth = '0'] = process.argv.slice(2);
const S = +(process.env.S || 1.2 ** 3), OX = 1600, OY = 0, M = new URL('./mouse', import.meta.url).pathname;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t = (await (await fetch(`http://127.0.0.1:${process.env.PORT || 9335}/json`)).json()).find(x => x.type === 'page' && x.title && (!process.env.PORT || x.url.startsWith('https://app.devin.ai')));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } };
const cdp = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value;
const move = (x, y, ms = 700) => execFileSync(M, ['move', String(OX + x * S), String(OY + y * S), String(ms)]);
const find = re => ev(`(()=>{const r=new RegExp(${JSON.stringify(re)});const m=[...document.querySelectorAll('button,a,[role=button],[role=checkbox],[role=menuitem],[role=option],[role=tab],input[type=checkbox],label')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&(r.test((e.innerText||'').trim())||r.test(e.getAttribute('aria-label')||''))});const e=m[m.length-1-${+nth}];if(!e)return null;e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,(e.innerText||e.getAttribute('aria-label')).slice(0,50)]})()`);
const press = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
if (cmd === 'type') {
  const ed = `[...document.querySelectorAll('[contenteditable=true]')].pop()`;
  const [x, y] = await ev(`(()=>{const b=${ed}.getBoundingClientRect();return [b.x+80,b.y+b.height/2]})()`);
  move(x, y, 800); await sleep(150); await press(x, y); await ev(`${ed}.focus()`);
  for (const ch of arg) { await cdp('Input.insertText', { text: ch }); await sleep(70); }
} else if (cmd === 'send') {
  await ev(`[...document.querySelectorAll('[contenteditable=true]')].pop().focus()`);
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
} else if (cmd === 'click' || cmd === 'hover') {
  const r = await find(arg); if (!r) { console.log('NOTFOUND'); process.exit(2); }
  move(r[0], r[1], 650); await sleep(180); if (cmd === 'click') await press(r[0], r[1]); console.log(r[2]);
} else if (cmd === 'at') {
  const [x, y] = arg.split(',').map(Number); move(x, y, 650); await sleep(180); await press(x, y);
} else if (cmd === 'text') {
  console.log(await ev(`document.querySelector('.monaco-workbench').innerText`));
} else if (cmd === 'park') execFileSync(M, ['move', '700', '600', '50']);
ws.close();
