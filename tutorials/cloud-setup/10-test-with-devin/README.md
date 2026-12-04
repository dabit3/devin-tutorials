# 10 · Test with Devin

A 9.2 s silent 4K60 clip. On the Sent Cloud setup run card, **Test with Devin** is clicked. A new cloud session starts for `thequantexplorer/ledger-api`. It checks each item that the run sent and reports `2 of 2 items work` (plugin `cs10b-ledger-api-claude`, secret `CS10B_LEDGER_API_KEY`). The repository already has a blueprint, so there is no Blueprint card.

Real Devin Desktop 3.16.16 footage in dark mode, recorded in one take. Desktop is full screen on a 1920x1080@2x display with `"window.zoomLevel": 3`, so the text is readable at full frame. The framing never changes: every output frame is a whole, unscaled source frame, with no crop, zoom or pan. The edit changes only playback speed (fast through the wait). Nothing is drawn on top of the footage.

| File | Role |
| --- | --- |
| `setup-demo.sh` | Demo project `~/repos/cs10b-ledger` (CLAUDE.md, a `.claude` skill, `.env` with a fake key, `origin` remote) |
| `vdisplay.m` | 1920x1080@2x 60 Hz virtual display, so the capture is native 3840x2160 |
| `mouse.swift` | Real eased pointer moves and clicks (CGEvent) |
| `rec.sh` | ffmpeg avfoundation capture of the virtual display at 60 fps |
| `capture.sh` | Puts Desktop full screen on the virtual display, records, clicks Test with Devin |
| `edit.py` | Speed-only retime of whole frames, libx264 4K60 export and PNG still |

```bash
bash setup-demo.sh
# Desktop: Local session on ~/repos/cs10b-ledger, /cloud-setup, rename the plugin to cs10b-ledger-api-claude,
# send Bundled plugins + Secrets
bash capture.sh ~/cs10braw.mp4
python3 edit.py ~/cs10braw.mp4 cs10b-test-with-devin.mp4 cs10b-test-with-devin.png
```

Change `SEGMENTS` and `STILL_AT` in `edit.py` to match your own take.
