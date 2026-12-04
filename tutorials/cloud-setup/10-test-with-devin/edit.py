#!/usr/bin/env python3
"""Cut the raw take into the final silent 4K60 MP4.

usage: python3 edit.py RAW.mp4 OUT.mp4 [STILL.png]
The raw take is a single 3840x2160 60 fps recording made by capture.sh.
Only time (speed ramps) and an eased crop camera are applied; nothing is drawn.
"""
import subprocess, sys
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator

RAW, OUT = sys.argv[1], sys.argv[2]
STILL = sys.argv[3] if len(sys.argv) > 3 else None
W, H, FPS = 3840, 2160, 60

# (output s, source s): monotone cubic -> smooth speed changes
TIME = [(0.0, 1.8), (2.8, 4.6), (4.6, 9.0), (6.45, 31.4), (9.65, 35.3), (11.7, 37.4)]
# (output s, centre x, centre y, zoom) in normalised frame coordinates
CAM = [
    (0.00, 0.375, 0.630, 3.00),  # only the Sent run card: Open, Test with Devin
    (1.70, 0.340, 0.630, 3.40),
    (2.25, 0.340, 0.630, 3.40),  # held through the click until the new session is on screen
    (3.25, 0.600, 0.330, 1.60),  # the new cloud session's task
    (4.50, 0.600, 0.330, 1.60),
    (6.20, 0.500, 0.500, 1.00),  # speed through the work
    (8.40, 0.520, 0.470, 1.12),  # the report
    (11.7, 0.550, 0.500, 1.20),
]
# Until the click opens the new session (source 3.83 s), keep the view below the lines above the card.
CARD_PAGE_END, CARD_TOP = 3.9, 0.455
FADE = 0.45

tmap = PchipInterpolator([a for a, _ in TIME], [b for _, b in TIME])
ease = lambda u: u * u * u * (u * (u * 6 - 15) + 10)


def cam(t):
    for (t0, *a), (t1, *b) in zip(CAM, CAM[1:]):
        if t <= t1:
            u = ease(min(max((t - t0) / (t1 - t0), 0), 1))
            return [p + (q - p) * u for p, q in zip(a, b)]
    return CAM[-1][1:]


dur = TIME[-1][0]
n_out = int(round(dur * FPS))
dec = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", RAW, "-f", "rawvideo",
                        "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, bufsize=W * H * 3)
enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
                        "-preset", "medium", "-crf", "16", "-profile:v", "high", "-pix_fmt", "yuv420p",
                        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                        "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
src_i, frame = -1, None
for i in range(n_out):
    t = i / FPS
    want = int(round(float(tmap(t)) * FPS))
    while src_i < want:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        frame, src_i = buf, src_i + 1
    cx, cy, z = cam(t)
    if float(tmap(t)) < CARD_PAGE_END:
        assert cy - 0.5 / z >= CARD_TOP, (t, cy, z)
    vw, vh = W / z, H / z
    x0 = min(max(cx * W - vw / 2, 0), W - vw)
    y0 = min(max(cy * H - vh / 2, 0), H - vh)
    im = Image.frombuffer("RGB", (W, H), frame, "raw", "RGB", 0, 1)
    if z != 1:
        im = im.resize((W, H), Image.LANCZOS, box=(x0, y0, x0 + vw, y0 + vh))
    k = min(1.0, (dur - t) / FADE)
    if k < 1:
        im = Image.fromarray((np.asarray(im, np.float32) * ease(max(k, 0))).astype(np.uint8))
    if STILL and i == int(9.6 * FPS):
        im.save(STILL)
    enc.stdin.write(im.tobytes())
enc.stdin.close(); enc.wait(); dec.kill()
print(OUT, n_out, "frames")
