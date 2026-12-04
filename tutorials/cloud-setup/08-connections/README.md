# Cloud setup: Connections

A 12 s silent clip (3840x2160, 60 fps, H.264) of the Connections card of `/cloud-setup` in Devin Desktop:
leave the MCPs and plugins you want checked, click **Install**, and each row shows **Added**.
MCPs that still need an account show **Added, not connected · Sign in**.

All footage is the real Devin Desktop UI. The edit only trims, speeds up the install wait (4x)
and moves an eased camera over the frame. No audio, no captions.

## Files

| File | What it does |
| --- | --- |
| `vdisplay.m` | Adds a 1920x1080 @2x virtual display, so the capture is 3840x2160. |
| `mouse.m` | Moves and clicks the real macOS pointer with eased motion. |
| `cdp.mjs` | Finds UI elements in Devin Desktop over its debug port. |
| `record.mjs` | Runs `/cloud-setup`, opens Connections, clears one plugin, clicks Install, waits for Added, and records `raw.mov`. |
| `edit.py` | Cuts `raw.mov` into `connections.mp4` (camera moves, fades). |

## Run

```sh
clang -framework Foundation -framework CoreGraphics vdisplay.m -o vdisplay && ./vdisplay &
clang -framework Foundation -framework CoreGraphics mouse.m -o mouse
# Devin Desktop: dark theme, full screen on the virtual display, started with
# --remote-debugging-port=9335, project folder open in a Local session.
ffmpeg -f avfoundation -list_devices true -i ''   # find the virtual display index
SCREEN=1 node record.mjs   # writes raw.mov and raw.json (timings)
python3 edit.py raw.mov connections.mp4
```

The demo project had a `.mcp.json` with Stripe, Vercel and PostHog, and Claude Code plugins
`commit-commands`, `feature-dev` and `pr-review-toolkit` from `claude-plugins-official`.
Install changes the org, so each new take needs items that are not yet in Devin Cloud.
The timings in `edit.py` match one take; update them from `raw.json` after a new take.
