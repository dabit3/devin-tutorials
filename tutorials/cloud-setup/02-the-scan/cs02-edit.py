"""Edit the real takes into the final cut: untouched full frames (no crop, zoom or pan), hard cuts,
speed changes that trim the waits, and a small end mark.

usage: python3 cs02-edit.py terminal.mp4 web-plugins-before.mp4 web-secrets-before.mp4 desktop.mp4 web-plugins-after.mp4 web-secrets-after.mp4 out.mp4
"""
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TERM, WEBP0, WEBS0, DESK, WEBP, WEBS, OUT = sys.argv[1:8]
W, H, FPS = 3840, 2160, 60
# (take, source in, source out, speed). Each row is one fixed full-frame shot; rows meet at hard cuts.
CUTS = [
    (TERM, 2.50, 8.40, 1.3),      # Ghostty: the local rules, skills, subagent, MCP and .env (values masked)
    (WEBP0, 10.80, 12.80, 1.0),   # Devin Cloud plugins: no cs02c-ledger plugin yet
    (WEBS0, 10.53, 12.53, 1.0),   # Devin Cloud secrets (Myself): no CS02C_STRIPE_KEY yet
    (DESK, 5.62, 5.80, 0.25),     # /cloud-setup: the scan
    (DESK, 5.80, 7.00, 1.0),      # the plan: Bundled plugins, Secrets
    (DESK, 7.00, 7.75, 3.0),      # click
    (DESK, 7.75, 12.00, 1.0),     # one plugin per local agent
    (DESK, 12.00, 13.95, 1.0),    # clear Copilot, Send to Devin Cloud with 4 selected
    (DESK, 13.95, 15.40, 1.0),    # Secrets: names only, values redacted
    (DESK, 15.40, 17.45, 1.0),    # select one, Send to Devin Cloud
    (DESK, 19.40, 25.40, 6.0),    # sending
    (DESK, 25.40, 28.40, 3.0),
    (DESK, 28.40, 30.00, 1.0),    # both cards Sent
    (WEBP, 10.64, 12.84, 1.0),    # same page: the 4 plugins are now in Devin Cloud
    (WEBS, 10.71, 13.31, 1.0),    # and the one selected secret
]
TEXT = "Read-only until you send."
MARK_AT = 1.6  # seconds before the end

def ease(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * u * (u * (u * 6 - 15) + 10)

def end_mark():
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 60)
    x0, y0, x1, y1 = d.textbbox((0, 0), TEXT, font=f)
    d.text(((W - (x1 - x0)) / 2, H / 2 - (y1 - y0) / 2), TEXT, font=f, fill=(236, 236, 236, 255))
    a = np.asarray(img).astype(np.float32)
    return a[..., 2::-1], a[..., 3:] / 255.0  # BGR, alpha

def frames(src, t0, t1, speed):
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{t0:.3f}", "-i", src, "-t", f"{t1 - t0 + 0.1:.3f}",
                            "-vf", f"fps={FPS}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
    fb, idx, frame = W * H * 3, -1, None
    for n in range(int(round((t1 - t0) / speed * FPS))):
        want = int(n * speed)
        while idx < want:
            buf = dec.stdout.read(fb)
            if len(buf) < fb:
                sys.exit(f"{src} ends before {t0 + want / FPS:.2f}s; adjust CUTS")
            frame, idx = np.frombuffer(buf, np.uint8).reshape(H, W, 3), idx + 1
        yield frame
    dec.kill()

total = sum(round((b - a) / s * FPS) for _, a, b, s in CUTS)
text_bgr, text_a = end_mark()
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                        "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "15",
                        "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", "-an", OUT],
                       stdin=subprocess.PIPE)
n = 0
for cut in CUTS:
    for out in frames(*cut):
        u = (n - total + MARK_AT * FPS) / FPS
        if u > 0:
            ta = ease((u - 0.3) / 0.6)
            o = out.astype(np.float32) * (1 - 0.80 * ease(u / 0.8))
            o = o * (1 - text_a * ta) + text_bgr * text_a * ta
            out = np.clip(o, 0, 255).astype(np.uint8)
        enc.stdin.write(out.tobytes())
        n += 1
enc.stdin.close(); enc.wait()
print(f"{n} frames, {n / FPS:.2f}s")
