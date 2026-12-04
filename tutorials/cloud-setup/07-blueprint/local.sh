#!/bin/bash
# local.sh <project> <cue file>: the opening Ghostty shot, the real files the Blueprint is drafted from. Waits for the cue file, then runs each command.
cd "${1:-.}" || exit 1
GO=${2:?cue file}
printf '\e[?25l\e[2J\e[H'
while [ ! -f "$GO" ]; do sleep 0.05; done
run() { printf '\e[1;32m$\e[0m \e[1m%s\e[0m\n' "$1"; sleep 0.35; eval "$1"; echo; sleep 0.5; }
run "jq .scripts package.json"
run "grep -E 'node-version|run:' .github/workflows/ci.yml"
run "grep -n npm README.md"
sleep 600
