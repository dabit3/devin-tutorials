# Cloud Setup Tutorial 05: Secrets

Short, silent 4K 60fps dark-mode tutorial demonstrating the `/cloud-setup` **Secrets** card in Devin Desktop:

- Opens in fullscreen Ghostty (`GitHub Dark High Contrast`) showing the local `.env` and `.env.local` files holding the 5 secrets with values masked.
- Hard-cuts to Devin Desktop `/cloud-setup secrets`, where the same secrets are grouped by source file (`.env`, `.env.local`) and start unselected.
- Clicking a secret opens its detail view with the value masked; clicking the eye icon reveals the local value without uploading it.
- Selecting only the secrets you want and clicking **Send to Devin Cloud** sends only those selected values.
- A hard cut to the Devin Cloud web app (`Settings -> Secrets -> Myself`) confirms the two selected secrets now live in Devin Cloud with their values hidden/redacted, while unselected local secrets are not present.

## Files

- `capture_local.mjs` — Captures a ~4 s fullscreen Ghostty opening shot (`GitHub Dark High Contrast`, 4K 60fps via `avfoundation`) showing the local `.env` and `.env.local` files with secret values masked.
- `capture.mjs` — Drives the real Devin Desktop `/cloud-setup secrets` UI over CDP (`port 9335`) in fullscreen dark mode (`window.zoomLevel: 2`) on a 3840x2160 HiDPI macOS virtual display, capturing native 4K 60fps footage via `avfoundation` and logging exact cursor/click timestamps.
- `capture_cloud.mjs` — Drives the real Devin Cloud web app Secrets settings page (`app.devin.ai/org/<org>/settings/secrets?tab=personal`) over Chrome CDP (`port 9336`) in fullscreen `--app` dark mode at matching 144% zoom (`zoom_level: 2.0`), showing the sent secrets (value redacted) and verifying an unselected secret is absent.
- `render.py` — Keeps one fixed full-screen 16:9 framing per shot (zero digital zoom, crop, or pan), hard-cuts from Ghostty -> Devin Desktop -> Devin Cloud, composites a minimal monochrome 4K cursor with subtle click ripples, and encodes the silent `3840x2160` 60fps H.264 MP4 and a full-frame PNG still.

## Demo Fixture (Fake Values Only)

Create a local project with fake `.env` and `.env.local` files before running `/cloud-setup secrets` in Devin Desktop (never use real credentials):

```env
# .env
CS05_PAYMENT_API_KEY=sk_test_demo_cs05_9f8e7d6c5b4a3f2e1d0c9b8a
CS05_WEBHOOK_TOKEN=whsec_demo_cs05_4a3b2c1d0e9f8a7b6c5d4e3f
CS05_DATABASE_URL=postgres://demo:cs05_local_pass@localhost:5432/checkout_dev
```

```env
# .env.local
CS05_RESEND_KEY=re_demo_cs05_6a5b4c3d2e1f0a9b8c7d6e5f
CS05_LOCAL_DEBUG_TOKEN=tok_local_demo_cs05_never_send
```

If your demo project uses different fake secret names, `capture.mjs` automatically picks the first two secrets in the panel (or pass `SECRET_1` and `SECRET_2`).

## Reproducing

```bash
# 1. Capture raw 4K 60fps Ghostty opening shot (local .env / .env.local with values masked)
OUT_DIR=/tmp/cs05_work PROJECT_DIR=/Users/devin/repos/cs05-checkout-api node capture_local.mjs

# 2. Capture raw 4K 60fps Desktop take (dark mode, fullscreen, window.zoomLevel 2)
OUT_DIR=/tmp/cs05_work node capture.mjs

# 3. Capture raw 4K 60fps Devin Cloud web app take (fullscreen --app, dark mode, zoom_level 2.0)
OUT_DIR=/tmp/cs05_work node capture_cloud.mjs

# 4. Render combined silent 4K 60fps MP4 (Ghostty -> hard cut -> Desktop -> hard cut -> Devin Cloud) + full-frame PNG still
python3 render.py /tmp/cs05_work /tmp/cs05_work/05-secrets.mp4 /tmp/cs05_work/05-secrets-still.png
```
