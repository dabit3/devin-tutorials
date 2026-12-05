# Cloud Setup, all in one — "Caption band" (aio-a)

A silent 4K walkthrough of Devin Cloud Setup: a local repo with skills, rules, an MCP server and secrets
is sent from Devin Desktop (`/cloud-setup`) to Devin Cloud, and Test with Devin confirms every item works.
The video opens on `/cloud-setup` being typed; the Cloud beat is a quick montage of the real skill, rule, MCP,
secrets and run pages while a checklist in the band lights up item by item.

**Layout:** real footage shrunk to 3280×1845 (85% width) inside a rounded rectangle with a 1px border and soft
shadow on a near-black canvas. A band below holds one centered subtitle per beat (fade + 18px slide) and a
three-pill progress indicator (Desktop → Cloud → test). During the Cloud montage the band shows a checklist
(Skills · Rules · MCPs · Secrets · Repo setup) instead of a caption, one item lighting per shot. It ends on a 3 s Devin logo card (mark scales in, wordmark wipes in) crossfaded from the
final report. The only zoom is on `/cloud-setup` being typed:
that take opens on a close-up of the message box and eases out to the full frame as the scan starts. Every other
shot is a fixed full frame with only trims, speed-ups and hard cuts.

Output: [`aio-a-caption-band.mp4`](aio-a-caption-band.mp4) (42.5 s, 3840×2160, 60 fps, H.264 High, yuv420p, no audio) and
[`still.png`](still.png). Raw footage is not committed.

## Capture (macOS)

| Script | What it does |
| --- | --- |
| `capture/vdisplay.m` | Creates a 1920×1080 HiDPI virtual display (3840×2160 capture). |
| `capture/rec.sh` | `rec.sh start <name>` / `stop`: 4K60 AVFoundation capture, no audio. |
| `capture/mouse.m` | Smooth mouse move / click / scroll (`clang -framework ApplicationServices`). |
| `capture/type.sh` | Types into the front app one key at a time (bullets are pasted). |
| `capture/cdp.mjs`, `win.mjs` | CDP helpers for Devin Desktop (`:9335`) and Chrome (`:9336`). |
| `capture/launch-devin.sh` | Starts Devin Desktop 3.16.16+ with remote debugging. |
| `capture/shot-cloud.sh` | Cloud beats: `run`, `plugin`, `secrets`, `blueprint`, `test`, `report`. |
| `capture/shot-wow.sh` | Cloud montage: the sent plugin's `write-payment-tests` skill, `CLAUDE` rule and `sequential-thinking` MCP. |
| `capture/shot-desktop-type.sh` | Types `/cloud-setup` on Devin Desktop's Home and runs it. |
| `capture/poll.sh` | Waits for the Test with Devin report ("N of N items work"). |

The Desktop beat was recorded with `rec.sh` while driving `/cloud-setup` in Devin Desktop at 2× zoom:
scan → Bundled plugins "Select all" → Send, Secrets → Send, Blueprint → Send, then every card shows Sent.

Gotchas:
- `~/.config/devin/config.json` needs `{"version":1,"agent":{"subagent_model":"swe-2-high"}}` or no Blueprint is drafted.
- MCP servers start with the system PATH, so the Blueprint links `node`/`npm`/`npx` into `/usr/local/bin`;
  leave `runs-on` unset so the steps also run on the Linux machine Test with Devin uses.
- The plugin drawer is shown at high browser zoom so it covers the plugin list (other plugins carry warning badges).
- Personal secrets live under Settings → Secrets → "Myself" (`?tab=personal`); `cdptype.mjs` types `PAYMENTS_` into the
  search box so only this demo's secrets show, and values stay masked.
- In the `/cloud-setup` take, `/clou` is sent as one keystroke burst: shorter prefixes make the command menu list other
  plugins' commands. The close-up stops above Home's "Your Bots" row, and eases out only once Home is gone.
- `CURSOR=0 ./rec.sh …` hides the pointer; the renderer paints over the macOS recording dot (and a stray
  bottom-right corner widget in the Test with Devin takes).

## Edit

```bash
cd edit
swiftc -O gen.swift -o gen                       # renders canvas, mask, border, subtitle, progress and logo end-card layers
python3 render.py ../capture/raw layers aio-a-caption-band.mp4
python3 render.py ../capture/raw layers aio-a-caption-band.mp4 --still 24.6 still.png   # full-frame still
```

`segments.json` lists `[source, start, end, speed, caption, beat, zoom?]`; captions and checklist items are in
`render.py`. A caption of `"cK"` shows the checklist with items 1..K lit.
