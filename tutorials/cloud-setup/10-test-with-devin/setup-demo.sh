#!/bin/bash
# Demo project for the take. All values are fake.
# origin ledger-api already has a blueprint in Devin Cloud, so /cloud-setup shows no Blueprint card.
set -e
P=~/repos/cs10b-ledger
[ -e "$P" ] && { echo "$P exists; remove it first to recreate the demo" >&2; exit 1; }
mkdir -p "$P/src" "$P/.claude/skills/cs10b-ledger-close"
cd "$P"
git init -q -b main 2>/dev/null || true
git remote add origin https://github.com/thequantexplorer/ledger-api.git 2>/dev/null || true
cat > CLAUDE.md <<'MD'
# ledger-api

- Run tests with `npm test` before every commit.
- Money is integer cents. Never use floats for amounts.
- Keep ledger entries append-only; corrections are new reversing entries.
MD
cat > .claude/skills/cs10b-ledger-close/SKILL.md <<'MD'
---
name: cs10b-ledger-close
description: Close the books for a month. Use when asked to run or check a month-end close.
---
Run `npm run ledger:close -- --month <YYYY-MM>` and check that debits equal credits.
MD
echo 'CS10B_LEDGER_API_KEY=cs10b_demo_4f9a1c7e2b8d' > .env
printf '.env\nCLAUDE.md\n.claude\nnode_modules\n' > .gitignore
echo '{"name":"ledger-api","version":"0.1.0","scripts":{"test":"node --test"}}' > package.json
echo 'export const toCents = (s) => Math.round(Number(s) * 100);' > src/money.js
