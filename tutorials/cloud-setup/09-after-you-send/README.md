# Cloud setup 09: after you send

29 s, 3840x2160, 60 fps, H.264, silent. Real footage (dark theme) of a local agent setup moving to
Devin Cloud. It opens in Ghostty on the local files that get sent: the `cs09-reviewer` subagent, the
`cs09-invoice-docs` MCP in `.mcp.json`, `CS09_WEBHOOK_SECRET` in `.env` (value masked), the Claude memory
note and the `origin` repo. Then, after **Send to Devin Cloud** in Devin Desktop 3.16, the Cloud setup run card shows **Sent** and **Open** lists
each item as **Created**. Then the Devin web app shows where each item now lives:

| Item | Where in Devin Cloud |
| --- | --- |
| Plugin `cs09-payments-kit` (MCP `cs09-invoice-docs`, skill `cs09-reviewer`) | Customize > Plugins |
| Secret `CS09_WEBHOOK_SECRET` (fake value) | Settings > Secrets (Myself) |
| Memory `cs09-release-checklist.md` | Customize > Memory |
| Blueprint sent with `/cloud-setup blueprint` | Settings > Environment > Blueprints: Building snapshot, then Last built |

The look: hard cuts between fixed full-frame shots. Ghostty (GitHub Dark High Contrast, 28 pt, ligatures off)
runs full screen with `ghostty.conf`. Desktop is made readable by its own UI zoom; the
web app runs in Chrome kiosk mode (no browser chrome) with 175% page zoom. There is no zoom, crop or pan
in the edit. No captions, cursors or overlays are added; the pointer is the real macOS
pointer. Static stretches are only sped up; UI is never drawn, moved or composited.

| File | What it does |
| --- | --- |
| `setup-demo.sh` | Creates `~/repos/acme-legacy-billing` with `CLAUDE.md`, `AGENTS.md`, a skill, a subagent, `.mcp.json`, `.env` (fake values) and Claude memory; `origin` is `thequantexplorer/acme-legacy-billing`. |
| `vdisplay.m` | Adds a 1920x1080@2x virtual display so the app is captured at native 3840x2160. |
| `mouse.m` | Real, eased pointer moves, clicks and scrolls (CGEvent). |
| `go.mjs` | Finds a Devin Desktop element over CDP (`--remote-debugging-port=9335`) and moves/clicks the real pointer onto it. |
| `rec.sh` | ffmpeg avfoundation capture of the virtual display, 60 fps, with the pointer. |
| `ghostty.conf`, `local-setup.txt` | Ghostty config for the opening shot, and the commands typed in it. |
| `web.mjs` | Opens each web app page (plugin, secret, memory, blueprint) in the kiosk Chrome over CDP (port 29230). |
| `capture.sh` | The takes: blueprint build until it finishes, the three web pages, the Ghostty commands, then Desktop: Open -> scroll the results. |
| `edit.py` | Trims, speeds up and hard-cuts the takes with ffmpeg, adds a short fade out, writes the final MP4. |

Run: `./setup-demo.sh`; so the Blueprint card gets a draft, set `~/.config/devin/config.json` to
`{"version":1,"agent":{"subagent_model":"swe-2-high"}}`. Use fresh names so nothing is already in Devin: add a new MCP, secret and memory note, run `/cloud-setup`
in a local session, rename the bundled plugin, send the new items, and hide the side panel. Then
`./capture.sh && python3 edit.py ~/cs09raw/t6 cs09-after-you-send.mp4` (it prompts you to send the blueprint).
The raw take is not committed.
