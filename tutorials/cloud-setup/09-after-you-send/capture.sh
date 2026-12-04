#!/bin/bash
# Records the takes used by edit.py into $RAW: term.mov (Ghostty: the local files), desk.mov (Devin Desktop), web.mov (plugin, secret, memory)
# and env.mov + env2.mov (blueprint build, cut when the build finishes). Before running:
#   - setup-demo.sh ran; Devin Desktop (dark) is full screen on the 4K virtual display (vdisplay) with
#     --remote-debugging-port=9335, UI zoom 1.728 and the side panel hidden.
#   - Google Chrome is full screen on the same display in kiosk mode, dark, page zoom 175%, signed in to
#     app.devin.ai: --kiosk --force-dark-mode --remote-debugging-port=29230 --user-data-dir=~/chrome-cs09
#   - In a local session on ~/repos/acme-legacy-billing, /cloud-setup sent Bundled plugins (renamed
#     cs09-payments-kit), Secrets (CS09_WEBHOOK_SECRET) and Memory (cs09-release-checklist), and the chat
#     is scrolled so those cards and their Sent run card are in view.
# Every click and scroll is a real, eased macOS pointer event (mouse.m); nothing is drawn on top of the footage.
set -e
cd "$(dirname "$0")"; RAW=${RAW:-~/cs09raw/t6}; mkdir -p "$RAW"
clang -fobjc-arc -framework Foundation -framework ApplicationServices mouse.m -o /tmp/mouse
stop() { pkill -INT -f avfoundation || true; sleep 2; }
build() { node web.mjs probe | grep -o 'Building snapshot\|Last built' | head -1; }

# 1. Blueprint: send it, then film the environment page until the build finishes.
osascript -e 'tell application "Devin" to activate'
read -p "Send '/cloud-setup blueprint' in Devin Desktop and click Send to Devin Cloud, then press Enter "
osascript -e 'tell application "Google Chrome" to activate'; node web.mjs env
VD=1 ./rec.sh "$RAW/env.mov" &
until [ "$(build)" = "Last built" ]; do sleep 10; done; stop
VD=1 ./rec.sh "$RAW/env2.mov" & sleep 5; stop

# 2. Web app: each item where it now lives in Devin Cloud.
# web.marks records when each page is ready (seconds into web.mov); edit.py cuts from those marks.
node web.mjs plugin
VD=1 ./rec.sh "$RAW/web.mov" & now() { python3 -c "import time; print(time.time())"; }; T0=$(now); sleep 4
mark() { python3 -c "print('$1', round($(now) - $T0, 2))" >> "$RAW/web.marks"; }
: > "$RAW/web.marks"
node web.mjs secrets; mark secrets; sleep 4
node web.mjs memory; mark memory; sleep 4; stop

# 3. Ghostty, full screen with ghostty.conf: the local setup that was sent, one command per line of local-setup.txt.
open -na Ghostty --args --config-default-files=false --config-file="$PWD/ghostty.conf" "--command=/usr/bin/env PS1='%1~ %# ' /bin/zsh -f"
read -p "Make the Ghostty window full screen on the virtual display (Cmd+Return), then press Enter "
key() { osascript -e 'on run a' -e 'tell application "System Events" to keystroke (item 1 of a)' -e 'tell application "System Events" to key code 36' -e 'end run' "$1"; }
G=$(pgrep -nf "config-file=$PWD/ghostty.conf")
osascript -e "tell application \"System Events\" to set frontmost of (first process whose unix id is $G) to true"; sleep 0.5
key "cd ~/repos/acme-legacy-billing && clear"; sleep 1; /tmp/mouse move 3500 2100 0.1
VD=1 ./rec.sh "$RAW/term.mov" & sleep 2
while IFS= read -r l; do key "$l"; sleep 0.7; done < local-setup.txt; sleep 4; stop

# 4. Desktop: open the run from its card and scroll the per-item results.
osascript -e 'tell application "Devin" to activate'; /tmp/mouse move 2900 1500 0.2
VD=1 ./rec.sh "$RAW/desk.mov" & sleep 2.5
node go.mjs click "Open" 0 1.1; sleep 3.5
/tmp/mouse move 2500 1000 0.6; /tmp/mouse scroll 320 1.0; sleep 2.5; stop
