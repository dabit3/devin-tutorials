#!/usr/bin/env python3
"""Cut take4.mp4 into the 07-blueprint tutorial: real-time segments + eased virtual camera. Silent, 4K60 H.264."""
import os, subprocess, sys, numpy as np, cv2

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
W, H, FPS = 3840, 2160, 60
# (source start, source end) in seconds, played at 1x; hand-tuned to takes/take4.json, retune for a new take
SEGS = [(1.6, 6.1), (54.9, 57.3), (58.9, 61.9), (65.6, 70.9)]
# camera keys on the output timeline: (t, cx, cy, crop width)
KEYS = [
    (0.0, 1920, 1080, 3840), (0.35, 1920, 1080, 3840), (2.1, 1990, 1250, 2300), (4.5, 1990, 1240, 2180),
    (4.5, 900, 830, 1900), (6.9, 900, 830, 1760),
    (7.15, 900, 830, 1760), (8.4, 2840, 900, 2000), (10.3, 2840, 1480, 2000),
    (10.8, 2740, 1541, 2200), (11.2, 2740, 1541, 2200), (12.0, 1150, 1050, 2300), (15.2, 1150, 1040, 2060),
]
FADE = 0.35

def ease(u):
    return u * u * u * (u * (u * 6 - 15) + 10)

def cam(t):
    for (t0, *a), (t1, *b) in zip(KEYS, KEYS[1:]):
        if t0 <= t <= t1 and t1 > t0:
            e = ease((t - t0) / (t1 - t0))
            return [x + (y - x) * e for x, y in zip(a, b)]
    return KEYS[-1][1:] if t > KEYS[-1][0] else KEYS[0][1:]

def frame(img, cx, cy, cw):
    ch = cw * H / W
    cx = min(max(cx, cw / 2), W - cw / 2)
    cy = min(max(cy, ch / 2), H - ch / 2)
    s = W / cw
    m = np.float32([[s, 0, W / 2 - s * cx], [0, s, H / 2 - s * cy]])
    return cv2.warpAffine(img, m, (W, H), flags=cv2.INTER_CUBIC if s > 1.001 else cv2.INTER_NEAREST)

enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', OUT],
                       stdin=subprocess.PIPE)
total = sum(b - a for a, b in SEGS)
n = 0
for a, b in SEGS:
    cnt = round((b - a) * FPS)
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(a), '-i', SRC, '-frames:v', str(cnt), '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'],
                           stdout=subprocess.PIPE)
    for _ in range(cnt):
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3: sys.exit(f'{SRC} ends before {b}s: retune SEGS to the new take')
        t = n / FPS
        img = frame(np.frombuffer(buf, np.uint8).reshape(H, W, 3), *cam(t))
        k = min(1.0, (total - t) / FADE)
        if k < 1: img = (img * max(k, 0)).astype(np.uint8)
        enc.stdin.write(img.tobytes()); n += 1
    dec.stdout.close(); dec.wait()
enc.stdin.close(); enc.wait()
print('frames', n, 'seconds', n / FPS)
