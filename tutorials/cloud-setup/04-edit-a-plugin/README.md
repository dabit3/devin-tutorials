# 04 — Edit a bundled plugin (`/cloud-setup`)

Short, silent, dark-mode 4K 60fps tutorial showing how to edit a bundled plugin in Devin Desktop `/cloud-setup`:

1. Click a bundled plugin (`local-thequantexplorer-ledger-api-claude`).
2. Click **Edit**, update its name (`cs04b-ledger-toolkit`), description, and logo URL, and click **Save**.
3. Click **+ Add** under **Skills** to add `/cs04b-release-notes`.
4. Remove `/cs04b-legacy-lint` using its trash icon.
5. Click **Done**, then **Send to Devin Cloud**.

## Files

- `capture.mjs` — Drives the real Devin Desktop UI over CDP (`http://127.0.0.1:9335`) while recording native `3840x2160` @ 60fps H.264 footage from the virtual 4K display via AVFoundation into a private `0700` directory (`~/.cache/cs04b-capture`).
- `render.mjs` — Derives timing dynamically from `cs04b-events.json`, applies smooth cubic-eased camera choreography and a minimal 3px animated bottom progress hairline, and outputs a silent `3840x2160` 60fps H.264 MP4 and full-frame PNG still.

## Re-running

```bash
node capture.mjs
node render.mjs
```

Final renders are written to `/tmp/04-edit-a-plugin.mp4` and `/tmp/04-edit-a-plugin-still.png` (raw footage is kept outside the repo and never committed).
