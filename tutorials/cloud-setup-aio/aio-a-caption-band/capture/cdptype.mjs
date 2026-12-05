// usage: node cdptype.mjs <port> <cssSelector> <text> — real click on the element, then types text via Input.insertText
const [port, sel, text] = process.argv.slice(2);
const tabs = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
const t = tabs.find(x => x.type === 'page' && !x.url.startsWith('devtools'));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const send = (method, params = {}) => new Promise(r => { const id = ++n; const h = e => { const m = JSON.parse(e.data); if (m.id === id) { ws.removeEventListener('message', h); r(m.result ?? m.error); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;
const [x, y] = await ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
await new Promise(r => setTimeout(r, 300));
for (const ch of text) { await send('Input.insertText', { text: ch }); await new Promise(r => setTimeout(r, 40)); }
console.log('typed');
ws.close();
