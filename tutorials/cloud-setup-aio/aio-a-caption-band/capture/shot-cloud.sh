#!/bin/bash
# shot-cloud2.sh <shot> — records one fixed-frame Devin Cloud shot from the fullscreen Chrome on the capture display.
# Shots: run | plugin | secrets | blueprint | test | report. Chrome zoom is per shot (set while not recording).
cd "$(dirname "$0")"
B=https://app.devin.ai/org/thequantexplorer; RUN=$(cat run.id)
nav() { node cdp.mjs 9336 nav "$1" >/dev/null; sleep "${2:-4}"; }
js() { node cdp.mjs 9336 eval "$1" | tr -d '"'; }
zoom() { for _ in $(seq 1 "$2"); do osascript -e "tell application \"System Events\" to tell (first process whose unix id is $(pgrep -f "Google Chrome --user-data-dir=$HOME/chrome-aio" | head -1)) to click menu item \"Zoom $1\" of menu \"View\" of menu bar 1" >/dev/null; sleep 0.6; done; sleep 2.5; }
setzoom() { # setzoom <dpr*100>  (capture display is 2x, so 175% = 350)
  local want=$1 cur; for _ in 1 2 3 4 5 6; do cur=$(js 'Math.round(devicePixelRatio*100)')
    [ "$cur" -eq "$want" ] && return; [ "$cur" -lt "$want" ] && zoom In 1 || zoom Out 1; done; }
# CSS px -> global screen points (capture display is 1920 pt wide at x=1600)
pt() { js "(()=>{const r=($1).getBoundingClientRect();return Math.round(1600+(r.x+r.width/2)*1920/innerWidth)+' '+Math.round((r.y+r.height/2)*1920/innerWidth)})()"; }
park() { ./mouse move 3517 1077 300; }
# close any notification toasts (e.g. other sessions finishing) before recording
detoast() { js '(()=>{let n=0;for(const e of document.querySelectorAll("body *")){const s=getComputedStyle(e);if(s.position!=="fixed")continue;const r=e.getBoundingClientRect();if(r.width<120||r.width>600||r.x<innerWidth/2||r.y<innerHeight/2)continue;const b=[...e.querySelectorAll("button")].pop();if(b){b.click();n++}}return n})()' >/dev/null; sleep 0.8; }
case "$1" in
run) setzoom 350; nav "$B/customize?tab=cloud-setup&run=$RUN"; park
  detoast; ./rec.sh start c-run; sleep 6; ./rec.sh stop ;;
plugin) setzoom 400; nav "$B/customize?tab=plugins&scope=personal&details=account-upload:user-local-thequantexplorer-devin-demo-unit-tests-claude"; park
  js "document.activeElement.blur()"; detoast; ./rec.sh start c-plugin; sleep 6; ./rec.sh stop ;;
secrets) setzoom 500; nav "$B/settings/secrets?tab=personal"
  node cdptype.mjs 9336 'input[placeholder="Search secrets"]' 'PAYMENTS_' >/dev/null; sleep 2.5; js "document.activeElement.blur()" >/dev/null
  js '(()=>{const el=document.querySelector("input[placeholder=\"Search secrets\"]");let c=el;while(c&&!(c.scrollHeight>c.clientHeight+20&&getComputedStyle(c).overflowY!="visible"))c=c.parentElement;(c||document.scrollingElement).scrollTop+=el.getBoundingClientRect().y-110})()' >/dev/null; sleep 1; park
  detoast; ./rec.sh start c-secrets; sleep 5; ./rec.sh stop ;;
blueprint) setzoom 350; nav "$B/settings/environment/blueprints/thequantexplorer/devin-demo-unit-tests" 5
  js '(()=>{const el=[...document.querySelectorAll("button,[role=tab]")].find(b=>b.innerText.trim()==="Advanced");let s=el;while(s&&!(s.scrollHeight>s.clientHeight+20&&getComputedStyle(s).overflowY!="visible"))s=s.parentElement;(s||document.scrollingElement).scrollTop+=el.getBoundingClientRect().y-14})()'; sleep 1; park
  detoast; ./rec.sh start c-blueprint; sleep 6; ./rec.sh stop ;;
test) setzoom 350; nav "$B/customize?tab=cloud-setup&run=$RUN"; park
  read X Y < <(pt '[...document.querySelectorAll("a,button")].find(a=>/^Test with Devin$/.test(a.innerText.trim()))')
  detoast; ./rec.sh start c-test; sleep 2; ./mouse click "$X" "$Y" 900; sleep 14; ./rec.sh stop ;;
report) setzoom 350; park; detoast; ./rec.sh start c-report; sleep 7; ./rec.sh stop ;;
esac
