#!/bin/bash
# Creates the demo project ~/repos/acme-legacy-billing with local agent files (fake values only).
set -e
P=~/repos/acme-legacy-billing
[ -e "$P" ] && { echo "$P already exists; move it away first" >&2; exit 1; }
mkdir -p "$P"; cd "$P"
git init -q -b main
git remote add origin https://github.com/thequantexplorer/acme-legacy-billing.git
mkdir -p src tests .claude/skills/cs09-invoice-audit .claude/agents
cat > package.json <<'J'
{ "name": "acme-legacy-billing", "version": "1.4.2", "scripts": { "test": "node --test tests", "start": "node src/server.js" } }
J
cat > src/server.js <<'J'
const http = require('node:http');
const { totalCents } = require('./invoice');
http.createServer((req, res) => res.end(JSON.stringify({ ok: true, sample: totalCents([{ cents: 1200, qty: 2 }]) }))).listen(process.env.PORT || 4100);
J
cat > src/invoice.js <<'J'
exports.totalCents = lines => lines.reduce((s, l) => s + l.cents * l.qty, 0);
J
cat > tests/invoice.test.js <<'J'
const test = require('node:test'); const assert = require('node:assert');
const { totalCents } = require('../src/invoice');
test('sums lines', () => assert.equal(totalCents([{ cents: 250, qty: 4 }]), 1000));
J
cat > CLAUDE.md <<'J'
# acme-legacy-billing
- Run `npm test` before every commit.
- Money is always integer cents; never use floats.
- Keep `src/invoice.js` free of I/O.
J
cat > AGENTS.md <<'J'
# Agent rules
- Small PRs, one change each.
- Every bug fix ships with a failing test first.
J
cat > .claude/skills/cs09-invoice-audit/SKILL.md <<'J'
---
name: cs09-invoice-audit
description: Check invoice math changes for rounding and currency bugs.
---
1. List every changed function in src/invoice.js.
2. Add a test with odd cents and large quantities.
3. Run `npm test` and report the result.
J
cat > .claude/agents/cs09-reviewer.md <<'J'
---
name: cs09-reviewer
description: Reviews billing diffs for money-handling mistakes.
---
Read the diff. Flag floats, missing tests and unrounded totals.
J
cat > .mcp.json <<'J'
{ "mcpServers": { "cs09-invoice-docs": { "command": "npx", "args": ["-y", "@acme/invoice-docs-mcp"] } } }
J
cat > .env <<'J'
CS09_STRIPE_TEST_KEY=sk_test_cs09_demo_4eC39HqLyjWDarjtT1zdp7dc
CS09_DOCS_TOKEN=cs09-demo-token-not-real
CS09_WEBHOOK_SECRET=whsec_cs09_demo_not_real
J
printf 'node_modules\n.env\n' > .gitignore
git add -A >/dev/null && git -c user.name=demo -c user.email=demo@example.com commit -qm "Initial billing service" 2>/dev/null || true
M=~/.claude/projects/$(printf '%s' "$P" | sed 's#[/.]#-#g')/memory
mkdir -p "$M"
L='- [cs09 release checklist](cs09-release-checklist.md) — steps before each release'
grep -qxF -- "$L" "$M/MEMORY.md" 2>/dev/null || printf '%s\n' "$L" >> "$M/MEMORY.md"
cat > "$M/cs09-release-checklist.md" <<'J'
---
name: cs09 release checklist
description: Steps before each acme-legacy-billing release
type: project
---
Bump the version in package.json and tag the release before npm run release.
J
echo "demo project ready: $P"
ls -A "$P"
