#!/bin/bash
# capture-local.sh OUT.mp4: the local setup shot. Ghostty full screen on the 4K virtual display shows the real
# files that Cloud setup sends from ~/repos/cs10b-ledger: the CLAUDE.md rule, the .claude skill and the .env
# secret, with its value masked. Needs tree (brew install tree) and the virtual display from capture.sh.
set -e
cd "$(dirname "$0")"
OUT=${1:-$HOME/cs10-work/segL.mp4}
DEMO=$HOME/repos/cs10b-ledger
B=$(mktemp -d)
swiftc -O mouse.swift -o "$B/cs10-mouse"
mkdir "$B/zd"
cat > "$B/zd/.zshrc" <<RC
PROMPT='%F{245}cs10b-ledger%f \$ '
cd "$DEMO"
printf '\\e[H\\e[2J'
RC
cat > "$B/ghostty.conf" <<CONF
font-size = 22
font-feature = -calt
font-feature = -liga
window-padding-x = 64
window-padding-y = 48
shell-integration = none
cursor-style-blink = false
resize-overlay = never
confirm-close-surface = false
mouse-hide-while-typing = true
auto-update = off
window-save-state = never
command = /usr/bin/env ZDOTDIR=$B/zd /bin/zsh -i
CONF
open -na /Applications/Ghostty.app --args --config-file="$B/ghostty.conf"
for _ in $(seq 30); do                      # wait for the first window
  [ "$(osascript -e 'tell application "System Events" to count windows of process "Ghostty"' 2>/dev/null)" -gt 0 ] 2>/dev/null && break
  sleep 0.5
done
sleep 1
gt() { osascript -e "tell application \"System Events\" to tell process \"Ghostty\" to $1"; }
gt 'set frontmost to true'
for _ in $(seq 10); do                      # move the window onto the virtual display (x >= 1600)
  gt 'set position of window 1 to {1700, 50}'; sleep 0.5
  [ "$(gt 'get item 1 of (get position of window 1)')" -ge 1600 ] && break
done
gt 'set value of attribute "AXFullScreen" of window 1 to true'
sleep 3
FS=$(gt 'get {frontmost, value of attribute "AXFullScreen" of window 1, item 1 of (get position of window 1)}')
[ "$FS" = "true, true, 1600" ] || { echo "Ghostty is not full screen on the virtual display ($FS)" >&2; exit 1; }
"$B/cs10-mouse" warp 1590 701                # pointer off the recorded display
type() {                                     # real keystrokes into Ghostty, then Return
  osascript -e 'on run argv
  tell application "System Events" to tell process "Ghostty"
    repeat with c in characters of (item 1 of argv)
      keystroke c
      delay 0.03
    end repeat
    key code 36
  end tell
end run' "$1"
}
./rec.sh "$OUT" 13 & REC=$!
sleep 1.5
type 'tree -a -C -I .git --noreport'
sleep 1.2
type 'head CLAUDE.md .claude/skills/*/SKILL.md'
sleep 1.2
type "sed 's/=.*/=********/' .env"
wait $REC
