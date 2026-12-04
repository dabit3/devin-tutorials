// node click.mjs <port> "<text regex>"  : clicks the smallest visible button/link whose text or aria-label matches
const [port, re] = process.argv.slice(2);
const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
const expr = `(()=>{const r=new RegExp(${JSON.stringify(re)});const m=[...document.querySelectorAll('button,a,[role=button],[role=menuitem],[role=option],[role=tab],li,div')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&(r.test((e.innerText||'').trim())||r.test(e.getAttribute('aria-label')||''))});m.sort((a,b)=>a.getBoundingClientRect().width*a.getBoundingClientRect().height-b.getBoundingClientRect().width*b.getBoundingClientRect().height);const e=m.find(e=>e.matches('button,a,[role=button],[role=menuitem],[role=option],[role=tab]'))||m[0];if(!e)return null;e.click();return (e.innerText||e.getAttribute('aria-label')).slice(0,60)})()`;
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }));
ws.onmessage = e => { console.log(JSON.parse(e.data).result?.result?.value); ws.close(); };
