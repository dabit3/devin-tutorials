# Cloud Setup, all in one: "Floating caption" (aio-c)

A silent 33 s 4K60 demo of handing a whole local coding-agent setup to Devin Cloud with one command, `/cloud-setup` in Devin Desktop: the scan finds the skills, rules, MCPs and secrets, everything is sent, a lift-and-shift handoff carries the Desktop window into Devin Cloud, and **Test with Devin** confirms every item works in the cloud.

- `aio-c-floating-caption.mp4`: 3840×2160, 60 fps, H.264, no audio stream.
- `aio-c-floating-caption-still.png`: full-frame still of the caption design.

## Design

Real footage only, one fixed frame per shot (no zoom moves, pans or crop changes within a shot; hard cuts remove waiting). The `/cloud-setup` close-up uses Desktop UI zoom 5 plus one fixed crop around the composer. The footage sits inside an even 64/36 px margin with 40 px rounded corners on `#050608`. Captions are floating pills, `#0B0D10` at 90% opacity with generous padding, placed bottom-center (or top-center when the bottom holds the UI being explained). Captions animate with a 0.5 s fade and 28 px rise. The one other motion is the 1.8 s handoff (`cards lift`): the Desktop frame with every card Sent lifts, both windows shift up (Desktop out the top, the Cloud run page in from below) and the Cloud window settles into the frame. Both are stills of the real footage.

## Layout

- `demo-project/`: the local project that was scanned (`.env.example` only; the demo used fake values, shown masked).
- `capture/`: macOS capture tooling. `virtual-display.m` makes a 3840×2160 HiDPI virtual display; `type.sh` (close-up of `/cloud-setup` being typed and sent), `take.sh` (Devin Desktop over CDP on port 9335), `sent.sh` (Desktop once every card reads Sent; its last frame starts the handoff), `web.sh` and `test.sh` (Devin web app in Chrome over CDP on port 29229) record each shot with ffmpeg/AVFoundation and log event times. The all-Sent frame and the Test with Devin session are recorded with the empty side panel hidden, so only the session shows.
- `edit/`: `cards.swift` renders the frame, caption pills and handoff frames; `lift.sh` builds `lift.mp4` (the handoff) from the takes; `edit.py spec.json out.mp4` cuts the takes, places the footage and animates the captions; `spec.json` is the final cut.

## Rebuild

```bash
swiftc -O edit/cards.swift -o edit/cards && edit/cards frame edit/frame.png
edit/lift.sh
python3 edit/edit.py edit/spec.json aio-c-floating-caption.mp4
```

Raw takes (`capture/*.mkv`) and `edit/lift.mp4` are not committed.
