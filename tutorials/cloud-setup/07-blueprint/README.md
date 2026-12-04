# 07 · Blueprint

A silent clip (3840×2160, 60 fps, H.264, no audio) of the Blueprint card in Devin Cloud setup, from Devin Desktop to Devin Cloud:

1. Ghostty: the local setup the Blueprint is drafted from: the `package.json` scripts, the CI workflow's Node version and run steps, and the README's `npm` steps.
2. Devin Desktop: `/cloud-setup` in a Local session → Blueprint *Drafting…* → *Review, then send* → read the drafted `environment.yaml` → **Send to Devin Cloud** → **Sent**.
3. app.devin.ai: the repository's Blueprint with the same `environment.yaml`, *Building snapshot* → the snapshot build with live logs for the repository → the finished build.

All footage is real. Ghostty (`GitHub Dark High Contrast`, 26 pt) runs full screen on the capture display. Devin Desktop v3.16.16 (dark theme) runs full screen on a 1920×1080@2x display with `"window.zoomLevel": 2`. The web app runs in full-screen Chrome on the same display at 150 % page zoom. Each shot has one fixed frame: no zoom, crop or pan. The edit only hard-cuts out the waiting.

## Setup
- macOS VM. Devin Desktop is signed in to the thequantexplorer org and runs with `--remote-debugging-port=9335`.
- `~/.config/devin/config.json` has `{"version":1,"agent":{"subagent_model":"swe-2-high"}}`. With the default helper model, the Blueprint card shows *Not available*.
- For the take, the `security-guidance` plugin's `hooks.json` in `~/.local/share/devin/cli/plugins_cache/` is emptied, so no *Ran hook* lines show at the top of the chat. Restore it afterwards.
- Chrome uses its own profile, signed in to app.devin.ai with the same account: `--force-dark-mode --remote-debugging-port=9336 --app=https://app.devin.ai/...`, then View > Enter Full Screen and Cmd+= to 150 %.
- The demo project is a small Vite and Vitest app (`package.json`, `package-lock.json`, `npm test`, README setup steps, CLAUDE.md, AGENTS.md, `.claude/skills`, `.mcp.json`, and a `.env` with fake values). Its `origin` is a connected repository with no blueprint yet, so plain `/cloud-setup` shows the Blueprint card. For a repository that has one, use `/cloud-setup blueprint`.

## Files
| File | What it does |
| --- | --- |
| `vdisplay.m` | Adds a 1920×1080@2x (3840×2160 px) virtual display. Desktop and Chrome go on that display. |
| `mouse.swift` | Moves the pointer along an eased path (`swiftc -O mouse.swift -o mouse`). |
| `drag.swift` | Drags a window by its title bar (`swiftc -O drag.swift -o drag`). |
| `ghostty.conf` | The Ghostty config for the opening shot. |
| `local.sh` | Runs in Ghostty: shows `jq .scripts package.json`, the CI workflow's `node-version`/`run:` lines and `grep -n npm README.md`. It never prints `.env`. |
| `local-take.sh` | Opens Ghostty, drags it to the capture display, makes it full screen, records it and starts `local.sh`. |
| `take.mjs` | Records the display with ffmpeg (avfoundation, 60 fps) and drives Desktop over CDP: types `/cloud-setup`, waits for the draft, opens the card and clicks Send. It also writes a JSON file of the event times. |
| `web.mjs` | Opens one app.devin.ai page in the full-screen Chrome over CDP, parks the pointer off the display and records a fixed shot. |
| `edit.py` | Hard-cuts the takes into real-time segments, each at one fixed full frame, and adds a short end fade. Encodes with x264 (CRF 15, yuv420p, no audio). |

```sh
R=thequantexplorer/devin-demo-usage-dashboard; E=https://app.devin.ai/org/thequantexplorer/settings/environment
./local-take.sh ~/repos/cs07/cs07-usage-dashboard takes/local.mp4 8
osascript -e 'tell application "System Events" to keystroke "n" using command down'   # fresh Local session
node take.mjs takes/desktop.mp4
node web.mjs takes/web-blueprint.mp4 $E/blueprints/$R
node web.mjs takes/web-build.mp4 $E/builds/<build id> 8 usage-dashboard logs # while it builds
node web.mjs takes/web-done.mp4 $E/builds/<build id> 7 usage-dashboard logs # once it has finished
python3 edit.py takes/ out/07-blueprint.mp4
```
Raw footage is not committed.
