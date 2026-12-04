# 06 · Memory

A 21.4 s silent clip that moves local agent memory to Devin Cloud. It opens in Ghostty on the real Claude Code
memory of the demo project (`ls`, then `cat` of the memory file and of `MEMORY.md`). Hard cut to the Memory card of
`/cloud-setup` in Devin Desktop: every memory file and every `MEMORY.md` note is its own row, all start unselected,
the same file and one of those notes are picked and sent. Hard cut to app.devin.ai: the Cloud Setup run lists both items as
**Created**, then the file and the note open in **Customize → Memory** with their content.

Fixed full-frame shots joined by hard cuts: no zoom, crop or pan.
3840×2160, 60 fps, H.264, no audio. Raw footage and the render are not in the repo.

## Setup (macOS VM)

- Devin Desktop signed in to the org, theme `Devin Dark`, `"window.zoomLevel": 2` (readable at full frame), sidebar collapsed, remote debugging on port 9335
  (`open -a Devin --args --remote-debugging-port=9335`). Terminal work in Ghostty (`theme = GitHub Dark High Contrast`).
- A local project (`~/repos/cs06-orbit`) with `origin` on a connected repo, and Claude Code memory in
  `~/.claude/projects/<project>/memory/`: two memory files plus a `MEMORY.md` with three notes. Only fake values.
- `vdisplay.m`: a 1920×1080 @2x virtual display (3840×2160 px). Keep it running.
  `mainswap.swift` makes the physical display main again, so macOS banners land there and not in the capture.
  Put the Desktop window full screen on the virtual display and open Home with `Local` + the project folder.
- Ghostty for the opening shot: `ghostty.conf` (GitHub Dark High Contrast, 26 pt, no title bar, native full screen)
  with `zshrc` as its `.zshrc` (point `ZDOTDIR` in `ghostty.conf` at the folder that holds it, saved as `.zshrc`).
  Launch it with `open -na Ghostty --args --config-default-files=false --config-file=$PWD/ghostty.conf`, move its window
  onto the virtual display with System Events, then Cmd+Enter for full screen.
- A second Chrome for the web shot, kiosk (no browser chrome) and dark, signed in to app.devin.ai, page zoom 150%
  (Cmd+= twice) so its text matches the Desktop shot. Move it onto the virtual display before kiosk takes over:

```
clang -fobjc-arc -framework AppKit -framework CoreGraphics vdisplay.m -o vdisplay && ./vdisplay &
swiftc mainswap.swift -o mainswap && ./mainswap
open -na "Google Chrome" --args --user-data-dir=$PWD/chrome-web --remote-debugging-port=9336 --force-dark-mode \
  --no-first-run --no-default-browser-check --kiosk --window-position=1700,50 https://app.devin.ai
```

## Capture

1. `GHOSTTY_PID=<pid> PICK1=<file> node term-take.mjs` brings Ghostty to the front, clears it and records while it types
   `cd ~/.claude/projects/*cs06-orbit/memory`, `ls`, `cat $PICK1`, `cat MEMORY.md`. Writes `term.mp4` and `term-events.json`.
2. `node take.mjs` (Node 22) records the 4K display with ffmpeg/avfoundation (`SCREEN=1` is its index) and
   drives the real Desktop UI over CDP: types `/cloud-setup memory`, waits for the Memory panel, checks `PICK1` (a file)
   and `PICK2` (a note), clicks **Send to Devin Cloud**, and waits for the **Sent** run card. Writes `raw.mp4` and `events.json`.
3. Take the newest run from Customize → Cloud Setup, then
   `CHROME_PID=<kiosk pid> node web-take.mjs <run-url> memory-cs06-seed-data "Logs go to"`.
   It loads the run in the kiosk, brings it to the front and records: the run with both items **Created**, a click on the
   file (opens it in Customize → Memory), then a click on the note in the memory tree. Writes `web.mp4` and `web-events.json`.

Memory that is already in Devin Cloud is not sent again (the card says **Nothing sent**), so every retake needs
rows that were not sent yet. Keep memory file names short: a long one wraps on the run page at 150%.

## Edit

```
python3 -m venv .venv && .venv/bin/pip install numpy opencv-python-headless
.venv/bin/python calib.py   # offset between events.json and raw.mp4; set OFFSET in edit.py
.venv/bin/python edit.py cs06-memory.mp4
```

`edit.py` only retimes the untouched full frames: the Ghostty shot runs from the first command to 1.5 s after the last, the Desktop shot starts once the `/cloud-setup` message is on screen
and runs the send wait 3×; each web shot is a hard cut that skips the page load. The one overlay is a soft ring at
each real click, drawn while the clicked control is on screen. It ends with a short fade to black.
No cursor, captions, titles or sound.
