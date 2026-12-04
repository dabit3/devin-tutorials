#!/bin/bash
# Records /cloud-setup being typed and run on Devin Desktop's Home (full screen on the capture display).
# "/clou" goes in as one keystroke burst so the command menu never lists other plugins' commands;
# the first Return accepts the menu entry, the second runs it.
cd "$(dirname "$0")"
key() { osascript -e 'tell application "System Events" to key code 36'; }
osascript -e 'tell application "Devin" to activate'; sleep 0.5
node cdp.mjs 9335 eval '[...document.querySelectorAll("[contenteditable=true]")].find(e=>e.getAttribute("aria-label")=="Prompt").focus()' >/dev/null
osascript -e 'tell application "System Events" to keystroke "a" using {command down}' -e 'tell application "System Events" to key code 51' -e 'tell application "System Events" to key code 53'
sleep 1
CURSOR=0 ./rec.sh start desktop-type; sleep 2.5
osascript -e 'tell application "System Events" to keystroke "/clou"'; sleep 0.11
./type.sh "d-setup" 0.11; sleep 0.6
key; sleep 0.7; key; sleep 6
./rec.sh stop
