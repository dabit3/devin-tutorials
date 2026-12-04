# Cloud setup: Connections

A silent clip of about 23 s (3840x2160, 60 fps, H.264) of the Connections card of `/cloud-setup`.

1. **Devin Desktop:** leave the MCPs and plugins you want checked, click **Install**, and each row shows **Added**.
   MCPs that still need an account show **Added, not connected · Sign in**.
2. **Devin Cloud web app** (hard cut): the same items now live in Devin Cloud.
   - Customize > Cloud Setup: the run, with every installed item marked **Added**.
   - Customize > MCPs: the installed MCP waiting for its account, **Auth missing · Sign in**.
   - Customize > Plugins: an installed plugin from the run.

All footage is the real UI. Each shot is one fixed full-screen frame: Devin Desktop runs with
`window.zoomLevel` 3, and Chrome runs full screen in `--app` mode with page zoom 175%, so the text
is readable at full frame. The edit has no zoom, pan, crop or fades. It only makes hard cuts and
speeds up the install wait (4x). No audio, no captions.

## Files

| File | What it does |
| --- | --- |
| `vdisplay.m` | Adds a 1920x1080 @2x virtual display, so the capture is 3840x2160. |
| `mouse.m` | Moves and clicks the real macOS pointer with eased motion. |
| `cdp.mjs` | Finds UI elements in Devin Desktop over its debug port. |
| `record.mjs` | Runs `/cloud-setup`, opens Connections, clears one plugin, clicks Install, waits for Added, then shows the run, the MCP and a plugin in the web app, and records `raw.mov`. |
| `edit.py` | Cuts `raw.mov` into `connections.mp4` at the marks in `raw.json` (hard cuts and speed-ups only). |

## Run

```sh
clang -framework Foundation -framework CoreGraphics vdisplay.m -o vdisplay && ./vdisplay &
clang -framework Foundation -framework CoreGraphics mouse.m -o mouse
# Devin Desktop: dark theme, "window.zoomLevel": 3, full screen on the virtual display,
# started with --remote-debugging-port=9335, project folder chosen on the Local home screen.
# Chrome: signed in to app.devin.ai, dark theme, page zoom 175%, full screen on the virtual display:
#   open -na "Google Chrome" --args --app=https://app.devin.ai --remote-debugging-port=29229
ffmpeg -f avfoundation -list_devices true -i ''   # find the virtual display index
SCREEN=1 WEB_PORT=29229 WEB_PID=<chrome pid> REPO=orbit-demo MCP_QUERY=asana PLUGIN=mcp-server-dev node record.mjs   # writes raw.mov and raw.json (marks)
python3 edit.py raw.mov connections.mp4 [web.mov]   # optional web-only retake
```

The demo project had a `.mcp.json` with Asana, Airtable and Calendly, and Claude Code plugins
`claude-md-management`, `commit-commands` and `mcp-server-dev` from `claude-plugins-official`.
Install changes the org, so each new take needs items that are not yet in Devin Cloud;
`record.mjs` stops before Install if a row already shows Already in Devin or Not connected.
Recording starts after `/cloud-setup` is sent, with the pointer parked off the captured display.
Web shots start only after each page has loaded, and toasts are closed before each shot.
New plugins can show **Installing…** in the web app for several minutes while Devin Cloud indexes them.
`record.mjs` waits for the plugin to finish; if it times out, retake only the web part with
`ONLY=web OUT=web.mov` once the plugin shows **Installed**, and pass `web.mov` to `edit.py`.
