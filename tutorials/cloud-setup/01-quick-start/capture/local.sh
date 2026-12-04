#!/usr/bin/env bash
# Opening shot: the real local setup in Ghostty (GitHub Dark High Contrast), recorded at 3840x2160@60.
# Left pane: the project (origin repo, agent files, .env with values masked). Right pane: home-folder
# agent files (rules, MCPs, secrets masked, memory). Run before take.sh; edit.py speeds up the typing.
# `local.sh setup` only opens the window.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
PROJ=${PROJ:-$HOME/repos/cs01-ledger-lite}
TMUX_BIN=$(command -v tmux)
T() { "$TMUX_BIN" -L cs01 -f "$PWD/tmux.conf" "$@"; }
export CS01_RC=$PWD/bashrc
T kill-server 2>/dev/null || true
T new-session -d -s cs01 -x 160 -y 40 -c "$PROJ"
T split-window -h -t cs01 -c "$HOME"
open -na Ghostty.app --args --config-default-files=false --config-file="$PWD/ghostty.conf" \
  --command="$TMUX_BIN -L cs01 attach -t cs01"
sleep 4; MW=${MW:-./move-window}   # built from move-window.m; finds the 1920x1080 capture display
"$MW" "$(pgrep -nf "config-file=$PWD/ghostty.conf")"; sleep 1
osascript -e 'tell application "Ghostty"' -e 'activate' \
  -e 'perform action "toggle_fullscreen" on focused terminal of selected tab of front window' -e 'end tell'; sleep 3
for p in 0 1; do T send-keys -t cs01.$p clear Enter; done; sleep 1
[ "${1:-}" = setup ] && exit 0
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 local.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 1.5
k() { T send-keys -t "cs01.$1" -l "$2"; sleep 0.25; T send-keys -t "cs01.$1" Enter; sleep 0.6; }
k 0 'git remote get-url origin | cut -d/ -f6-'
k 1 'tree -a .claude .codex -I security'
k 0 "tree -a -I '.git|node_modules'"
k 1 "jq -r '.mcpServers | keys[]' .claude.json"
k 0 "sed 's/=.*/=••••••••/' .env"
k 1 "jq '.env | map_values(\"••••••••\")' .claude/settings.json"
k 1 'cat .claude/projects/*/memory/cs01d-test-command.md'
sleep 3
