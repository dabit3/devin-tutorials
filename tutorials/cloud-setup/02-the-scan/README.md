# 02 · The scan

A 10.4 s silent clip (3840×2160, 60 fps, H.264). In Devin Desktop, a Local session runs `/cloud-setup`. The video shows the local setup being scanned and turned into cards, then one bundled plugin per local agent (Claude Code, Codex, GitHub Copilot, Gemini CLI), with "Send to Devin Cloud" still unclicked. It then shows secrets listed by name with their values redacted. The video ends on "Read-only until you send."

All footage comes from one real take with no mock-ups or splices. The frame never moves: the whole Desktop window fills the 16:9 frame, with no crop, zoom or pan. Text is readable because the app itself is zoomed (`"window.zoomLevel": 4`). The edit only changes speed (0.32x while the scan line is on screen, fast skips through the clicks, 1x otherwise) and adds the end mark. The video starts on the session view after the command is sent, so the Home screen and its rows are never in frame.

## Files

- `cs02-record.sh`: records the 1920×1080@2x virtual display (AVFoundation screen 1) at 60 fps until Ctrl-C.
- `cs02-take.mjs`: drives the take over CDP (Desktop launched with `--remote-debugging-port=9335`). It types `/cloud-setup` (it inserts `/cloud-se` first so the command menu shows only `/cloud-setup`), sends it, waits for the cards, opens Bundled plugins, scrolls the list, opens Secrets and logs the time of each beat. The pointer is not recorded and is parked on empty space so nothing shows a hover state.
- `cs02-edit.py`: turns the raw take into the final cut (needs `numpy`, `pillow`, `ffmpeg`).

## Reproduce

1. Use Devin Desktop 3.16.16 or newer, signed in to the thequantexplorer org, with `"window.zoomLevel": 4` in its user settings. Open the Agents view in fullscreen on the virtual display. On Home, set the composer to Local, the demo project folder and Devin Local.
2. The demo project `cs02b-ledger` has `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md` and a `.env` with fake values. The skills, subagents and secrets live in user-level config: `~/.claude/{skills,agents,settings.json}` and `~/.codex`. It has no MCP that needs a sign-in, so no card shows "Not connected". The `origin` remote is `thequantexplorer/ledger-api`, which already has a blueprint, so no Blueprint card appears.
3. Record and drive the take:
   ```sh
   ./cs02-record.sh take.mp4 &   # stop with: kill -INT %1
   node cs02-take.mjs beats.json
   ```
4. Run `python3 cs02-edit.py take.mp4 cs02-the-scan.mp4`. The source times in `TIME` match the take's beats (the scan line appears at about 10.1 s); the render stops with an error if the take is shorter than `TIME`, so shift them if a new take has different timing.
