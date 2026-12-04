#!/bin/bash
# capture-web.sh OUT.mp4: the Devin web app part, recorded on the same 4K virtual display.
# Chrome runs as its own instance in app mode (no browser chrome), full screen on the virtual display:
#   open -na "Google Chrome" --args --user-data-dir=$HOME/cs10-work/web/profile --remote-debugging-port=9336 \
#     --force-dark-mode --no-first-run --window-position=1700,40 --start-fullscreen --app=https://app.devin.ai/
#   node web.mjs login && node web.mjs zoom 1.75   (once; then relaunch so the app window opens zoomed)
# Points are global CG coordinates; the virtual display starts at x=1600.
set -e
cd "$(dirname "$0")"
OUT=${1:-$HOME/cs10-work/segW.mp4}
ORG=https://app.devin.ai/org/thequantexplorer
RUN=$ORG/customize?tab=cloud-setup\&run=${CS10_RUN:?set CS10_RUN to the run id, e.g. csr-s-...}
M=$(mktemp -d)/cs10-mouse
swiftc -O mouse.swift -o "$M"
node web.mjs go "$RUN"
$M move 2900 950 300                      # pointer rests in the empty area under the run
./rec.sh "$OUT" 17 & REC=$!
sleep 3
$M click 2203 727 700                     # the CS10B_LEDGER_API_KEY row opens Secrets filtered to it
sleep 0.3; $M move 1500 727 150           # pointer off the virtual display while the page loads
sleep 5
node web.mjs go $ORG/settings/environment/blueprints/thequantexplorer/ledger-api 400   # scrolled past the banner to the setup steps
wait $REC
