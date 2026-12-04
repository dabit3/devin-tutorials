# Cloud setup 09: after you send

15 s, 3840x2160, 60 fps, H.264, silent. Real Devin Desktop 3.16 footage (dark theme) of the step after
**Send to Devin Cloud**: the Cloud setup run card shows **Sent**, **Open** lists each item with its result
(**Created**, **Updated**), and the same run is listed under **Customize > Cloud Setup**.

The look: one fixed full-frame shot of the app, made readable by the app's own UI zoom. There is no
zoom, crop or pan in the edit. No captions, cursors or overlays are added; the pointer is the real macOS
pointer. Static stretches are only sped up; UI is never drawn, moved or composited.

| File | What it does |
| --- | --- |
| `setup-demo.sh` | Creates `~/repos/acme-legacy-billing` with `CLAUDE.md`, `AGENTS.md`, a skill, a subagent, `.mcp.json`, `.env` (fake values) and Claude memory; `origin` is `thequantexplorer/acme-legacy-billing`. |
| `vdisplay.m` | Adds a 1920x1080@2x virtual display so the app is captured at native 3840x2160. |
| `mouse.m` | Real, eased pointer moves, clicks and scrolls (CGEvent). |
| `go.mjs` | Finds a Devin Desktop element over CDP (`--remote-debugging-port=9335`) and moves/clicks the real pointer onto it. |
| `rec.sh` | ffmpeg avfoundation capture of the virtual display, 60 fps, with the pointer. |
| `capture.sh` | The one take: Open -> scroll the results -> Back to cloud setup -> click the run again. |
| `edit.py` | Trims and speeds up static stretches with ffmpeg, adds a short fade out, writes the final MP4. |

Run: `./setup-demo.sh`; so the Blueprint card gets a draft, set `~/.config/devin/config.json` to
`{"version":1,"agent":{"subagent_model":"swe-2-high"}}`. Then run `/cloud-setup` in a local session on the project, send every card,
hide the side panel, then `./capture.sh && python3 edit.py ~/cs09raw cs09-after-you-send.mp4`.
The raw take is not committed.
