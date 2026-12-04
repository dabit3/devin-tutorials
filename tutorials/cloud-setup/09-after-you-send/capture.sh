#!/bin/bash
# Records the one take used by edit.py. Before running:
#   - setup-demo.sh ran, Devin Desktop (dark) is open full screen on the 4K virtual display (vdisplay)
#     with --remote-debugging-port=9335 and its UI zoom raised (zoom factor 1.728), the side panel hidden.
#   - /cloud-setup was sent in a local session on ~/repos/acme-legacy-billing and every card was sent,
#     so the chat ends with the Cloud setup run card showing Sent.
# Every click and scroll is a real, eased macOS pointer event (mouse.m); nothing is drawn on top of the footage.
set -e
cd "$(dirname "$0")"; RAW=${RAW:-~/cs09raw}; mkdir -p "$RAW"
clang -fobjc-arc -framework Foundation -framework ApplicationServices mouse.m -o /tmp/mouse

# Open -> per-item results -> Back to cloud setup (Customize > Cloud Setup) -> click the run again
/tmp/mouse move 800 600 0.2   # pointer starts off the recorded display
VD=1 ./rec.sh "$RAW/take.mov" & sleep 2.5
node go.mjs click "Open" 0 1.1; sleep 3.5
/tmp/mouse move 2500 1000 0.6; /tmp/mouse scroll 320 1.0; sleep 2
/tmp/mouse scroll -320 0.8; sleep 0.6
node go.mjs click "Back to cloud setup" 0 1.0; sleep 2.5
node go.mjs click "thequantexplorer/acme-legacy-billing" 0 1.0; sleep 3.5
pkill -INT -f avfoundation || true; sleep 2
