#!/usr/bin/env bash
# Opening shot: the real local setup in Ghostty (GitHub Dark High Contrast), recorded at 3840x2160@60
# on the virtual display. One `ls -a` shows the skills (.claude), rules
# (CLAUDE.md, AGENTS.md), MCP config (.mcp.json) and secrets file (.env, never printed). `local.sh setup` only opens the window.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
PROJ=${PROJ:-$HOME/repos/aio-c-status-page}
TMUX_BIN=$(command -v tmux)
T() { "$TMUX_BIN" -L aioc -f "$PWD/tmux.conf" "$@"; }
export CS01_RC=$PWD/bashrc
T kill-server 2>/dev/null || true
T new-session -d -s aioc -x 80 -y 22 -c "$PROJ"
open -na Ghostty.app --args --config-default-files=false --config-file="$PWD/ghostty.conf" \
  --command="$TMUX_BIN -L aioc attach -t aioc"
sleep 4
./move-window "$(pgrep -nf "config-file=$PWD/ghostty.conf")"; sleep 1
osascript -e 'tell application "Ghostty" to activate'; sleep 0.5
osascript -e 'tell application "System Events" to keystroke "f" using {command down, control down}'; sleep 3
T send-keys -t aioc clear Enter; sleep 1
[ "${1:-}" = setup ] && exit 0
rm -f local_events.log
ms() { perl -MTime::HiRes=time -e "printf q(%d), time*1000"; }
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 local.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 1.5; echo "$(ms) rec_start" >> local_events.log
k() { echo "$(ms) $2" >> local_events.log
      T send-keys -t aioc -l "$1"; sleep 0.25; T send-keys -t aioc Enter; sleep 1.6; }
k 'ls -a' ls
sleep 3.5; echo "$(ms) end" >> local_events.log
