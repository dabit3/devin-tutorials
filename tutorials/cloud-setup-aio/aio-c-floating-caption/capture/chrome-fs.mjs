// Put the demo Chrome (CDP 29229) in full screen on its current display.
const t = (await (await fetch('http://127.0.0.1:29229/json')).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0;
const send = (m, p = {}) => new Promise(r => { const i = ++id; ws.addEventListener('message', function h(e) { const d = JSON.parse(e.data); if (d.id === i) { ws.removeEventListener('message', h); r(d.result ?? d.error); } }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const { windowId } = await send('Browser.getWindowForTarget');
console.log(await send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'fullscreen' } }));
ws.close();
