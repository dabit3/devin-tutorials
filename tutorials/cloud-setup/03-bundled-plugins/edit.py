#!/usr/bin/env python3
"""Cut the real take into a short silent 4K60 clip with eased camera moves.

usage: python3 edit.py raw/take.mp4 out.mp4
Source times below match raw/take.events.json from capture.mjs.
"""
import subprocess, sys, math
import numpy as np, cv2

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS, XF = 3840, 2160, 60, 0.2

# (src_start, src_end): typing -> plan ready -> leave one plugin out -> send -> Sent
SEGS = [(2.45, 6.2), (8.95, 10.4), (13.8, 16.8), (16.87, 18.37), (22.8, 26.0)]

# camera keys in output seconds: (t, cx, cy, zoom)
KEYS = [
    (0.00, 1920, 1080, 1.00),
    (0.25, 1920, 1080, 1.00),
    (1.10, 2000, 1180, 1.75),
    (3.40, 2000, 1200, 1.80),
    (4.15, 1920, 1080, 1.00),
    (4.80, 1920, 1080, 1.03),
    (5.75, 2950, 1250, 1.55),
    (7.20, 2950, 1300, 1.60),
    (8.20, 2950, 1650, 1.62),
    (8.95, 2950, 1660, 1.65),
    (9.25, 2000, 1150, 1.20),
    (9.90, 1150, 1080, 1.70),
    (12.20, 1150, 1100, 1.80),
]

def ease(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * x * (x * (x * 6 - 15) + 10)

def cam(t):
    for (t0, x0, y0, z0), (t1, x1, y1, z1) in zip(KEYS, KEYS[1:]):
        if t <= t1:
            e = ease((t - t0) / (t1 - t0))
            return x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, math.exp(math.log(z0) + (math.log(z1) - math.log(z0)) * e)
    return KEYS[-1][1:]

def frames(s, e):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(s), '-i', SRC, '-t', str(e - s), '-vf', f'fps={FPS}',
                          '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    p.wait()

def shoot(img, t):
    cx, cy, z = cam(t)
    hw, hh = W / z / 2, H / z / 2
    cx, cy = min(max(cx, hw), W - hw), min(max(cy, hh), H - hh)
    m = np.float32([[z, 0, W / 2 - z * cx], [0, z, H / 2 - z * cy]])
    return img if z == 1 else cv2.warpAffine(img, m, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', OUT],
                       stdin=subprocess.PIPE)
nx = round(XF * FPS)
total = sum(e - s for s, e in SEGS) - XF * (len(SEGS) - 1)
fade = round(0.35 * FPS)
tail, k = [], 0

def emit(img):
    global k
    out = shoot(img, k / FPS)
    left = round(total * FPS) - k
    if left < fade:
        out = (out.astype(np.float32) * max(left, 0) / fade).astype(np.uint8)
    enc.stdin.write(out.tobytes()); k += 1

for i, (s, e) in enumerate(SEGS):
    last = i == len(SEGS) - 1
    buf = []
    for j, f in enumerate(frames(s, e)):
        if j < len(tail):
            a = ease((j + 1) / (len(tail) + 1))
            f = cv2.addWeighted(tail[j], 1 - a, f, a, 0)
        if last:
            emit(f); continue
        buf.append(f)
        if len(buf) > nx:
            emit(buf.pop(0))
    tail = buf
enc.stdin.close(); enc.wait()
print('frames', k, 'seconds', k / FPS)
