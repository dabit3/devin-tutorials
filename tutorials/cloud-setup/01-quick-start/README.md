# Cloud setup: quick start

A silent, dark, ~74 s video of moving a local coding-agent setup to Devin Cloud and starting a cloud session with it. Fixed full-screen shots, joined by hard cuts:

1. **Ghostty:** the local setup: the repository origin, the skill and the `CLAUDE.md` / `AGENTS.md` rules, the MCP config, and the `.env` secrets (values masked).
2. **Devin Desktop:** `/cloud-setup` in a Local session on the project. The cursor clicks **Send to Devin Cloud** on Bundled plugins, then selects both secrets and clicks Send on Secrets, then clicks Send on Blueprint, ending on every card **Sent**. Desktop has no single send for all cards (only **Select all** inside Bundled plugins).
3. **Devin Cloud:** the Cloud setup run (**Ready**, plugins and secrets **Created**), the plugin with its MCP, skill and rules, the secrets (names only, values hidden), and the repository's Blueprint setup steps (`environment.yaml`).
4. **A new cloud session:** back in Desktop, the cursor clicks **Test with Devin**. A new cloud session starts from the sent setup, runs each item once, and reports a table ending in **6 of 6 items work** (Blueprint tools, three plugins, two secrets).

No frame shows memory, snapshots, builds or build IDs: at 175% page zoom the run page's Blueprint rows stay below the fold, and the Blueprint page is scrolled past its build banner to the editor.

Docs: https://docs.devin.ai/work-with-devin/cloud-setup

## Footage
Real takes, all recorded at 3840x2160@60 from a 1920x1080@2x virtual display: Ghostty full screen (GitHub Dark High Contrast, font size 36, ligatures off, one tmux pane in the project) running plain `git`, `find`, `jq` and `sed` on the real files, with secret values replaced by `••••••••` in the command output; Devin Desktop full screen with `"window.zoomLevel": 2`; Chrome in kiosk mode (dark, 175% page zoom, signed in to app.devin.ai) on the same display. Every shot is one fixed full frame: no crop, zoom or pan. The only edits are hard cuts, sped-up waiting, and short holds on a shot's last frame. No overlays, captions or audio. The Desktop clicks move the real cursor, and the Desktop takes record it. The Desktop shot starts once the session opens, so the Home screen is never shown.

The demo project (`~/repos/cs01f-ledger`, origin `thequantexplorer/devin-demo-churn-analysis`, a repo the org can reach) is a small Node 20 app with `package.json`, `package-lock.json`, a `Makefile` and README setup steps, plus `CLAUDE.md`, `AGENTS.md`, `.claude/skills`, `.env`, and an MCP (`cs01j-docs`, the public `@upstash/context7-mcp`) in `~/.claude.json`. All secret values were fake, and every name was fresh (`cs01j-`, `CS01J_`) so nothing showed "already in Devin".

The Desktop Blueprint draft targets the Mac it ran on (`runs-on: macos`, Homebrew, `npm install` as maintenance). Before the web and test takes, the repo's Blueprint was edited in Devin Cloud's Blueprint editor to the Linux equivalent (`apt-get install postgresql-client`, no maintenance step, since the remote repo has no `package.json`), so the cloud environment builds and the test session's Blueprint row works.

If the Blueprint card shows **Not available** right after the scan, the drafting subagent's model call failed. Setting `~/.config/devin/config.json` to `{"version": 1, "agent": {"subagent_model": "swe-2-high"}}` made the draft arrive in about 30 s. `"read_config_from": {"cloud": false}` in the same file keeps personal Devin Cloud plugins (and their hook rows) out of the local session.

## Files
Run in this order: `local.sh`, `take.sh`, `web.sh`, `test.sh`.
- `capture/local.sh`, `capture/ghostty.conf`, `capture/tmux.conf`, `capture/bashrc`: the Ghostty take → `local.mkv`.
- `capture/move-window.m`: moves the new Ghostty window onto the capture display (Accessibility) before it goes full screen.
- `capture/virtual-display.m`: adds a 1920x1080 HiDPI (3840x2160) display for the capture.
- `capture/mouse.m`: moves and clicks the real cursor (CoreGraphics), so the clicks are recorded.
- `capture/drv.mjs`, `capture/act.mjs`: drive Devin Desktop over CDP (port 9335), click through `mouse`, and log action times.
- `capture/take.sh`: the Desktop take, with cursor → `take.mkv`. In the recorded footage the Blueprint send is a second take of the same session from its Blueprint step (`take_b.mkv`).
- `capture/web.mjs`, `capture/web.sh`: drive Chrome over CDP (port 29229) through the run, plugin, secrets and Blueprint pages → `web.mkv`. It waits until the run shows **Ready**.
- `capture/test.sh`: back in Desktop, clicks **Test with Devin** and records the new cloud session until it reports → `test.mkv`, then runs `capture/report.sh`: the report table's top (Blueprint and plugin rows), then its end (`N of N items work`) → `report.mkv`.
- `edit.py`: cuts the takes into the final H.264 MP4 (`python3 edit.py capture/local.mkv capture/take.mkv capture/take_b.mkv capture/web.mkv capture/test.mkv capture/report.mkv out.mp4`).

Check: `bash -n capture/*.sh && python3 -m py_compile edit.py`; in the demo project, `npm test`.
