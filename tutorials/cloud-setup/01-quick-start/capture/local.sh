#!/usr/bin/env bash
# Opening shot: the real local setup in Ghostty (GitHub Dark High Contrast), recorded at 3840x2160@60.
# One pane in the project: its origin repo, the skill and rule files, the MCP config and the .env secrets
# (values masked). Run before take.sh; edit.py speeds up the typing.
# `local.sh setup` only opens the window.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
PROJ=${PROJ:-$HOME/repos/cs01f-ledger}
TMUX_BIN=$(command -v tmux)
T() { "$TMUX_BIN" -L cs01 -f "$PWD/tmux.conf" "$@"; }
export CS01_RC=$PWD/bashrc
T kill-server 2>/dev/null || true
T new-session -d -s cs01 -x 100 -y 24 -c "$PROJ"
open -na Ghostty.app --args --config-default-files=false --config-file="$PWD/ghostty.conf" \
  --command="$TMUX_BIN -L cs01 attach -t cs01"
sleep 4; MW=${MW:-./move-window}   # built from move-window.m; finds the 1920x1080 capture display
"$MW" "$(pgrep -nf "config-file=$PWD/ghostty.conf")"; sleep 1
osascript -e 'tell application "Ghostty" to activate'; sleep 0.5   # native full screen (Ctrl+Cmd+F)
osascript -e 'tell application "System Events" to keystroke "f" using {command down, control down}'; sleep 3
T send-keys -t cs01 clear Enter; sleep 1
[ "${1:-}" = setup ] && exit 0
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 local.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 1.5
k() { T send-keys -t cs01 -l "$1"; sleep 0.25; T send-keys -t cs01 Enter; sleep 0.6; }
k "sed -n 's/.*url = //p' .git/config"
k 'find .claude CLAUDE.md AGENTS.md -type f'
k "jq -r '.mcpServers | keys[]' ~/.claude.json"
k "sed 's/=.*/=••••••••/' .env"
sleep 3
