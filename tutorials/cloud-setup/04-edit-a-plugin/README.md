# 04 — Edit a bundled plugin (`/cloud-setup` → Devin Cloud)

Short, silent, dark-mode 4K 60fps tutorial showing how to edit a bundled plugin in Devin Desktop `/cloud-setup`, send it to Devin Cloud, and verify the edits landed in the Devin Cloud web app (`app.devin.ai`). Recorded in fixed full-screen 16:9 framing (zero digital zoom or pan) on a 1920×1080 hiDPI virtual display (`3840×2160` native) with native UI/page zoom raised to `1333×750` CSS @ `2.88` DPR in both apps:

1. **Devin Desktop (`/cloud-setup`)**:
   - Click a bundled plugin (`local-thequantexplorer-ledger-api-claude`).
   - Click **Edit**, update its name (`cs04e-ledger-toolkit`), description (`Ledger API skills & idempotency rules`), and logo URL (`https://github.com/CognitionAI.png`), then click **Save**.
   - Click **+ Add** under **Skills** to add `/cs04e-release-notes`.
   - Remove `/cs04e-legacy-lint` using its trash icon.
   - Click **Done**, then **Send to Devin Cloud** and wait for **Sent** + **Cloud setup run**.
2. **Devin Cloud (`app.devin.ai` — Plugins)**:
   - Hard-cut to the frameless full-screen Devin Cloud web app showing `cs04e-ledger-toolkit` (`Installed for you`) with the Cognition logo.
   - Open `cs04e-ledger-toolkit` to confirm the new name, description, logo, added skill (`cs04e-release-notes`), and absence of the removed skill (`cs04e-legacy-lint`).

## Scripts

- `capture.mjs` — Automates the `/cloud-setup` plugin edit flow in Devin Desktop via CDP (`--remote-debugging-port=9335`) while recording 4K 60fps footage via AVFoundation (`$OUT_DIR/cs04e-raw.mp4`, defaulting to `~/.cache/cs04e-capture`) and logging event timestamps (`$OUT_DIR/cs04e-events.json`).
- `capture-cloud.mjs` — Automates opening `cs04e-ledger-toolkit` in a frameless full-screen Chrome `--app` window on `app.devin.ai` via CDP (`--remote-debugging-port=9336`) at matching native page zoom (`$OUT_DIR/cs04e-cloud-raw.mp4` + `$OUT_DIR/cs04e-cloud-events.json`).
- `render.mjs` — Normalizes VFR captures to CFR 60fps, trims wait/typing intervals, hard-cuts from Devin Desktop to Devin Cloud, overlays a minimal 3px bottom progress hairline, and renders the final 3840×2160 60fps silent H.264 MP4 and full-frame PNG still.

## Reproduce

```bash
# 1. Start Devin Desktop on the 1920x1080 hiDPI virtual display with window.zoomLevel: 2
#    and --remote-debugging-port=9335, run /cloud-setup, and open Bundled plugins.
node capture.mjs

# 2. Open app.devin.ai/org/<org>/customize in frameless Chrome (--app fullscreen on the
#    same display, page zoom 2.0, --remote-debugging-port=9336) filtered to cs04e-ledger-toolkit.
node capture-cloud.mjs

# 3. Render final 4K 60fps MP4 + full-frame PNG still
node render.mjs
```
