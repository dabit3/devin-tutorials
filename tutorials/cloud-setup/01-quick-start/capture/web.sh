#!/usr/bin/env bash
# Second real take: the same items in the Devin web app (app.devin.ai), recorded right after take.sh.
# Prereqs: Chrome on the capture display, signed in, dark theme, started with
#   --user-data-dir=... --remote-debugging-port=29229 --force-dark-mode --kiosk
# and default page zoom 150% (CSS viewport 1280x720), so text reads like the Desktop part.
# Each shot is one fixed frame; edit.py hard-cuts between them and drops the page loads.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
ORG=https://app.devin.ai/org/${ORG:-thequantexplorer}
REPO=${REPO:-thequantexplorer/devin-demo-csv-analysis}
rm -f web_events.log
osascript -e 'tell application "Google Chrome" to activate'
node web.mjs nav "$ORG/customize?tab=cloud-setup"
RUN=$(node web.mjs eval "[...document.querySelectorAll('a')].find(a=>a.href.includes('run=')&&a.innerText.includes('${REPO#*/}'))?.href")
[ -n "$RUN" ] && [ "$RUN" != undefined ] || { echo "no run for $REPO"; exit 1; }
node web.mjs nav "$RUN"; node web.mjs park
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 web.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 0.3; node web.mjs mark rec_start; sleep 1.5
node web.mjs mark run_top; sleep 3                                  # run: plugins + secrets Created
node web.mjs wheel 600; sleep 1.2; node web.mjs mark run_bottom; sleep 3   # memory + Blueprint
node web.mjs nav "$ORG/customize?tab=plugins&scope=personal"
node web.mjs click 943,121; sleep 0.6; node web.mjs type "${REPO#*/}"; sleep 1.5   # plugin search
node web.mjs click "local-${REPO/\//-}-claude"; node web.mjs park; sleep 2
node web.mjs mark plugin; sleep 3.5                                 # MCPs, skills, rules
node web.mjs nav "$ORG/settings/secrets?q=CS01D&tab=personal"; sleep 1
node web.mjs mark secrets; sleep 3                                  # names only, values hidden
node web.mjs nav "$RUN"
node web.mjs click "$(node web.mjs eval "[...document.querySelectorAll('*')].find(e=>e.children.length===0&&/^memory-cs01d/.test(e.textContent.trim()))?.textContent.trim()")"
node web.mjs park; sleep 2.5; node web.mjs mark memory; sleep 3     # the imported note
node web.mjs nav "$ORG/settings/environment/blueprints/$REPO"; sleep 1
node web.mjs mark blueprint; sleep 3.5                              # repo blueprint + snapshot build
