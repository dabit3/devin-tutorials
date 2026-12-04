# Cloud setup: quick start

A silent, dark, ~17 s video of the whole quick start in one take: a Local Devin Desktop session on a project folder, `/cloud-setup`, **Send to Devin Cloud** on each card (Bundled plugins, Secrets, Memory, then **Install** on Connections), ending on the Cloud setup run card that shows **Sent**.

Docs: https://docs.devin.ai/work-with-devin/cloud-setup

## Footage
Real Devin Desktop UI, recorded at 3840x2160@60 from a 1920x1080@2x virtual display. The only edits are time (waiting cut or sped up) and one eased crop-zoom path. No overlays, text, audio or cursor.

The demo project (`cs01-ledger-lite`) had `CLAUDE.md`, `AGENTS.md`, `.claude/skills`, `.claude/agents`, `.mcp.json` (Linear), `.env`, plus `~/.claude` and `~/.codex` files. All secret values were fake. In this take Devin did not draft a blueprint, so the Blueprint card shows **Not available**, as the real UI did.

## Files
- `capture/virtual-display.m`: adds a 1920x1080 HiDPI (3840x2160) display for the capture.
- `capture/drv.mjs`, `capture/act.mjs`: drive Devin Desktop over CDP (port 9335) and log action times.
- `capture/take.sh`: the take (ffmpeg avfoundation, no cursor).
- `edit.py`: cuts `take.mkv` into the final H.264 MP4 (`python3 edit.py take.mkv out.mp4`).
