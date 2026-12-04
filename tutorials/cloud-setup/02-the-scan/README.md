# 02 · The scan

A 28.8 s silent clip (3840×2160, 60 fps, H.264) that moves a local agent setup to Devin Cloud and makes the read-only point concrete:

1. **Local setup:** Ghostty lists the real files that get sent: the agent rule files, the Claude skill and subagent, the Codex MCP config, and the `.env`, with its values masked by `sed`.
2. **Devin Cloud, before:** the plugins search for `cs02c-ledger` shows no plugins, and the Myself secrets search for `CS02C_STRIPE` shows no secrets.
3. **Devin Desktop:** a Local session runs `/cloud-setup`. The scan turns the local setup into cards, with one bundled plugin per local agent (Claude Code, Codex, GitHub Copilot, Gemini CLI, plus a shared one). Copilot is cleared, because Devin Cloud does not list it after a send, so the 4 sent plugins match the 4 listed. The secrets are listed by name with their values redacted; `CS02C_STRIPE_KEY` is selected and sent, and both cards show Sent.
4. **Devin Cloud, after:** the same searches now list the 4 `local-cs02c-ledger-*` plugins and `CS02C_STRIPE_KEY`.
5. The video ends on "Read-only until you send."

All footage is real, with no mock-ups or composites. Each shot is one fixed full frame with no crop, zoom or pan. Ghostty is fullscreen with `theme = GitHub Dark High Contrast` at `--font-size=30`. Desktop is zoomed in the app itself (`"window.zoomLevel": 4`). The web app is in Chrome fullscreen (no browser chrome) with a 960×540 CSS viewport at 4x, so its text is the same size as in Desktop. The edit uses only hard cuts and speed changes, plus the end mark.

## Files

- `cs02-record.sh`: records the 1920×1080@2x virtual display (AVFoundation screen 1) at 60 fps until Ctrl-C.
- `cs02-take.mjs`: drives the Desktop take over CDP (Desktop launched with `--remote-debugging-port=9335`). It types `/cloud-setup` (it inserts `/cloud-se` first so the command menu shows only `/cloud-setup`), waits for the cards, opens Bundled plugins, scrolls, sends them, clears the Copilot plugin, sends the rest, selects `$SECRET` (default `CS02C_STRIPE_KEY`) in Secrets, sends it, then closes the side panel. It logs the time of each beat. The pointer is not recorded and is parked on empty space so nothing shows a hover state.
- `cs02-terminal.sh`: types the three local-setup commands (`ls`, `grep`, `sed` to mask the `.env` values) into the frontmost Ghostty window and logs the beats.
- `cs02-web.mjs`: drives one web-app shot over CDP (Chrome on port 9336): `plugins` or `secrets`. It opens the page in fullscreen, types the search (`$PROJECT`, default `cs02c-ledger`, or `$SECRET`, default `CS02C_STRIPE`) and logs the beats. Set `PROJECT` and `SECRET` to the demo folder and secret for a retake with new names.
- `cs02-edit.py`: cuts the six takes into the final video (needs `numpy`, `pillow`, `ffmpeg`).

## Reproduce

1. Use Devin Desktop 3.16.16 or newer, signed in to the thequantexplorer org, with `"window.zoomLevel": 4` in its user settings. Open the Agents view in fullscreen on the virtual display. On Home, set the composer to Local, the demo project folder and Devin Local.
2. The demo project `cs02c-ledger` has `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md` and a `.env` with fake values (`CS02C_STRIPE_KEY`, `CS02C_PLAID_SECRET`). The skills, subagents and secrets live in user-level config: `~/.claude/{skills,agents,settings.json}` and `~/.codex`. It has no MCP that needs a sign-in, so no card shows "Not connected". It has no `origin` remote, so no Repository or Blueprint card appears and the plugins are named after the folder. Use a folder and secret names that Devin Cloud doesn't have yet, so the "before" searches come up empty. If a local plugin adds a "Ran hook" line at the start of the session, turn that hook off for the take.
3. In a separate Chrome profile signed in to app.devin.ai as the same account, launched with `--remote-debugging-port=9336 --force-dark-mode --app=https://app.devin.ai`, record each shot with the recorder running. Launch Ghostty for the first shot with `open -na Ghostty.app --args --font-size=30 --font-feature=-calt --font-feature=-liga --window-padding-x=56 --window-padding-y=48`, fullscreen it on the virtual display, and `cd` into the demo folder (`./cs02-record.sh shot.mp4 &`, stop with `kill -INT %1`):
   ```sh
   ./cs02-terminal.sh terminal.beats.json                     # Ghostty frontmost, in the demo folder
   node cs02-web.mjs plugins web-plugins-before.beats.json   # before sending
   node cs02-web.mjs secrets web-secrets-before.beats.json
   node cs02-take.mjs desktop.beats.json                      # Desktop frontmost
   node cs02-web.mjs plugins web-plugins-after.beats.json     # after sending
   node cs02-web.mjs secrets web-secrets-after.beats.json
   ```
4. Run `python3 cs02-edit.py terminal.mp4 web-plugins-before.mp4 web-secrets-before.mp4 desktop.mp4 web-plugins-after.mp4 web-secrets-after.mp4 cs02-the-scan.mp4`. Each row in `CUTS` is a source-time range from one take; recorded frames trail the logged beats by about 0.5 s. If a new take has different timing, shift the ranges. The render stops with an error if a take is shorter than its range.
