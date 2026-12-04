# 04 — Edit a bundled plugin (Local setup → `/cloud-setup` → Devin Cloud)

Short, silent, dark-mode 4K 60fps tutorial showing how to move and edit a local agent plugin setup from disk into Devin Cloud via `/cloud-setup`, then verify the edits landed in the Devin Cloud web app (`app.devin.ai`). Recorded in fixed full-screen 16:9 framing (zero digital zoom or pan) on a 1920×1080 hiDPI virtual display (`3840×2160` native) with matching text readability across all three shots:

1. **Local setup (Ghostty — `GitHub Dark High Contrast`)**:
   - Inspect the real local skills and rules files on disk (`.claude/skills`, `.claude/rules`, `.codex/skills`) with `ls -1` and `head -n 4`.
2. **Devin Desktop (`/cloud-setup`)**:
   - Hard-cut to `/cloud-setup` → **Bundled plugins** (`window.zoomLevel: 2`, `1333×750` CSS @ `2.88` DPR).
   - Click `local-thequantexplorer-ledger-api-claude`, click **Edit**, update its name (`cs04e-ledger-toolkit`), description (`Ledger API skills & idempotency rules`), and logo URL (`https://github.com/CognitionAI.png`), then click **Save**.
   - Click **+ Add** under **Skills** to add `/cs04e-release-notes`, remove `/cs04e-legacy-lint`, click **Done**, then **Send to Devin Cloud** and wait for **Sent** + **Cloud setup run**.
3. **Devin Cloud (`app.devin.ai` — Plugins)**:
   - Hard-cut to a frameless full-screen Chrome `--app` window at matching `1333×750` @ `2.88` DPR zoom showing `cs04e-ledger-toolkit` (`Installed for you`) with the Cognition logo.
   - Open `cs04e-ledger-toolkit` to confirm the new name, description, logo, added skill (`cs04e-release-notes`), and absence of the removed skill (`cs04e-legacy-lint`).

## Scripts

- `capture-ghostty.mjs` — Launches Ghostty (`GitHub Dark High Contrast`, `font-size = 24`, full screen on Display 3) and records the real `ls -1` + `head -n 4` inspection of local skills and rules (`$OUT_DIR/cs04e-ghostty-raw.mp4`).
- `capture.mjs` — Automates the `/cloud-setup` plugin edit flow in Devin Desktop via CDP (`--remote-debugging-port=9335`) while recording 4K 60fps footage via AVFoundation (`$OUT_DIR/cs04e-raw.mp4`, `$OUT_DIR/cs04e-events.json`).
- `capture-cloud.mjs` — Automates opening `cs04e-ledger-toolkit` in a frameless full-screen Chrome `--app` window on `app.devin.ai` via CDP (`--remote-debugging-port=9336`) at matching native page zoom (`$OUT_DIR/cs04e-cloud-raw.mp4`, `$OUT_DIR/cs04e-cloud-events.json`).
- `render.mjs` — Normalizes VFR captures to CFR 60fps, trims wait/typing intervals, hard-cuts Ghostty → Devin Desktop → Devin Cloud, overlays a minimal 3px bottom progress hairline, and renders the final 3840×2160 60fps silent H.264 MP4 and full-frame PNG still.

## Reproduce

```bash
# 1. Capture the Ghostty opening shot of the local skills & rules files
node capture-ghostty.mjs

# 2. Start Devin Desktop on the 1920x1080 hiDPI virtual display with window.zoomLevel: 2
#    and --remote-debugging-port=9335, run /cloud-setup, and open Bundled plugins.
node capture.mjs

# 3. Open app.devin.ai/org/<org>/customize in frameless Chrome (--app fullscreen on the
#    same display, page zoom 2.0, --remote-debugging-port=9336) filtered to cs04e-ledger-toolkit.
node capture-cloud.mjs

# 4. Render final 4K 60fps MP4 + full-frame PNG still
node render.mjs
```
