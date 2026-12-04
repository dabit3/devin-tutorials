# 04 — Edit a bundled plugin (`/cloud-setup`)

Short, silent, dark-mode 4K 60fps tutorial showing how to edit a bundled plugin in Devin Desktop `/cloud-setup`, recorded in a single fixed full-screen 16:9 framing (no digital zoom or pan) with Devin Desktop's native UI zoom raised (`window.zoomLevel: 2`) for full-frame readability:

1. Click a bundled plugin (`local-thequantexplorer-ledger-api-claude`).
2. Click **Edit**, update its name (`cs04d-ledger-toolkit`), description, and logo URL, and click **Save**.
3. Click **+ Add** under **Skills** to add `/cs04d-release-notes`.
4. Remove `/cs04d-legacy-lint` using its trash icon.
5. Click **Done**, then **Send to Devin Cloud**.

## Files

- `capture.mjs` — Drives the real Devin Desktop UI over CDP (`http://127.0.0.1:9335`) while recording native `3840x2160` full-screen footage from the 1920x1080 hiDPI virtual display via AVFoundation into a private `0700` directory (`~/.cache/cs04d-capture`).
- `render.mjs` — Normalizes VFR capture to CFR 60fps, trims/speeds up typing and network waits dynamically from `cs04d-events.json` with zero zoom or pan, adds a minimal 3px elapsed-time bottom progress hairline, and outputs a silent `3840x2160` 60fps H.264 MP4 and full-frame PNG still.

## Re-running

```bash
node capture.mjs
node render.mjs
```

Final renders are written to `/tmp/04-edit-a-plugin.mp4` and `/tmp/04-edit-a-plugin-still.png` (raw footage is kept outside the repo and never committed).
