# 07 · Blueprint

A 15 s silent clip (3840×2160, 60 fps, H.264, no audio) of the Blueprint card in Devin Cloud setup:
`/cloud-setup` in a Local session in Devin Desktop → Blueprint *Drafting…* → *Review, then send* → read the drafted `environment.yaml` → **Send to Devin Cloud** → **Sent**.

All footage is one real, unedited take of Devin Desktop v3.16.16 (dark theme). The edit only trims waiting and adds an eased virtual camera.

## Setup
- macOS VM. Devin Desktop is signed in to the thequantexplorer org. It runs with `--remote-debugging-port=9335` and `"window.zoomLevel": 2`.
- `~/.config/devin/config.json` has `{"version":1,"agent":{"subagent_model":"swe-2-high"}}`. With the default helper model, the Blueprint card shows *Not available*.
- The demo project is a small Vite and Vitest app (`package.json`, `package-lock.json`, `npm test`, README setup steps, CLAUDE.md, AGENTS.md, `.claude/skills`, `.mcp.json`, and a `.env` with fake values). Its `origin` is a connected repository that has no blueprint yet. The card shows only once per repository. To take it again, use `/cloud-setup blueprint`.

## Files
| File | What it does |
| --- | --- |
| `vdisplay.m` | Adds a 1920×1080@2x (3840×2160 px) virtual display. The Desktop window goes on that display. |
| `mouse.swift` | Moves the pointer along an eased path (`swiftc -O mouse.swift -o mouse`). |
| `take.mjs` | Records the display with ffmpeg (avfoundation, 60 fps) and drives Desktop over CDP: types `/cloud-setup`, waits for the draft, opens the card and clicks Send. It also writes a JSON file of the event times. |
| `edit.py` | Cuts the take into four real-time segments and applies the eased camera keys and the end fade. Encodes with x264 (CRF 15, yuv420p, no audio). |

```sh
osascript -e 'tell application "System Events" to keystroke "n" using command down'   # fresh Local session
node take.mjs takes/take4.mp4            # retake on a repo that has a blueprint: add '/cloud-setup blueprint'
python3 edit.py takes/take4.mp4 out/07-blueprint.mp4
```
Raw footage is not committed.
