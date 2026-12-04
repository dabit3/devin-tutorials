# Cloud Setup Tutorial 05: Secrets

Short, silent 4K 60fps dark-mode tutorial demonstrating the `/cloud-setup` **Secrets** card in Devin Desktop:

- Secrets discovered locally are grouped by source file (`.env`, `.env.local`) and start unselected.
- Clicking a secret opens its detail view with the value masked; clicking the eye icon reveals the local value without uploading it.
- Selecting only the secrets you want and clicking **Send to Devin Cloud** sends only those selected values.

## Files

- `capture.mjs` — Drives the real Devin Desktop `/cloud-setup secrets` UI over CDP (`port 9335`) in fullscreen dark mode (`window.zoomLevel: 2`) on a 3840x2160 HiDPI macOS virtual display, capturing native 4K 60fps footage via `avfoundation` and logging exact cursor/click timestamps.
- `render.py` — Keeps one fixed full-screen 16:9 framing (zero digital zoom, crop, or pan), composites a minimal monochrome 4K cursor with subtle click ripples, and encodes the silent `3840x2160` 60fps H.264 MP4 and a full-frame PNG still.

## Demo Fixture (Fake Values Only)

Create a local project with fake `.env` and `.env.local` files before running `/cloud-setup secrets` in Devin Desktop (never use real credentials):

```env
# .env
CS05_STRIPE_API_KEY=sk_test_demo_cs05_8c7b6a5f4e3d2c1b0a9f8e7d
CS05_WEBHOOK_SIGNING_SECRET=whsec_demo_cs05_3f2e1d0c9b8a7f6e5d4c3b2a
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
# 1. Capture raw 4K 60fps take from Devin Desktop (dark mode, fullscreen, window.zoomLevel 2)
OUT_DIR=/tmp/cs05_work node capture.mjs

# 2. Render final silent 4K 60fps MP4 + full-frame PNG still
python3 render.py /tmp/cs05_work /tmp/cs05_work/05-secrets.mp4 /tmp/cs05_work/05-secrets-still.png
```
