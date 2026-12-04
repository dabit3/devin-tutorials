# Cloud setup: quick start

A silent, dark, ~17 s video of the whole quick start in one take: a Local Devin Desktop session on a project folder, `/cloud-setup`, **Send to Devin Cloud** on each card (Bundled plugins, Secrets, Memory, Blueprint), ending on every card **Sent** and the Cloud setup run card that shows **Sent**.

Docs: https://docs.devin.ai/work-with-devin/cloud-setup

## Footage
Real Devin Desktop UI, recorded at 3840x2160@60 from a 1920x1080@2x virtual display. The only edits are time (waiting cut or sped up) and one eased crop-zoom path. No overlays, text, audio or cursor.

The demo project (`cs01-ledger-lite`, origin `thequantexplorer/acme-reports`) is a small Node 20 app with `package.json`, `package-lock.json`, `.nvmrc`, a `Makefile` and README setup steps, plus `CLAUDE.md`, `AGENTS.md`, `.claude/skills`, `.claude/agents`, `.mcp.json` (a local Postgres MCP, so there is no Connections card), `.env`, and `~/.claude` and `~/.codex` files. All secret values were fake. The Blueprint card holds the draft `environment.yaml` that Devin wrote from those files.

If the Blueprint card shows **Not available** right after the scan, the drafting subagent's model call failed. Setting `~/.config/devin/config.json` to `{"version": 1, "agent": {"subagent_model": "swe-2-high"}}` made the draft arrive in about 30 s.

## Files
- `capture/virtual-display.m`: adds a 1920x1080 HiDPI (3840x2160) display for the capture.
- `capture/drv.mjs`, `capture/act.mjs`: drive Devin Desktop over CDP (port 9335) and log action times.
- `capture/take.sh`: the take (ffmpeg avfoundation, no cursor).
- `edit.py`: cuts `take.mkv` into the final H.264 MP4 (`python3 edit.py take.mkv out.mp4`).
