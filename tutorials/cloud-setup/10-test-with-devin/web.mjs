// web.mjs: drive the Devin web app in a separate Chrome over CDP (port 9336).
//   node web.mjs login            load cookies + localStorage from $DEVIN_WEB_LOGIN_EIGENEXPLORER
//   node web.mjs zoom 1.75        set Chrome's default page zoom (text the same size as Desktop at zoomLevel 3)
//   node web.mjs go URL [SCROLL]  open URL in the app tab, wait for it to load, then scroll the main pane SCROLL px
const PORT = process.env.CDP_PORT || 9336;
const [cmd, arg, arg2] = process.argv.slice(2);
const pages = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).filter(t => t.type === 'page');
const page = pages.find(t => t.url.includes('app.devin.ai')) || pages[0];
const ws = new WebSocket(page.webSocketDebuggerUrl); let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); const p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result); } };
await new Promise(r => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r, j) => { pend.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result.value;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const go = async url => { await send('Page.navigate', { url }); for (let i = 0; i < 60; i++) { await sleep(250); if (await ev('document.readyState') === 'complete') break; } await sleep(2500); };
await send('Page.enable');
if (cmd === 'login') {
  const j = JSON.parse(process.env.DEVIN_WEB_LOGIN_EIGENEXPLORER);
  const cookies = j.cookies.map(c => ({ name: c.name, value: c.value, domain: c.domain, path: c.path || '/', secure: !!c.secure, httpOnly: !!c.httpOnly,
    ...(c.expires > 0 ? { expires: c.expires } : {}), ...(['Strict', 'Lax', 'None'].includes(c.sameSite) ? { sameSite: c.sameSite } : {}) }));
  await send('Network.setCookies', { cookies });
  await go('https://app.devin.ai/robots.txt');
  await ev(`(()=>{const ls=${JSON.stringify(j.localStorage)};for(const k in ls)localStorage.setItem(k,ls[k])})()`);
  await go('https://app.devin.ai/'); console.log(await ev('location.href'));
} else if (cmd === 'zoom') {
  await go('chrome://settings/appearance');
  console.log(await ev(`new Promise(r=>chrome.settingsPrivate.setDefaultZoom(${+arg},()=>chrome.settingsPrivate.getDefaultZoom(r)))`));
} else if (cmd === 'go') {
  await go(arg);
  if (arg2) await ev(`(()=>{const s=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+40&&/auto|scroll/.test(getComputedStyle(e).overflowY)).sort((a,b)=>b.clientHeight-a.clientHeight)[0]||document.scrollingElement;s.scrollTop=${+arg2}})()`);
  await ev('document.activeElement&&document.activeElement.blur()');
}
ws.close();
