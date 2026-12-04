# aio-b — Side rail

One short silent 4K video (about 26 s, 3840×2160, 60 fps, H.264, no audio) that shows, at a high level, how Devin Cloud Setup sends a whole local project to Devin Cloud. There are four beats, each with one short line:

1. **Your project**: Ghostty shows the local project: repo, codebase, rules, a skill, an MCP server and a `.env` file with masked values.
2. **Send**: `/cloud-setup` in Devin Desktop finds it all, and it is sent to Devin Cloud.
3. **In the cloud**: the Cloud Setup run page shows every item created.
4. **It works**: Test with Devin runs a cloud session and reports that every item works.

Layout: the footage sits at a fixed size (2816×1584, 73% of the width) in a rounded frame on the left of a near-black canvas. A rail on the right lists the four beats. The active beat is bright and has one line of explanation under it; past beats dim. Only the rail text animates. The footage never zooms, pans or crops; shots change with hard cuts, and some waits are sped up.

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
