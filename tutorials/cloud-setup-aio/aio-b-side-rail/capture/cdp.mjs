// node cdp.mjs <port> nav <url> | eval <js> | shot <file>
const [port, cmd, arg] = process.argv.slice(2);
const ts = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const t = ts.find(x => x.type === 'page' && !x.url.startsWith('devtools')) ;
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0;
const send = (m, p = {}) => new Promise(r => { const i = ++id; const h = e => { const d = JSON.parse(e.data); if (d.id === i) { ws.removeEventListener('message', h); r(d.result ?? d.error); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description; };
if (cmd === 'nav') { await send('Page.navigate', { url: arg }); await new Promise(r => setTimeout(r, +(process.argv[5] || 6000))); console.log(await ev('location.href')); }
else if (cmd === 'eval') console.log(typeof (await ev(arg)) === 'string' ? await ev(arg) : JSON.stringify(await ev(arg)));
else if (cmd === 'shot') { const r = await send('Page.captureScreenshot', { format: 'png' }); (await import('fs')).writeFileSync(arg, Buffer.from(r.data, 'base64')); console.log(arg); }
ws.close();
