# 10 · Test with Devin

A 16.8 s silent 4K60 clip in two shots joined by hard cuts.

1. **Devin Desktop.** On the Sent Cloud setup run card, **Test with Devin** is clicked. A new cloud session starts for `thequantexplorer/ledger-api`. It checks each item that the run sent and reports `2 of 2 items work` (plugin `cs10b-ledger-api-claude`, secret `CS10B_LEDGER_API_KEY`).
2. **Devin web app.** The same run in Customize > Cloud Setup shows both items as Created. A click on the secret opens Secrets, filtered to `CS10B_LEDGER_API_KEY`. Then the `ledger-api` blueprint, the environment the test session ran in, is shown with its last build.

The repository already has a blueprint, so there is no Blueprint card in Desktop.

All footage is real and in dark mode, recorded on one 1920x1080@2x display. Desktop 3.16.16 is full screen with `"window.zoomLevel": 3`. The web app runs in a Chrome app window (no browser chrome), full screen at 175 % page zoom, so text is the same size in both shots. The framing never changes: every output frame is a whole, unscaled source frame, with no crop, zoom or pan. The edit only picks source times and speed (fast through the wait). Nothing is drawn on top of the footage.

| File | Role |
| --- | --- |
| `setup-demo.sh` | Demo project `~/repos/cs10b-ledger` (CLAUDE.md, a `.claude` skill, `.env` with a fake key, `origin` remote) |
| `vdisplay.m` | 1920x1080@2x 60 Hz virtual display, so the capture is native 3840x2160 |
| `mouse.swift` | Real eased pointer moves and clicks (CGEvent) |
| `rec.sh` | ffmpeg avfoundation capture of the virtual display at 60 fps |
| `capture.sh` | Desktop shot: Desktop full screen on the virtual display, records, clicks Test with Devin |
| `web.mjs` | Chrome DevTools helper: sign in, set page zoom, open a page |
| `capture-web.sh` | Web shot: run page, click the secret, then the blueprint |
| `edit.py` | Joins both takes with hard cuts and speed-only retiming, libx264 4K60 export and PNG still |

```bash
bash setup-demo.sh
# Desktop: Local session on ~/repos/cs10b-ledger, /cloud-setup, rename the plugin to cs10b-ledger-api-claude,
# send Bundled plugins + Secrets
bash capture.sh ~/cs10b-desktop.mp4
# Chrome app window on the virtual display (see capture-web.sh), then:
CS10_RUN=csr-s-... bash capture-web.sh ~/cs10b-web.mp4
python3 edit.py ~/cs10b-desktop.mp4 ~/cs10b-web.mp4 cs10b-test-with-devin.mp4 cs10b-test-with-devin.png
```

Change `SEGMENTS` and `STILL_AT` in `edit.py` to match your own takes.
