// Minimal CDP driver for the Devin Desktop workbench (port 9335).
export async function connect(port = 9335) {
  const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page' && /workbench/.test(x.url)) ;
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const send = (method, params = {}) => new Promise(r => { const i = ++id; const h = e => { const m = JSON.parse(e.data); if (m.id === i) { ws.removeEventListener('message', h); r(m.result); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (fn, ...args) => (await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true })).result.value;
  // center of smallest visible element whose own text (or aria-label) equals t
  const find = (t, sel = '*') => ev((t, sel) => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width && b.height && b.bottom > 0 && b.top < innerHeight; };
    const es = [...document.querySelectorAll(sel)].filter(e => vis(e) && (e.getAttribute('aria-label') === t || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === t)));
    const e = es.pop(); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, l: b.x, t: b.y };
  }, t, sel);
  const zoom = async () => ev(() => devicePixelRatio / 2);
  const mouse = async (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: type === 'mouseMoved' ? 0 : 1, ...extra });
  const click = async (x, y) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
  const text = () => ev(() => document.body.innerText);
  return { send, ev, find, click, mouse, text, ws };
}
