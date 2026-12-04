# 10 · Test with Devin

A 21.6 s silent 4K60 clip in three shots joined by hard cuts: the local setup, the test in Desktop, then the same items in Devin Cloud.

1. **Ghostty.** In `cs10b-ledger`, `tree`, `head` and `sed` show the real local files that Cloud setup sent: the `CLAUDE.md` rule, the `.claude/skills/cs10b-ledger-close` skill and the `.env` secret with its value masked.
2. **Devin Desktop.** On the Sent Cloud setup run card, **Test with Devin** is clicked. A new cloud session starts for `thequantexplorer/ledger-api`. It checks each item that the run sent and reports `2 of 2 items work` (plugin `cs10b-ledger-api-claude`, secret `CS10B_LEDGER_API_KEY`).
3. **Devin web app.** The same run in Customize > Cloud Setup shows both items as Created. A click on the secret opens Secrets, filtered to `CS10B_LEDGER_API_KEY`. Then the `ledger-api` blueprint, the environment the test session ran in, is shown at its setup steps (the `environment.yaml` editor).

The repository already has a blueprint, so there is no Blueprint card in Desktop.

All footage is real and in dark mode, recorded on one 1920x1080@2x display. Ghostty is full screen with `theme = GitHub Dark High Contrast` at font size 22, and the typing plays at 2x. Desktop 3.16.16 is full screen with `"window.zoomLevel": 3`. The web app runs in a Chrome app window (no browser chrome), full screen at 175 % page zoom, so text is about the same size in all shots. The framing never changes: every output frame is a whole, unscaled source frame, with no crop, zoom or pan. The edit only picks source times and speed (fast through the wait). Nothing is drawn on top of the footage.

| File | Role |
| --- | --- |
| `setup-demo.sh` | Demo project `~/repos/cs10b-ledger` (CLAUDE.md, a `.claude` skill, `.env` with a fake key, `origin` remote) |
| `vdisplay.m` | 1920x1080@2x 60 Hz virtual display, so the capture is native 3840x2160 |
| `mouse.swift` | Real eased pointer moves and clicks (CGEvent) |
| `rec.sh` | ffmpeg avfoundation capture of the virtual display at 60 fps |
| `capture-local.sh` | Local shot: Ghostty full screen on the virtual display, real keystrokes |
| `capture.sh` | Desktop shot: Desktop full screen on the virtual display, records, clicks Test with Devin |
| `web.mjs` | Chrome DevTools helper: sign in, set page zoom, open a page |
| `capture-web.sh` | Web shot: run page, click the secret, then the blueprint's setup steps |
| `edit.py` | Joins the three takes with hard cuts and speed-only retiming, libx264 4K60 export and PNG still |

```bash
bash setup-demo.sh
# Desktop: Local session on ~/repos/cs10b-ledger, /cloud-setup, rename the plugin to cs10b-ledger-api-claude,
# send Bundled plugins + Secrets
bash capture.sh ~/cs10b-desktop.mp4
bash capture-local.sh ~/cs10b-local.mp4
# Chrome app window on the virtual display (see capture-web.sh), then:
CS10_RUN=csr-s-... bash capture-web.sh ~/cs10b-web.mp4
python3 edit.py ~/cs10b-local.mp4 ~/cs10b-desktop.mp4 ~/cs10b-web.mp4 cs10b-test-with-devin.mp4 cs10b-test-with-devin.png
```

Change `SEGMENTS` and `STILL_AT` in `edit.py` to match your own takes.
