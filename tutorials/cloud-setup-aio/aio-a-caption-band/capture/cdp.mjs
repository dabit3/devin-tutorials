// usage: node cdp.mjs <port> nav <url> | eval <js> | shot <file>
const [port, cmd, arg] = process.argv.slice(2);
const base = 'http://127.0.0.1:' + port;
const tabs = await (await fetch(base + '/json')).json();
const t = tabs.find(x => x.type === 'page' && !x.url.startsWith('devtools') && (process.env.MATCH ? x.url.includes(process.env.MATCH) || x.title.includes(process.env.MATCH) : true));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const send = (method, params = {}) => new Promise(r => { const id = ++n; const h = e => { const m = JSON.parse(e.data); if (m.id === id) { ws.removeEventListener('message', h); r(m.result ?? m.error); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id, method, params })); });
if (cmd === 'nav') { await send('Page.navigate', { url: arg }); await new Promise(r => setTimeout(r, 4000)); console.log((await send('Runtime.evaluate', { expression: 'location.href', returnByValue: true })).result.value); }
if (cmd === 'eval') { const r = await send('Runtime.evaluate', { expression: arg, returnByValue: true, awaitPromise: true }); console.log(JSON.stringify(r.result?.value ?? r, null, 1)); }
if (cmd === 'shot') { const r = await send('Page.captureScreenshot', { format: 'png' }); (await import('fs')).writeFileSync(arg, Buffer.from(r.data, 'base64')); console.log('ok'); }
ws.close();
