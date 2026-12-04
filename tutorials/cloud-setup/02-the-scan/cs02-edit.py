"""Edit one real take into the final cut: eased camera moves (crop + scale) over the
untouched footage, one speed ramp on the scan line, and a small end mark.

usage: python3 cs02-edit.py take.mp4 out.mp4
"""
import subprocess, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 3840, 2160, 60
U = W / 1024  # keyframes below are in a 1024x576 reference frame

# output time -> source time (piecewise linear; 0.5x while the scan line is up)
TIME = [(0.0, 6.2), (1.9, 8.1), (2.15, 8.35), (2.9, 8.72), (6.0, 11.82), (8.9, 14.72), (10.6, 16.42)]
# output time, centre x, centre y, zoom
CAM = [
    (0.0, 533, 250, 1.58),   # composer, framed above the rows below it
    (2.0, 533, 254, 1.62),
    (2.8, 300, 170, 1.75),   # "Scanning your local setup..."
    (3.9, 300, 215, 1.70),   # cards in the chat
    (4.9, 704, 320, 1.60),   # one plugin per local agent
    (5.8, 790, 445, 2.00),   # Send to Devin Cloud
    (7.1, 704, 300, 1.60),   # secrets: names only, values redacted
    (8.8, 704, 310, 1.68),
    (9.9, 512, 288, 1.00),   # pull back for the end mark
    (10.6, 512, 288, 1.00),
]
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

def cam(t):
    for k0, k1 in zip(CAM, CAM[1:]):
        if t <= k1[0]:
            e = ease((t - k0[0]) / (k1[0] - k0[0]))
            cx = k0[1] + (k1[1] - k0[1]) * e
            cy = k0[2] + (k1[2] - k0[2]) * e
            z = np.exp(np.log(k0[3]) + (np.log(k1[3]) - np.log(k0[3])) * e)
            return cx, cy, z
    return CAM[-1][1:]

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
    cx, cy, z = cam(t)
    cw, ch = W / z, H / z
    x0 = min(max(cx * U - cw / 2, 0), W - cw)
    y0 = min(max(cy * U - ch / 2, 0), H - ch)
    M = np.float32([[z, 0, -x0 * z], [0, z, -y0 * z]])
    out = cv2.warpAffine(frame, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    dim = 1 - 0.80 * ease((t - 9.2) / 0.8)
    ta = ease((t - 9.5) / 0.6)
    if dim < 1 or ta > 0:
        o = out.astype(np.float32) * dim
        if ta > 0:
            a = text_a * ta
            o = o * (1 - a) + text_bgr * a
        out = np.clip(o, 0, 255).astype(np.uint8)
    enc.stdin.write(out.tobytes())
enc.stdin.close(); enc.wait(); dec.kill()
