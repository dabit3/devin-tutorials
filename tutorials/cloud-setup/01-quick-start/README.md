# Cloud setup: quick start

A silent, dark, ~15 s video of the whole quick start in one take: a Local Devin Desktop session on a project folder, `/cloud-setup`, **Send to Devin Cloud** on each card (Bundled plugins, Secrets, Memory, Blueprint), ending on every card **Sent** and the Cloud setup run card that shows **Sent**.

Docs: https://docs.devin.ai/work-with-devin/cloud-setup

## Footage
Real Devin Desktop UI, recorded at 3840x2160@60 from a 1920x1080@2x virtual display with Desktop full screen and `"window.zoomLevel": 2`, so the text is readable at full frame. One fixed framing for the whole video: no crop, zoom or pan. The only edits are hard cuts and sped-up waiting. No overlays, text, audio or cursor. The video starts once the session opens, so the Home screen is never shown.

The demo project (`cs01-ledger-lite`, origin `thequantexplorer/acme-partner-api`) is a small Node 20 app with `package.json`, `package-lock.json`, `.nvmrc`, a `Makefile` and README setup steps, plus `CLAUDE.md`, `AGENTS.md`, `.claude/skills`, `.claude/agents`, `.mcp.json` (a local Postgres MCP, so there is no Connections card), `.env`, and `~/.claude` and `~/.codex` files. All secret values were fake. The Blueprint card holds the draft `environment.yaml` that Devin wrote from those files.

If the Blueprint card shows **Not available** right after the scan, the drafting subagent's model call failed. Setting `~/.config/devin/config.json` to `{"version": 1, "agent": {"subagent_model": "swe-2-high"}}` made the draft arrive in about 30 s. `"read_config_from": {"cloud": false}` in the same file keeps personal Devin Cloud plugins (and their hook rows) out of the local session.

## Files
- `capture/virtual-display.m`: adds a 1920x1080 HiDPI (3840x2160) display for the capture.
- `capture/drv.mjs`, `capture/act.mjs`: drive Devin Desktop over CDP (port 9335) and log action times.
- `capture/take.sh`: the take (ffmpeg avfoundation, no cursor).
- `edit.py`: cuts `take.mkv` into the final H.264 MP4 (`python3 edit.py take.mkv out.mp4`).
