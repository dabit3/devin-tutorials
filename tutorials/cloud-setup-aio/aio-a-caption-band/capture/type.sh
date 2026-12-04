#!/bin/bash
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8
# type.sh "text" [delay] — types into the frontmost app one key at a time; runs of • are pasted
s="$1"; d="${2:-0.045}"; i=0
while ((i<${#s})); do c="${s:i:1}"
  if [ "$c" = "•" ]; then j=$i; while [ "${s:j:1}" = "•" ]; do ((j++)); done
    printf '%s' "${s:i:j-i}" | LANG=en_US.UTF-8 pbcopy; osascript -e 'tell application "System Events" to keystroke "v" using {command down}'; i=$j; sleep "$d"; continue
  elif [ "$c" = '"' ]; then osascript -e 'tell application "System Events" to keystroke quote'
  else osascript -e "tell application \"System Events\" to keystroke \"$c\""; fi
  sleep "$d"; ((i++)); done
