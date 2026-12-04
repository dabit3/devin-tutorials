#!/bin/bash
# local.sh <project> <cue file>: the opening Ghostty shot. Shows the real local setup: repo origin, rules, a skill, an MCP and the .env names (values masked).
cd "${1:-.}" || exit 1
GO=${2:?cue file}
printf '\e[?25l\e[2J\e[H'
while [ ! -f "$GO" ]; do sleep 0.05; done
run() { printf '\e[1;32m$\e[0m \e[1m%s\e[0m\n' "$1"; sleep 0.3; eval "$1"; echo; sleep 0.45; }
run "grep url .git/config"
run "cat CLAUDE.md"
run "head -4 .claude/skills/*/SKILL.md"
run "jq -c .mcpServers .mcp.json"
run "sed 's/=.*/=••••••••/' .env"
sleep 600
