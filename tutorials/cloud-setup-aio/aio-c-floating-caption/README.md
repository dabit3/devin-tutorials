# Cloud Setup, all in one: "Floating caption" (aio-c)

A silent 4K60 demo of moving a local coding-agent setup to Devin Cloud with Cloud Setup (`/cloud-setup` in Devin Desktop): skills, rules, an MCP server, secrets and the project's setup steps, ending on **Test with Devin** confirming every item works in the cloud.

- `aio-c-floating-caption.mp4`: 3840×2160, 60 fps, H.264, no audio stream.
- `aio-c-floating-caption-still.png`: full-frame still of the caption design.

## Design

Real footage only, one fixed frame per shot (no zoom moves, pans or crop changes within a shot; hard cuts remove waiting). The `/cloud-setup` close-up uses Desktop UI zoom 5 plus one fixed crop around the composer. The footage sits inside an even 64/36 px margin with 40 px rounded corners on `#050608`. Captions are floating pills, `#0B0D10` at 90% opacity with generous padding, placed bottom-center (or top-center when the bottom holds the UI being explained). Only the caption text animates: a 0.5 s fade and 28 px rise.

## Layout

- `demo-project/`: the local project that was scanned (`.env.example` only; the demo used fake values, shown masked).
- `capture/`: macOS capture tooling. `virtual-display.m` makes a 3840×2160 HiDPI virtual display; `local.sh` (Ghostty, `theme = GitHub Dark High Contrast`), `type.sh` (close-up of `/cloud-setup` being typed and sent), `take.sh` (Devin Desktop over CDP on port 9335), `sent.sh` (5 s hold on the Desktop once every card reads Sent), `web.sh` and `test.sh` (Devin web app in Chrome over CDP on port 29229) record each shot with ffmpeg/AVFoundation and log event times.
- `edit/`: `cards.swift` renders the frame and caption pills; `edit.py spec.json out.mp4` cuts the takes, places the footage and animates the captions; `spec.json` is the final cut.

## Rebuild

```bash
swiftc -O edit/cards.swift -o edit/cards && edit/cards frame edit/frame.png
python3 edit/edit.py edit/spec.json aio-c-floating-caption.mp4
```

Raw takes (`capture/*.mkv`) are not committed.
