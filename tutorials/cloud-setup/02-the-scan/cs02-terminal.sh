#!/bin/bash
# cs02-terminal.sh <beats.json> : types the local-setup commands into the frontmost Ghostty window and logs each beat
set -e
out=${1:-terminal.beats.json}
beats=()
mark() { beats+=("\"$1\": $(python3 -c 'import time; print(time.time())')"); }
run() {
  osascript -e "tell application \"System Events\" to keystroke \"$1\""
  sleep 0.3
  osascript -e 'tell application "System Events" to key code 36'
  mark "$2"
  sleep 1.5
}
sleep 1
mark start
run 'ls *.md ~/.claude/{skills,agents}' rules          # agent rules, Claude skills and subagents
run 'grep -A2 mcp_servers ~/.codex/config.toml' mcp     # the Codex MCP, without its env values
run "sed 's/=.*/=********/' .env" secrets              # the secrets, values masked
sleep 1
mark end
(IFS=,; echo "{${beats[*]}}") > "$out"
