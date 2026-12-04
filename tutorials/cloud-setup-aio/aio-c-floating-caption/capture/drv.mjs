// Minimal CDP driver for Devin Desktop workbench.
export async function connect(port = 9335, sel = 'vscode-file') {
  const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page' && x.url.includes(sel));
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const ev = [];
  const send = (m, p = {}) => new Promise(r => { const i = ++id; const h = e => { const d = JSON.parse(e.data); if (d.id === i) { ws.removeEventListener('message', h); r(d.result ?? d.error); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const ev_ = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;
  return { ws, send, ev: ev_ };
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));
