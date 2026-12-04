# Cloud setup 09: after you send

18 s, 3840x2160, 60 fps, H.264, silent. Real Devin Desktop 3.16 footage (dark theme) of the step after
**Send to Devin Cloud**: the Cloud setup run card shows **Sent**, **Open** lists each item with its result
(**Created**), and the same run is listed under **Customize > Cloud Setup**.

The look: the real window floats on a near-black canvas and a single eased camera crops into it.
No captions, cursors or overlays are added; the pointer is the real macOS pointer. Static stretches are
only sped up or cut; UI is never drawn, moved or composited.

| File | What it does |
| --- | --- |
| `setup-demo.sh` | Creates `~/repos/acme-legacy-billing` with `CLAUDE.md`, `AGENTS.md`, a skill, a subagent, `.mcp.json`, `.env` (fake values) and Claude memory; `origin` is `thequantexplorer/acme-legacy-billing`. |
| `vdisplay.m` | Adds a 1920x1080@2x virtual display so the app is captured at native 3840x2160. |
| `mouse.m` | Real, eased pointer moves, clicks and scrolls (CGEvent). |
| `go.mjs` | Finds a Devin Desktop element over CDP (`--remote-debugging-port=9335`) and moves/clicks the real pointer onto it. |
| `rec.sh` | ffmpeg avfoundation capture of the virtual display, 60 fps, with the pointer. |
| `capture.sh` | The two takes: send Memory -> Open -> Back to cloud setup; then click the run and scroll. |
| `edit.py` | Speed ramps, camera keyframes, canvas and fade; writes the final MP4 (`pip install opencv-python-headless numpy`). |

Run: `./setup-demo.sh`, run `/cloud-setup` in a local session on the project, send Bundled plugins and Secrets,
open the Memory card, then `./capture.sh && python3 edit.py ~/cs09raw cs09-after-you-send.mp4`.
Raw takes are not committed.
