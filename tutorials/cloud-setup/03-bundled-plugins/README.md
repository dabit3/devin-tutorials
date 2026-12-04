# 03 · Bundled plugins

~17 s, 3840x2160, 60 fps, H.264, silent. Real footage (dark theme) of `/cloud-setup` in Devin Desktop, then the Devin web app:
the Bundled plugins card lists one plugin per local agent (`local-<org>-<repo>-claude`, `-codex`, `-devin`, `-gemini`, `-shared`),
all selected. The Gemini CLI plugin is cleared, the other four are sent with **Send to Devin Cloud**, and the run card shows **Sent**.
Then app.devin.ai > Customize > Plugins, searched for the repo, lists the four plugins (no Gemini), and the Claude Code plugin
opens to show its MCP (`invoice-tools`), skills and `CLAUDE` rule.

No title cards, captions, cursor overlays or shared `_kit` styling. Fixed full-frame shots of the real UI: no zoom, crop or pan.
Text is readable because Desktop runs full screen with `window.zoomLevel` 2 (144%) and the web app runs in kiosk Chrome
at 150% page zoom on the same display. Hard cuts remove the waiting.

## Files

- `capture.mjs` — drives Devin Desktop and the web app's Chrome over CDP and real mouse events, records the virtual display with ffmpeg (`raw/take.mp4` + `raw/take.events.json`).
- `edit.py` — hard-cuts the take at times from `raw/take.events.json` (`SEGS`), fades out, encodes with libx264 (`yuv420p`, no audio).
- `tools/vdisplay.m` — 1920x1080 @2x virtual display so the capture is native 4K.
- `tools/mouse.swift` — real pointer moves and clicks. `tools/screens.swift` — prints display frames.

## Run (macOS)

```sh
clang -fobjc-arc -framework Foundation -framework CoreGraphics tools/vdisplay.m -o tools/vdisplay && tools/vdisplay &
swiftc tools/mouse.swift -o tools/mouse
open -a Devin --args --remote-debugging-port=9335   # dark theme, window.zoomLevel 2, Agents view, full screen on the virtual display
# open the demo project in a Local session on Home
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --user-data-dir=$PWD/raw/chrome --remote-debugging-port=29230 \
  --force-dark-mode --kiosk --window-position=1700,200 https://app.devin.ai/   # sign in, page zoom 150%, then bring Devin back to the front
npm i puppeteer-core && WEB_PID=<that Chrome's pid> OUT=raw/take.mp4 node capture.mjs
python3 edit.py raw/take.mp4 cs03-bundled-plugins.mp4   # SEGS are offsets from the logged events
```

Demo project: a small `acme-legacy-billing` repo with `CLAUDE.md`, `.claude/skills|agents|commands`, `.mcp.json` (a local `invoice-tools` MCP), `AGENTS.md`,
`.agents/skills`, `GEMINI.md`, `~/.codex/AGENTS.md`, and a `.env` with fake values only. The agent files are untracked.
`origin` is a connected repo that already has a blueprint (`thequantexplorer/fairshare-api`), so `/cloud-setup` shows no Blueprint card.
For the take, the hooks of an installed plugin (`security-guidance`) were turned off in this Mac's local plugin cache
(`~/.local/share/devin/cli/plugins_cache`), so no "Ran hook" line shows. They were turned back on after the take.
The plugin names were not in Devin Cloud yet (I deleted my earlier copies first), so no row shows an "already in Devin" badge. Raw footage is not committed.
