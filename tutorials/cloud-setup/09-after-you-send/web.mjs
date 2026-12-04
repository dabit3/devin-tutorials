// node web.mjs <yaml|plugin|secrets|memory> : stage a page in the kiosk Chrome (CDP port 29230) before a shot
import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:29230', defaultViewport: null });
const p = (await b.pages())[0];
const O = 'https://app.devin.ai/org/thequantexplorer';
const go = async u => { await p.goto(u, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {}); await new Promise(r => setTimeout(r, 2500)); };
const st = process.argv[2];
if (st === 'yaml') {  // the repo's blueprint, scrolled so only its setup steps (environment.yaml) are in view
  await go(`${O}/settings/environment/blueprints/thequantexplorer/acme-legacy-billing`);
  await p.evaluate(() => { const t = document.evaluate("//button[normalize-space()='Blueprint'] | //*[@role='tab'][normalize-space()='Blueprint']", document, null, 9, null).singleNodeValue;
    t.scrollIntoView({ block: 'start' }); let s = t.parentElement; while (s && s.scrollHeight <= s.clientHeight + 5) s = s.parentElement; if (s) s.scrollTop -= 24; document.activeElement?.blur(); });
}
if (st === 'plugin') { await go(`${O}/customize?tab=plugins&details=account-upload:user-cs09-payments-kit`); await p.evaluate(() => document.activeElement?.blur()); }
if (st === 'secrets') { await go(`${O}/settings/secrets?tab=personal`); await p.click('input[placeholder="Search secrets"]'); await p.keyboard.type('CS09_WEBHOOK'); await new Promise(r => setTimeout(r, 1500)); await p.evaluate(() => document.activeElement?.blur()); }
if (st === 'memory') {
  await go(`${O}/customize?tab=memory`);
  await p.evaluate(() => { const r = [...document.querySelectorAll('*')].find(e => e.shadowRoot).shadowRoot;
    const e = [...r.querySelectorAll('*')].filter(e => e.childElementCount === 0 && /cs09-release/.test(e.textContent) && e.getBoundingClientRect().width)[0];
    e.scrollIntoView({ block: 'center' }); e.click(); });
  await new Promise(r => setTimeout(r, 2000));
  await p.evaluate(() => { const h = document.evaluate("//*[text()='Memory files']", document, null, 9, null).singleNodeValue; h.scrollIntoView({ block: 'start' }); let s = h.parentElement; while (s && s.scrollHeight <= s.clientHeight + 5) s = s.parentElement; if (s) s.scrollTop -= 16; document.activeElement?.blur(); });
}
await new Promise(r => setTimeout(r, 800));
console.log(st, await p.evaluate(() => (document.querySelector('main') || document.body).innerText.slice(0, 300).replace(/\n+/g, ' / ')));
await b.disconnect();
