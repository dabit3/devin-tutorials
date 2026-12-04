# 02 · The scan

A 20.6 s silent clip (3840×2160, 60 fps, H.264) that makes the read-only point concrete:

1. **Devin Cloud, before:** the web app's plugins page, searched for `explorer-ledger`, shows no plugins.
2. **Devin Desktop:** a Local session runs `/cloud-setup`. The scan turns the local setup into cards, with one bundled plugin per local agent (Claude Code, Codex, GitHub Copilot, Gemini CLI). Then Send to Devin Cloud. The secrets are listed by name with their values redacted; one is selected and sent, and both cards show Sent.
3. **Devin Cloud, after:** the same plugins search now lists the `local-thequantexplorer-ledger-api-*` plugins, and the Myself secrets page lists `LEDGER_STRIPE_KEY`.
4. The video ends on "Read-only until you send."

All footage is real, with no mock-ups or composites. Each shot is one fixed full frame with no crop, zoom or pan. Desktop is zoomed in the app itself (`"window.zoomLevel": 4`). The web app is in Chrome fullscreen (no browser chrome) with a 960×540 CSS viewport at 4x, so its text is the same size as in Desktop. The edit uses only hard cuts and speed changes, plus the end mark.

## Files

- `cs02-record.sh`: records the 1920×1080@2x virtual display (AVFoundation screen 1) at 60 fps until Ctrl-C.
- `cs02-take.mjs`: drives the Desktop take over CDP (Desktop launched with `--remote-debugging-port=9335`). It types `/cloud-setup` (it inserts `/cloud-se` first so the command menu shows only `/cloud-setup`), waits for the cards, opens Bundled plugins, scrolls, sends them, selects `LEDGER_STRIPE_KEY` in Secrets, sends it, then closes the side panel. It logs the time of each beat. The pointer is not recorded and is parked on empty space so nothing shows a hover state.
- `cs02-web.mjs`: drives one web-app shot over CDP (Chrome on port 9336): `plugins` or `secrets`. It opens the page in fullscreen, types the search and logs the beats.
- `cs02-edit.py`: cuts the four takes into the final video (needs `numpy`, `pillow`, `ffmpeg`).

## Reproduce

1. Use Devin Desktop 3.16.16 or newer, signed in to the thequantexplorer org, with `"window.zoomLevel": 4` in its user settings. Open the Agents view in fullscreen on the virtual display. On Home, set the composer to Local, the demo project folder and Devin Local.
2. The demo project `cs02b-ledger` has `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md` and a `.env` with fake values (`LEDGER_STRIPE_KEY`, `LEDGER_PLAID_SECRET`). The skills, subagents and secrets live in user-level config: `~/.claude/{skills,agents,settings.json}` and `~/.codex`. It has no MCP that needs a sign-in, so no card shows "Not connected". The `origin` remote is `thequantexplorer/ledger-api`, which already has a blueprint, so no Blueprint card appears. Use names that Devin Cloud doesn't have yet, so nothing shows "already in Devin".
3. In a separate Chrome profile signed in to app.devin.ai as the same account, launched with `--remote-debugging-port=9336 --force-dark-mode --app=https://app.devin.ai`, record each shot with the recorder running (`./cs02-record.sh shot.mp4 &`, stop with `kill -INT %1`):
   ```sh
   node cs02-web.mjs plugins web-before.beats.json    # before sending
   node cs02-take.mjs desktop.beats.json              # Desktop frontmost
   node cs02-web.mjs plugins web-plugins.beats.json   # after sending
   node cs02-web.mjs secrets web-secrets.beats.json
   ```
4. Run `python3 cs02-edit.py web-before.mp4 desktop.mp4 web-plugins.mp4 web-secrets.mp4 cs02-the-scan.mp4`. Each row in `CUTS` is a source-time range from one take; recorded frames trail the logged beats by about 0.5 s. If a new take has different timing, shift the ranges. The render stops with an error if a take is shorter than its range.
