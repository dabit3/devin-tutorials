# Cloud setup: quick start

A silent, dark, ~37 s video of moving a whole local setup to Devin Cloud. It opens in Ghostty on the local setup itself: the repository and its origin, the skills, subagent, `CLAUDE.md` and `AGENTS.md` rules, the MCP config, the `.env` and `settings.json` secrets (values masked) and the memory note. Then, in Devin Desktop: a Local session on a project folder, `/cloud-setup`, **Send to Devin Cloud** on each card (Bundled plugins, Secrets, Memory, Blueprint), ending on every card **Sent** and the Cloud setup run card showing **Sent**. Then hard cuts to the Devin web app show each item landed in Devin Cloud:

- the Cloud setup run, every item **Created** and the environment building
- the bundled plugin with its MCP, skills and rules
- the secrets (names only, values hidden)
- the imported memory note
- the repository Blueprint, building its snapshot

Docs: https://docs.devin.ai/work-with-devin/cloud-setup

## Footage
Three real takes, all recorded at 3840x2160@60 from a 1920x1080@2x virtual display: Ghostty full screen (GitHub Dark High Contrast, font size 20, ligatures off, two tmux panes: the project and the home folder) running plain `git`, `tree`, `jq`, `sed` and `cat` on the real files, with secret values replaced by `••••••••` in the command output; then Devin Desktop full screen with `"window.zoomLevel": 2`, then Chrome in kiosk mode (dark, 150% page zoom, signed in to app.devin.ai) on the same display. Every shot is one fixed full frame: no crop, zoom or pan. The only edits are hard cuts and sped-up waiting. No overlays, text, audio or cursor. The video starts once the session opens, so the Home screen is never shown.

The demo project (`cs01-ledger-lite`, origin `thequantexplorer/devin-demo-csv-analysis`, a repo connected to the org with no blueprint yet) is a small Node 20 app with `package.json`, `package-lock.json`, `.nvmrc`, a `Makefile` and README setup steps, plus `CLAUDE.md`, `AGENTS.md`, `.claude/skills`, `.claude/agents`, `.mcp.json` (a local Postgres MCP, so there is no Connections card), `.env`, and `~/.claude`, `~/.claude.json` and `~/.codex` files. All secret values were fake, and every name was fresh (`cs01d-`, `CS01D_`) so nothing showed "already in Devin".

If the Blueprint card shows **Not available** right after the scan, the drafting subagent's model call failed. Setting `~/.config/devin/config.json` to `{"version": 1, "agent": {"subagent_model": "swe-2-high"}}` made the draft arrive in about 30 s. `"read_config_from": {"cloud": false}` in the same file keeps personal Devin Cloud plugins (and their hook rows) out of the local session.

## Files
- `capture/local.sh`, `capture/ghostty.conf`, `capture/tmux.conf`, `capture/bashrc`: the Ghostty take → `local.mkv`. Run it first.
- `capture/move-window.m`: moves the new Ghostty window onto the capture display (Accessibility) before it goes full screen.
- `capture/virtual-display.m`: adds a 1920x1080 HiDPI (3840x2160) display for the capture.
- `capture/drv.mjs`, `capture/act.mjs`: drive Devin Desktop over CDP (port 9335) and log action times.
- `capture/take.sh`: the Desktop take (ffmpeg avfoundation, no cursor) → `take.mkv`.
- `capture/web.mjs`, `capture/web.sh`: drive Chrome over CDP (port 29229) through the run, plugin, secrets, memory and Blueprint pages → `web.mkv`. Run right after `take.sh`.
- `edit.py`: cuts the three takes into the final H.264 MP4 (`python3 edit.py capture/local.mkv capture/take.mkv capture/web.mkv out.mp4`).
