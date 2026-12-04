# 07 · Blueprint

A 12 s silent clip (3840×2160, 60 fps, H.264, no audio) of the Blueprint card in Devin Cloud setup:
`/cloud-setup blueprint` in a Local session in Devin Desktop → Blueprint *Drafting…* → *Review, then send* → read the drafted `environment.yaml` → **Send to Devin Cloud** → **Sent**.

All footage is one real take of Devin Desktop v3.16.16 (dark theme), full screen on a 1920×1080@2x display with `"window.zoomLevel": 2`, so the text is readable at full frame. The framing is fixed for the whole clip: no zoom, crop or pan. The edit only hard-cuts out the waiting.

## Setup
- macOS VM. Devin Desktop is signed in to the thequantexplorer org. It runs with `--remote-debugging-port=9335` and `"window.zoomLevel": 2`, full screen on the virtual display.
- `~/.config/devin/config.json` has `{"version":1,"agent":{"subagent_model":"swe-2-high"}}`. With the default helper model, the Blueprint card shows *Not available*.
- The demo project is a small Vite and Vitest app (`package.json`, `package-lock.json`, `npm test`, README setup steps, CLAUDE.md, AGENTS.md, `.claude/skills`, `.mcp.json`, and a `.env` with fake values). Its `origin` is a connected repository. Plain `/cloud-setup` shows the card only while the repository has no blueprint; this take uses `/cloud-setup blueprint`, which replaces the existing one (the panel says so).

## Files
| File | What it does |
| --- | --- |
| `vdisplay.m` | Adds a 1920×1080@2x (3840×2160 px) virtual display. The Desktop window goes on that display. |
| `mouse.swift` | Moves the pointer along an eased path (`swiftc -O mouse.swift -o mouse`). |
| `take.mjs` | Records the display with ffmpeg (avfoundation, 60 fps) and drives Desktop over CDP: types `/cloud-setup`, waits for the draft, opens the card and clicks Send. It also writes a JSON file of the event times. |
| `edit.py` | Hard-cuts the take into three real-time segments at one fixed full frame and adds a short end fade. Encodes with x264 (CRF 15, yuv420p, no audio). |

```sh
osascript -e 'tell application "System Events" to keystroke "n" using command down'   # fresh Local session
node take.mjs takes/take5.mp4 '/cloud-setup blueprint'   # plain '/cloud-setup' on a repo with no blueprint
python3 edit.py takes/take5.mp4 out/07-blueprint.mp4
```
Raw footage is not committed.
