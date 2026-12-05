#!/bin/bash
# shot-wow.sh — records the "it's all in Devin Cloud" drawers: one skill, the rule and the MCP, each opened from the sent plugin.
cd "$(dirname "$0")"; mkdir -p raw
B=https://app.devin.ai/org/thequantexplorer
PLUG="$B/customize?tab=plugins&scope=personal&details=account-upload:user-local-thequantexplorer-devin-demo-unit-tests-claude"
CHROME=$(pgrep -f "Google Chrome --user-data-dir=$HOME/chrome-aio" | head -1)
js() { node cdp.mjs 9336 eval "$1" | tr -d '"'; }
zoom() { osascript -e "tell application \"System Events\" to tell (first process whose unix id is $CHROME) to click menu item \"Zoom $1\" of menu \"View\" of menu bar 1" >/dev/null; sleep 2; }
setzoom() { local cur; for _ in 1 2 3 4 5 6; do cur=$(js 'Math.round(devicePixelRatio*100)'); [ "$cur" -eq "$1" ] && return; [ "$cur" -lt "$1" ] && zoom In || zoom Out; done; }
clicktxt() { js "(()=>{const e=[...document.querySelectorAll('*')].filter(x=>x.children.length==0&&x.innerText&&x.innerText.trim()=='$1').pop();e.click();return 1})()" >/dev/null; }
detoast() { js '(()=>{for(const e of document.querySelectorAll("body *")){const s=getComputedStyle(e);if(s.position!=="fixed")continue;const r=e.getBoundingClientRect();if(r.width<120||r.width>600||r.x<innerWidth/2||r.y<innerHeight/2)continue;const b=[...e.querySelectorAll("button")].pop();if(b)b.click()}})()' >/dev/null; sleep 0.8; }
# Chrome zoom is per site: open Devin Cloud first so the zoom lands on app.devin.ai.
node cdp.mjs 9336 nav "$PLUG" >/dev/null; sleep 5; setzoom 400
for item in write-payment-tests CLAUDE sequential-thinking; do
  node cdp.mjs 9336 nav "$PLUG" >/dev/null; sleep 5; clicktxt "$item"; sleep 3
  js "document.activeElement.blur()" >/dev/null; ./mouse move 3517 1077 300; detoast
  CURSOR=0 ./rec.sh start "w-$item"; sleep 4; ./rec.sh stop
done
