// Drive app.devin.ai in the demo Chrome over CDP (port 29229) and log action times to $EVENTS (default web_events.log).
// node web.mjs nav <url> | click "<exact text>" | click x,y | type <text> | wheel <dy> | scroll <px> | eval <js> | mark <name>
import { appendFileSync } from 'node:fs';
const [cmd, arg] = process.argv.slice(2);
const t = (await (await fetch('http://127.0.0.1:29229/json')).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0;
const send = (m, p = {}) => new Promise(r => { const i = ++id; const h = e => { const d = JSON.parse(e.data); if (d.id === i) { ws.removeEventListener('message', h); r(d.result ?? d.error); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = s => appendFileSync(process.env.EVENTS || 'web_events.log', `${Date.now()} ${s}\n`);
const mouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(100);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
if (cmd === 'nav') { await send('Page.navigate', { url: arg }); await sleep(5000); }
else if (cmd === 'click') {
  let p = /^\d+,\d+$/.test(arg) ? arg.split(',').map(Number) : await ev(`(()=>{const el=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&(e.textContent||'').trim()===${JSON.stringify(arg)}&&e.getBoundingClientRect().width&&e.getBoundingClientRect().right<=innerWidth).pop(); if(!el)return null; el.scrollIntoViewIfNeeded?.(); const b=el.getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2]})()`);
  if (!p) { console.error('NOT FOUND', arg); process.exit(1); }
  await mouse(...p);
} else if (cmd === 'type') { for (const ch of arg) { await send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch, key: ch }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch }); await sleep(45); } }
else if (cmd === 'wheel') { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 400, deltaX: 0, deltaY: +arg }); }
else if (cmd === 'scroll') console.log(await ev(`(()=>{const e=[...document.querySelectorAll('div')].filter(e=>/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+20&&!e.closest('.monaco-editor')).sort((a,b)=>b.clientHeight-a.clientHeight)[0]; if(!e)return null; e.scrollTop=${+arg}; return e.scrollTop})()`));
else if (cmd === 'park') { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1270, y: 710 }); }
else if (cmd === 'eval') console.log(await ev(arg));
else if (cmd === 'mark') log(arg);
ws.close();
