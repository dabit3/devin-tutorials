# 04 — Edit a bundled plugin (`/cloud-setup`)

Short, silent, dark-mode 4K 60fps tutorial showing how to edit a bundled plugin in Devin Desktop `/cloud-setup`:

1. Click a bundled plugin (`local-thequantexplorer-acme-checkout-api-claude`).
2. Click **Edit**, update its name (`cs04-checkout-toolkit`), description, and logo URL, and click **Save**.
3. Click **+ Add** under **Skills** to add `/cs04-release-notes`.
4. Remove `/cs04-legacy-lint` using its trash icon.
5. Click **Done**, then **Send to Devin Cloud**.

## Files

- `capture.mjs` — Drives the real Devin Desktop UI over CDP (`http://127.0.0.1:9335`) while recording native `3840x2160` @ 60fps H.264 footage from the virtual 4K display via AVFoundation.
- `render.mjs` — Applies smooth cubic-eased camera choreography and a minimal 3px bottom progress hairline, outputting a silent `3840x2160` 60fps H.264 MP4 and a full-frame PNG still.

## Re-running

```bash
node capture.mjs
node render.mjs
```

Outputs are written to `/tmp/04-edit-a-plugin.mp4` and `/tmp/04-edit-a-plugin-still.png` (raw footage is kept in `/tmp` and never committed).
