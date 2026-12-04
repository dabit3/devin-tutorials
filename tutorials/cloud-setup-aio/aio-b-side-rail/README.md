# aio-b — Side rail

One silent 4K video (3840×2160, 60 fps, H.264, no audio) that shows how Devin Cloud Setup sends a whole local project to Devin Cloud: the codebase and its setup, the secrets, and the coding agent's skills, rules and MCPs.

1. **Your project**: Ghostty shows the repo origin, the codebase files, the `CLAUDE.md` rules, a skill, an MCP server and a `.env` file with masked values.
2. **Scan**: `/cloud-setup` in Devin Desktop scans the whole project.
3. **Send it all**: the plugin, the secrets and the drafted codebase setup are each sent to Devin Cloud.
4. **Codebase**: the Cloud Setup run for the repo, then the repo's setup steps in the web app.
5. **Secrets**: the secrets list (names only).
6. **Plugins**: the plugin with its MCP, skill and rules.
7. **Checked**: Test with Devin runs a cloud session that checks each item and reports that all of them work.

Layout: the footage sits at a fixed size (2816×1584, 73% of the width) in a rounded frame on the left of a near-black canvas. A rail on the right lists the seven beats. The active beat is bright and has one line of explanation under it; past beats dim. Only the rail text animates. The footage never zooms, pans or crops; shots change with hard cuts, and some waits are sped up.

## Files

- `capture/vdisplay.m` — 1920×1080 HiDPI virtual display (3840×2160 pixels) used as the capture screen.
- `capture/ghostty.conf`, `capture/local.sh`, `capture/local-take.sh` — the Ghostty shot (GitHub Dark High Contrast, values masked with `sed`).
- `capture/act.mjs`, `capture/click.mjs`, `capture/cdp.mjs` — drive Devin Desktop and Chrome over CDP with real pointer clicks (`mouse.swift`).
- `capture/web.mjs` — records a fixed full-screen shot of a web app page from Chrome.
- `capture/drag.swift`, `capture/mouse.swift` — window and pointer helpers.
- `edit/edit.json` — the cut list: source take, in/out points, speed, and the rail line for each segment.
- `edit/rail.py` — renders the rail frames.
- `edit/build.py` — cuts the takes, frames the footage and composites the rail.

## Build

```sh
swiftc -O capture/mouse.swift -o capture/mouse
clang -framework Foundation -framework CoreGraphics capture/vdisplay.m -o capture/vd   # then run ./capture/vd
python3 -m pip install pillow                                                          # ffmpeg with libx264 is also needed
python3 edit/build.py edit/edit.json aio-b-side-rail.mp4
python3 edit/build.py edit/edit.json - --still 40 still.png                         # one full frame
```

Recorders capture AVFoundation device `SCREEN` (default `1`, the virtual display on the capture Mac; check with `ffmpeg -f avfoundation -list_devices true -i ""`). Raw takes live in `~/aio/takes` (not committed). Every name in the demo uses the `aio-b-` prefix. The secret values are fake and never shown.
