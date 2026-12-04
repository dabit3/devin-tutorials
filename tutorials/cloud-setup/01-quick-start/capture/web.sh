#!/usr/bin/env bash
# Second real take: the same items in the Devin web app (app.devin.ai), recorded right after take.sh.
# Prereqs: Chrome on the capture display, signed in, dark theme, started with
#   --user-data-dir=... --remote-debugging-port=29229 --force-dark-mode --kiosk
# and default page zoom 175% (CSS viewport 1097x617): text reads like the Desktop part, and the run
# page's Blueprint rows (build IDs) stay below the fold. Each shot is one fixed frame; edit.py
# hard-cuts between them and drops the page loads.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
ORG=https://app.devin.ai/org/${ORG:-thequantexplorer}
REPO=${REPO:-thequantexplorer/devin-demo-churn-analysis}
rm -f web_events.log
osascript -e 'tell application "Google Chrome" to activate'
node web.mjs nav "$ORG/customize?tab=cloud-setup"
RUN=$(node web.mjs eval "[...document.querySelectorAll('a')].find(a=>a.href.includes('run=')&&a.innerText.includes('${REPO#*/}'))?.href")
[ -n "$RUN" ] && [ "$RUN" != undefined ] || { echo "no run for $REPO"; exit 1; }
node web.mjs nav "$RUN"
until [ "$(node web.mjs eval "(t=>t.includes('Ready')&&!t.includes('The environment is building'))(document.body.innerText)")" = true ]; do
  sleep 20; node web.mjs nav "$RUN"                                # wait for the environment to be ready
done
node web.mjs park
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 web.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 0.3; node web.mjs mark rec_start; sleep 1.5
node web.mjs mark run; sleep 3.5                                    # run: ready; plugins and secrets Created
node web.mjs nav "$ORG/customize?tab=plugins&scope=personal&details=account-upload:user-local-${REPO/\//-}-claude"
node web.mjs park; sleep 1.5
node web.mjs mark plugin; sleep 3                                   # MCP, skill, rules
node web.mjs nav "$ORG/settings/secrets?q=CS01J&tab=personal"; node web.mjs park; sleep 1
node web.mjs mark secrets; sleep 3                                  # names only, values hidden
node web.mjs nav "$ORG/settings/environment/blueprints/$REPO"; sleep 1
node web.mjs eval "document.querySelector('button[aria-label=\"Close terminal\"]')?.click()"
node web.mjs scroll 345; node web.mjs park; sleep 1                 # past the build banner, to the setup steps
node web.mjs mark blueprint; sleep 3
