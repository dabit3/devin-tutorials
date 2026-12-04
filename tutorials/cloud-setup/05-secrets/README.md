# Cloud Setup Tutorial 05: Secrets

Short, silent 4K 60fps dark-mode tutorial demonstrating the `/cloud-setup` **Secrets** card in Devin Desktop:

- Secrets discovered locally are grouped by source file (`.env`, `.env.local`) and start unselected.
- Clicking a secret opens its detail view with the value masked; clicking the eye icon reveals the local value without uploading it.
- Selecting only the secrets you want and clicking **Send to Devin Cloud** sends only those selected values.

## Files

- `capture.mjs` — Drives the real Devin Desktop `/cloud-setup secrets` UI over CDP (`port 9335`) on a 3840x2160 HiDPI macOS virtual display, capturing native 4K 60fps footage via `avfoundation` and logging exact cursor/click timestamps.
- `render.py` — Applies smooth eased camera zooms/pans, composites a minimal monochrome 4K cursor with subtle click ripples, and encodes the silent `3840x2160` 60fps H.264 MP4 and a full-frame PNG still.

## Reproducing

```bash
# 1. Capture raw 4K 60fps take from Devin Desktop (dark mode, zoomLevel 1.5)
OUT_DIR=/tmp/cs05_work node capture.mjs

# 2. Render final silent 4K 60fps MP4 + full-frame PNG still
python3 render.py /tmp/cs05_work /tmp/cs05_work/05-secrets.mp4 /tmp/cs05_work/05-secrets-still.png
```
