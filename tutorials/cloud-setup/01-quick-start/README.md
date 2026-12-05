# Cloud setup: quick start

A silent, dark, ~45 s video of handing a local coding-agent setup to Devin Cloud, then starting a cloud session with it. Fixed full-screen shots, hard cuts, and one plain caption per step:

| Caption | Shows |
|---|---|
| Run /cloud-setup in Devin Desktop | `/cloud-setup` is typed and sent on Home (Local, project folder); the session finds the local setup and lists it as cards |
| Send your skills, rules and MCPs | the cursor clicks **Send to Devin Cloud** on Bundled plugins |
| Send your secrets | the cursor selects both `.env` secrets and clicks Send |
| Send your environment setup | Blueprint goes from **Sending** to **Sent**; every card is **Sent**. The cut skips the Blueprint file (`environment.yaml`) so no configuration is on screen |
| It's all in Devin Cloud now | the Cloud setup run in the web app: **Ready**, plugins and secrets **Created** |
| Start a cloud session with the same setup | the cursor clicks **Test with Devin**; a new cloud session starts from the sent setup |
| Everything works in the cloud | its report ends in **6 of 6 items work** (Blueprint tools, three plugins, two secrets) |

Desktop has no single send for all cards (only **Select all** inside Bundled plugins). No frame shows memory, snapshots, builds or build IDs.

Docs: https://docs.devin.ai/work-with-devin/cloud-setup

## Footage
Real takes, all recorded at 3840x2160@60 from a 1920x1080@2x virtual display: Devin Desktop full screen with `"window.zoomLevel": 2`; Chrome in kiosk mode (dark, 175% page zoom, signed in to app.devin.ai) on the same display. Every shot is one fixed full frame: no crop, zoom or pan. The only edits are hard cuts, sped-up waiting, short holds on a shot's last frame, and the captions (`edit.py`, Pillow, SF Pro). No audio. The Desktop clicks move the real cursor, and the Desktop takes record it. The video opens on Home, where the account's own bot shows under **Your Bots**; the first caption sits at the top while Home is on screen, then moves to the bottom when the session opens.

The demo project (`~/repos/cs01f-ledger`, origin `thequantexplorer/devin-demo-churn-analysis`, a repo the org can reach) is a small Node 20 app with `package.json`, `package-lock.json`, a `Makefile` and README setup steps, plus `CLAUDE.md`, `AGENTS.md`, `.claude/skills`, `.env`, and an MCP (`cs01j-docs`, the public `@upstash/context7-mcp`) in `~/.claude.json`. All secret values were fake, and every name was fresh (`cs01j-`, `CS01J_`) so nothing showed "already in Devin".

The Desktop Blueprint draft targets the Mac it ran on (`runs-on: macos`, Homebrew, `npm install` as maintenance). Before the web and test takes, the repo's Blueprint was edited in Devin Cloud's Blueprint editor to the Linux equivalent (`apt-get install postgresql-client`, no maintenance step, since the remote repo has no `package.json`), so the cloud environment builds and the test session's Blueprint row works.

If the Blueprint card shows **Not available** right after the scan, the drafting subagent's model call failed. Setting `~/.config/devin/config.json` to `{"version": 1, "agent": {"subagent_model": "swe-2-high"}}` made the draft arrive in about 30 s. `"read_config_from": {"cloud": false}` in the same file keeps personal Devin Cloud plugins (and their hook rows) out of the local session.

## Files
Run in this order: `take.sh`, `web.sh`, `test.sh`.
- `capture/virtual-display.m`: adds a 1920x1080 HiDPI (3840x2160) display for the capture.
- `capture/mouse.m`: moves and clicks the real cursor (CoreGraphics), so the clicks are recorded.
- `capture/drv.mjs`, `capture/act.mjs`: drive Devin Desktop over CDP (port 9335), click through `mouse`, and log action times.
- `capture/take.sh`: the Desktop take, with cursor → `take.mkv`. The Blueprint step goes to a second file, `take_b.mkv`.
- `capture/web.mjs`, `capture/web.sh`: drive Chrome over CDP (port 29229) through the run, plugin, secrets and Blueprint pages → `web.mkv` (the video uses the run page). It waits until the run shows **Ready**.
- `capture/test.sh`: back in Desktop, clicks **Test with Devin** and records the new cloud session until it reports → `test.mkv`, then runs `capture/report.sh`: the report table's top (Blueprint and plugin rows), then its end (`N of N items work`) → `report.mkv`.
- `edit.py`: cuts the takes and adds the captions (`pip3 install pillow`) → H.264 MP4 (`python3 edit.py capture/take.mkv capture/take_b.mkv capture/web.mkv capture/test.mkv capture/report.mkv out.mp4`).

Check: `bash -n capture/*.sh && python3 -m py_compile edit.py`; in the demo project, `npm test`.
