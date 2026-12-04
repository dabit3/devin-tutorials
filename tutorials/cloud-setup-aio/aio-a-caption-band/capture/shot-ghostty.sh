#!/bin/bash
# Records the Ghostty beat on the 4K capture display (avfoundation screen 1).
cd "$(dirname "$0")" && mkdir -p raw
key() { osascript -e 'tell application "System Events" to key code 36'; }
osascript -e 'tell application "System Events" to tell process "ghostty" to set frontmost to true'
osascript -e 'tell application "System Events" to keystroke "l" using {control down}'; sleep 1
./mouse move 800 500 100
ffmpeg -hide_banner -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "1:none" -c:v h264_videotoolbox -b:v 40M -r 60 raw/ghostty.mp4 & FF=$!
sleep 1.5
for c in "git remote get-url origin" "ls .claude/skills" "cat CLAUDE.md" "cat .mcp.json" "sed 's/=.*/=••••••••/' .env"; do ./type.sh "$c" 0.02; sleep 0.2; key; sleep 0.9; done
sleep 3; kill -INT $FF; wait $FF
