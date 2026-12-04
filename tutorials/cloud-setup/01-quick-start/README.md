# Cloud setup: quick start

A silent, dark, ~20 s video of moving a local coding-agent setup to Devin Cloud in four fixed full-screen shots, joined by hard cuts:

1. **Ghostty:** the local setup: the repository origin, the skill and the `CLAUDE.md` / `AGENTS.md` rules, the MCP config, and the `.env` secrets (values masked).
2. **Devin Desktop:** `/cloud-setup` in a Local session on the project, then **Send to Devin Cloud** on Bundled plugins, Secrets and Blueprint, ending on every card **Sent** and the Cloud setup run card **Sent**. Desktop has no single send for all cards (only **Select all** inside Bundled plugins), so the three Sends are cut tightly together.
3. **Devin Cloud run page:** the environment **Ready**, the plugins and secrets **Created**.
4. **Proof in Devin Cloud:** the plugin with its MCP, skill and rules; the secrets (names only, values hidden); the repository's Blueprint setup steps (`environment.yaml`).

No frame shows memory, snapshots, builds or build IDs: at 175% page zoom the run page's Blueprint rows stay below the fold, and the Blueprint page is scrolled past its build banner to the editor.

Docs: https://docs.devin.ai/work-with-devin/cloud-setup

## Footage
Three real takes, all recorded at 3840x2160@60 from a 1920x1080@2x virtual display: Ghostty full screen (GitHub Dark High Contrast, font size 36, ligatures off, one tmux pane in the project) running plain `git`, `find`, `jq` and `sed` on the real files, with secret values replaced by `••••••••` in the command output; then Devin Desktop full screen with `"window.zoomLevel": 2`; then Chrome in kiosk mode (dark, 175% page zoom, signed in to app.devin.ai) on the same display. Every shot is one fixed full frame: no crop, zoom or pan. The only edits are hard cuts and sped-up typing. No overlays, text, audio or cursor. The Desktop shot starts once the session opens, so the Home screen is never shown.

The demo project (`cs01e-ledger`, origin `thequantexplorer/acme-ledger-service`, a repo the org can reach with no blueprint yet) is a small Node 20 app with `package.json`, `package-lock.json`, `.nvmrc`, a `Makefile` and README setup steps, plus `CLAUDE.md`, `AGENTS.md`, `.claude/skills`, `.env`, and an MCP in `~/.claude.json`. It has no memory files, so there is no Memory card. All secret values were fake, and every name was fresh (`cs01e-`, `CS01E_`) so nothing showed "already in Devin".

If the Blueprint card shows **Not available** right after the scan, the drafting subagent's model call failed. Setting `~/.config/devin/config.json` to `{"version": 1, "agent": {"subagent_model": "swe-2-high"}}` made the draft arrive in about 30 s. `"read_config_from": {"cloud": false}` in the same file keeps personal Devin Cloud plugins (and their hook rows) out of the local session.

## Files
- `capture/local.sh`, `capture/ghostty.conf`, `capture/tmux.conf`, `capture/bashrc`: the Ghostty take → `local.mkv`. Run it first.
- `capture/move-window.m`: moves the new Ghostty window onto the capture display (Accessibility) before it goes full screen.
- `capture/virtual-display.m`: adds a 1920x1080 HiDPI (3840x2160) display for the capture.
- `capture/drv.mjs`, `capture/act.mjs`: drive Devin Desktop over CDP (port 9335) and log action times.
- `capture/take.sh`: the Desktop take (ffmpeg avfoundation, no cursor) → `take.mkv`.
- `capture/web.mjs`, `capture/web.sh`: drive Chrome over CDP (port 29229) through the run, plugin, secrets and Blueprint pages → `web.mkv`. Run after `take.sh`; it waits until the environment is ready.
- `edit.py`: cuts the three takes into the final H.264 MP4 (`python3 edit.py capture/local.mkv capture/take.mkv capture/web.mkv out.mp4`).
