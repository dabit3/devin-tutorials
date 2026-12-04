# 03 · Bundled plugins

~8 s, 3840x2160, 60 fps, H.264, silent. Real Devin Desktop footage (dark theme) of `/cloud-setup`:
the Bundled plugins card lists one plugin per local agent (`local-<org>-<repo>-claude`, `-codex`, `-devin`, `-gemini`, `-shared`),
all selected. The Gemini CLI plugin is cleared, the other four are sent with **Send to Devin Cloud**, and the run card shows **Sent**.

No title cards, captions, cursor overlays or shared `_kit` styling. One fixed full-frame shot of the real UI: no zoom, crop or pan.
Text is readable because Desktop runs full screen with `window.zoomLevel` 2. Hard cuts remove the waiting.

## Files

- `capture.mjs` — drives Devin Desktop over CDP and real mouse events, records the virtual display with ffmpeg (`raw/take.mp4` + `raw/take.events.json`).
- `edit.py` — hard-cuts the take at times from `raw/take.events.json` (`SEGS`), fades out, encodes with libx264 (`yuv420p`, no audio).
- `tools/vdisplay.m` — 1920x1080 @2x virtual display so the capture is native 4K.
- `tools/mouse.swift` — eased mouse moves and clicks. `tools/screens.swift` — prints display frames.

## Run (macOS)

```sh
clang -fobjc-arc -framework Foundation -framework CoreGraphics tools/vdisplay.m -o tools/vdisplay && tools/vdisplay &
swiftc tools/mouse.swift -o tools/mouse
open -a Devin --args --remote-debugging-port=9335   # dark theme, window.zoomLevel 2, Agents view, full screen on the virtual display
# open the demo project in a Local session on Home, then:
npm i puppeteer-core && OUT=raw/take.mp4 node capture.mjs
python3 edit.py raw/take.mp4 cs03-bundled-plugins.mp4   # SEGS are offsets from the logged events
```

Demo project: a small `acme-legacy-billing` repo with `CLAUDE.md`, `.claude/skills|agents|commands`, `.mcp.json`, `AGENTS.md`,
`.agents/skills`, `GEMINI.md`, `~/.codex/AGENTS.md`, and a `.env` with fake values only. The agent files are untracked.
`origin` is a connected repo that already has a blueprint (`thequantexplorer/fairshare-api`), so `/cloud-setup` shows no Blueprint card.
Its plugin names were not in Devin Cloud yet, so no row shows an "already in Devin" badge. Raw footage is not committed.
