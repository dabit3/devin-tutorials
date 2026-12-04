"""Edit one real take into the final cut: the untouched full frame (no crop, zoom or pan),
a speed map that trims the waits, and a small end mark.

usage: python3 cs02-edit.py take.mp4 out.mp4
"""
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 3840, 2160, 60
# output time -> source time (piecewise linear): 0.32x while the scan line is up, hard-fast
# skips through the clicks, 1x everywhere else. One fixed full frame, no crop or zoom.
TIME = [(0.0, 10.10), (1.0, 10.37), (2.6, 11.87), (3.0, 12.57), (4.6, 14.17), (6.4, 15.97),
        (6.9, 17.25), (10.4, 20.75)]
DUR = TIME[-1][0]
SRC_START = TIME[0][1]
TEXT = "Read-only until you send."

def ease(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * u * (u * (u * 6 - 15) + 10)

def lin(keys, t):
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if t <= b:
            return x + (y - x) * (t - a) / (b - a)
    return keys[-1][1]

def end_mark():
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 60)
    x0, y0, x1, y1 = d.textbbox((0, 0), TEXT, font=f)
    d.text(((W - (x1 - x0)) / 2, H / 2 - (y1 - y0) / 2), TEXT, font=f, fill=(236, 236, 236, 255))
    a = np.asarray(img).astype(np.float32)
    return a[..., 2::-1], a[..., 3:] / 255.0  # BGR, alpha

text_bgr, text_a = end_mark()
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(SRC_START), "-i", SRC, "-vf", f"fps={FPS}",
                        "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                        "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "15",
                        "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", "-an", OUT],
                       stdin=subprocess.PIPE)
fb, idx, frame = W * H * 3, -1, None
for n in range(int(round(DUR * FPS))):
    t = n / FPS
    want = int(round((lin(TIME, t) - SRC_START) * FPS))
    while idx < want:
        buf = dec.stdout.read(fb)
        if len(buf) < fb:
            sys.exit(f"take ends before source time {lin(TIME, t):.2f}s; adjust TIME")
        frame, idx = np.frombuffer(buf, np.uint8).reshape(H, W, 3), idx + 1
    out = frame
    dim = 1 - 0.80 * ease((t - 9.0) / 0.8)
    ta = ease((t - 9.3) / 0.6)
    if dim < 1 or ta > 0:
        o = out.astype(np.float32) * dim
        if ta > 0:
            a = text_a * ta
            o = o * (1 - a) + text_bgr * a
        out = np.clip(o, 0, 255).astype(np.uint8)
    enc.stdin.write(out.tobytes())
enc.stdin.close(); enc.wait(); dec.kill()
