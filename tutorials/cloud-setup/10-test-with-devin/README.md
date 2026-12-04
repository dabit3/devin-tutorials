# 10 · Test with Devin

An 11.7 s silent 4K60 clip. Framed tightly on the Sent Cloud setup run card, the pointer clicks **Test with Devin**. A new cloud session starts for `thequantexplorer/acme-ledger-service`. It checks each item that the run sent and reports `2 of 2 items work` (plugin `cs10-ledger-claude`, secret `CS10_LEDGER_API_KEY`).

Real Devin Desktop 3.16.16 footage in dark mode, recorded in one take. The edit changes only playback speed (fast through the wait) and moves an eased crop camera. Nothing is drawn on top of the footage.

| File | Role |
| --- | --- |
| `setup-demo.sh` | Demo project `~/repos/cs10-ledger` (CLAUDE.md, a `.claude` skill, `.env` with a fake key, `origin` remote) |
| `vdisplay.m` | 1920x1080@2x 60 Hz virtual display, so the capture is native 3840x2160 |
| `mouse.swift` | Real eased pointer moves and clicks (CGEvent) |
| `rec.sh` | ffmpeg avfoundation capture of the virtual display at 60 fps |
| `capture.sh` | Puts Desktop on the virtual display, records, clicks Test with Devin |
| `edit.py` | Speed ramps (PCHIP time map), eased crop camera, end fade, libx264 4K60 export and PNG still |

```bash
bash setup-demo.sh
# Desktop: Local session on ~/repos/cs10-ledger, /cloud-setup, send Bundled plugins + Secrets
bash capture.sh ~/cs10raw.mp4
python3 edit.py ~/cs10raw.mp4 cs10-test-with-devin.mp4 cs10-test-with-devin.png
```

Change `TIME` and `CAM` in `edit.py` to match your own take.
