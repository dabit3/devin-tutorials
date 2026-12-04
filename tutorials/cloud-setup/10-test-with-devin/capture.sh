#!/bin/bash
# One take: click Test with Devin on the Cloud setup run card and keep recording until the cloud session reports.
# Before: Devin Desktop 3.16+ runs with --remote-debugging-port=9335 and "window.zoomLevel": 3, a Local
# session on ~/repos/cs10b-ledger ran /cloud-setup, and Bundled plugins + Secrets were sent.
set -e
cd "$(dirname "$0")"
clang -fobjc-arc -framework Foundation -framework CoreGraphics vdisplay.m -o /tmp/cs10-vd
swiftc -O mouse.swift -o /tmp/cs10-mouse
/tmp/cs10-vd & sleep 3                       # 1920x1080@2x display at x=1600 (right of the 1600x1200 main display)
osascript -e 'tell application "System Events" to tell process "Devin"
set position of window 1 to {1700, 50}
delay 1
set value of attribute "AXFullScreen" of window 1 to true
end tell'
sleep 3
/tmp/cs10-mouse click 1645 34 300            # hide the sessions list
/tmp/cs10-mouse click 3469 104 300           # hide the empty side panel
/tmp/cs10-mouse warp 1590 701                # park the pointer off the recorded display, clear of the sidebar
./rec.sh "${1:-$HOME/cs10braw.mp4}" 50 & REC=$!
sleep 2
/tmp/cs10-mouse move 2150 790 650            # approach from below, past the Open button
/tmp/cs10-mouse click 2257 701 450           # Test with Devin
wait $REC                                    # the virtual display stays up for retakes
