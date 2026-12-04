// node key.mjs Enter  -> press a key in the demo Chrome (CDP 29229)
const t = (await (await fetch('http://127.0.0.1:29229/json')).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0;
const send = (m, p) => new Promise(r => { const i = ++id; ws.addEventListener('message', function h(e) { const d = JSON.parse(e.data); if (d.id === i) { ws.removeEventListener('message', h); r(d.result); } }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const k = { Enter: [13, '\r'], Escape: [27, ''], Backspace: [8, ''], Delete: [46, ''] }[process.argv[2]];
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: process.argv[2], code: process.argv[2], windowsVirtualKeyCode: k[0], text: k[1] || undefined });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: process.argv[2], code: process.argv[2], windowsVirtualKeyCode: k[0] });
ws.close();
