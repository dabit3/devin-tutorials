# 06 · Memory

A 5.5 s silent clip of the real Memory card from `/cloud-setup` in Devin Desktop: every memory file
and every `MEMORY.md` note is its own row, all start unselected, two are picked and sent to Devin Cloud.
One fixed full-frame shot: no zoom, crop or pan.

3840×2160, 60 fps, H.264, no audio. Raw footage and the render are not in the repo.

## Setup (macOS VM)

- Devin Desktop signed in to the org, theme `Devin Dark`, `"window.zoomLevel": 2` (readable at full frame), sidebar collapsed, remote debugging on port 9335
  (`open -a Devin --args --remote-debugging-port=9335`). Terminal work in Ghostty (`theme = GitHub Dark High Contrast`).
- A local project (`~/repos/cs06-orbit`) with `origin` on a connected repo, and Claude Code memory in
  `~/.claude/projects/<project>/memory/`: two memory files plus a `MEMORY.md` with three notes. Only fake values.
- `vdisplay.m`: a 1920×1080 @2x virtual display (3840×2160 px). Keep it running.
  `mainswap.swift` makes the physical display main again, so macOS banners land there and not in the capture.
  Put the Desktop window full screen on the virtual display and open Home with `Local` + the project folder.

```
clang -fobjc-arc -framework AppKit -framework CoreGraphics vdisplay.m -o vdisplay && ./vdisplay &
swiftc mainswap.swift -o mainswap && ./mainswap
```

## Capture

`node take.mjs` (Node 22) records the 4K display with ffmpeg/avfoundation (`SCREEN=1` is its index) and
drives the real UI over CDP: types `/cloud-setup memory`, waits for the Memory panel, checks one file and one note,
clicks **Send to Devin Cloud**, and waits for the **Sent** run card. It writes `raw.mp4` and `events.json`.

## Edit

```
python3 -m venv .venv && .venv/bin/pip install numpy opencv-python-headless
.venv/bin/python calib.py   # offset between events.json and raw.mp4; set OFFSET in edit.py
.venv/bin/python edit.py cs06-memory.mp4
```

`edit.py` only retimes the untouched full frame: it starts once the `/cloud-setup` message is on screen
and runs the send wait 3×. Memory that is already in Devin Cloud is not sent again (the card says
**Nothing sent**), so a retake needs rows that were not sent yet. The one overlay is a soft ring at each real click, drawn while the clicked control is on screen.
It ends with a short fade to black. No cursor, captions, titles or sound.
