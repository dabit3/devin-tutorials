# 02 · The scan

An 11.75 s silent clip (3840×2160, 60 fps, H.264). In Devin Desktop, a Local session runs `/cloud-setup`. The video shows the local setup being scanned and turned into cards: one bundled plugin per local agent (Claude Code, Codex, GitHub Copilot, Gemini CLI), with "Send to Devin Cloud" still unclicked. It then shows secrets listed by name with their values redacted. The video ends on "Reads only. Nothing leaves until you click Send to Devin Cloud."

All footage comes from one real take with no mock-ups or splices. The edit only adds eased crops and zooms, a 0.5x ramp while the scan line is on screen, and the end mark.

## Files

- `cs02-record.sh`: records the 1920×1080@2x virtual display (AVFoundation screen 1) at 60 fps until Ctrl-C.
- `cs02-take.mjs`: drives the take over CDP (Desktop launched with `--remote-debugging-port=9335`). It types `/cloud-setup`, sends it, waits for the cards, opens Secrets and logs the time of each beat.
- `cs02-edit.py`: turns the raw take into the final cut (needs `opencv-python-headless`, `numpy`, `pillow`, `ffmpeg`).

## Reproduce

1. Use Devin Desktop 3.16.16 or newer, signed in to the thequantexplorer org. Open the Agents view in fullscreen on the virtual display. On Home, set the composer to Local, the demo project folder and Devin Local.
2. The demo project has fake agent files: `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.claude/{skills,agents,commands}`, `.mcp.json` and a `.env` with fake values. The home folder has `~/.codex` and `~/.claude/settings.json`. The `origin` remote is `thequantexplorer/product-demo-apps`.
3. Record and drive the take:
   ```sh
   ./cs02-record.sh take.mp4 &   # stop with: kill -INT %1
   node cs02-take.mjs beats.json
   ```
4. Run `python3 cs02-edit.py take.mp4 cs02-the-scan.mp4`. The source times in `TIME` match the take's beats (typing starts at about 6.8 s); the render stops with an error if the take is shorter than `TIME`, so shift them if a new take has different timing.
