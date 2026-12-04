"""Cut raw.mp4 (real 4K capture from take.mjs) into the final silent 4K60 tutorial.

Only retimes and moves a virtual camera over the untouched capture; the one overlay is a
soft ring at each real click point, drawn after the element is on screen.
"""
import json, subprocess, sys
import numpy as np, cv2

SRC, OUT = 'raw.mp4', sys.argv[1] if len(sys.argv) > 1 else 'cs06-memory.mp4'
W, H, FPS, S = 3840, 2160, 60, 2.4          # output size, fps, CSS px -> capture px
OFFSET = -0.13                               # events clock -> raw.mp4 time, measured by calib.py
ev = json.load(open('events.json'))
for v in ev.values(): v['t'] += OFFSET
T = {k: v['t'] for k, v in ev.items()}

# (src_start, src_end, speed): cut the waits, keep every real UI state in order
segs = [(1.25, T['enter'], 1.25), (T['enter'], T['panel'], 3.0), (T['panel'], T['send'] + 0.1, 1.0),
        (T['send'] + 0.1, T['result'], 3.0), (T['result'], T['result'] + 2.7, 1.0)]
out_len = sum((b - a) / s for a, b, s in segs)

def src_time(t):
    for a, b, s in segs:
        d = (b - a) / s
        if t < d: return a + t * s
        t -= d
    return segs[-1][1]

# camera keys in source time: (t, cx, cy, zoom) in CSS px of the 1600x900 window
cam = [(1.25, 823, 452, 1.55), (T['enter'], 823, 452, 1.66), (T['panel'] + 0.05, 823, 452, 1.66),
       (T['panel'] + 0.85, 1240, 272, 2.1), (T['pick3'] + 0.15, 1246, 282, 2.2),
       (T['send'] - 0.45, 1048, 590, 1.45), (T['send'] + 0.02, 1048, 590, 1.45),
       (T['send'] + 0.9, 475, 282, 2.0), (T['result'] + 2.7, 475, 282, 2.18)]

def ease(x): return x * x * x * (x * (6 * x - 15) + 10)

def camera(ts):
    if ts <= cam[0][0]: return cam[0][1:]
    for (a, *p), (b, *q) in zip(cam, cam[1:]):
        if ts <= b:
            u = ease((ts - a) / (b - a))
            cx, cy = (p[i] + (q[i] - p[i]) * u for i in (0, 1))
            return cx, cy, float(np.exp(np.log(p[2]) + (np.log(q[2]) - np.log(p[2])) * u))
    return cam[-1][1:]

# the panel closes the instant Send is pressed, so its ring is a short press that ends on the click
clicks = [(ev[k]['t'], 0.5, *ev[k]['at'][:2]) for k in ('pick1', 'pick2', 'pick3')]
clicks.append((ev['send']['t'] - 0.26, 0.26, *ev['send']['at'][:2]))

dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SRC, '-vf', f'fps={FPS}', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', OUT], stdin=subprocess.PIPE)
idx, frame = -1, None
n = int(round(out_len * FPS))
for k in range(n):
    t = k / FPS
    ts = src_time(t)
    want = int(round(ts * FPS))
    while idx < want:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3: break
        frame, idx = np.frombuffer(buf, np.uint8).reshape(H, W, 3), idx + 1
    cx, cy, z = camera(ts)
    hw, hh = 800 / z, 450 / z
    cx, cy = min(max(cx, hw), 1600 - hw), min(max(cy, hh), 900 - hh)
    sc = z                                   # capture px -> output px is exactly the zoom
    M = np.float32([[sc, 0, W / 2 - cx * S * sc], [0, sc, H / 2 - cy * S * sc]])
    img = cv2.warpAffine(frame, M, (W, H), flags=cv2.INTER_CUBIC if z > 1 else cv2.INTER_AREA)
    for ct, dur, x, y in clicks:                  # soft ring at the real click point
        a = (ts - ct) / dur
        if 0 <= a <= 1:
            ov = img.copy()
            px, py = (int(round(((x - cx) * S * sc) + W / 2)), int(round(((y - cy) * S * sc) + H / 2)))
            r = int((12 + 22 * ease(a)) * S * sc / 2.4)
            cv2.circle(ov, (px, py), r, (255, 255, 255), max(2, int(2.2 * sc)), cv2.LINE_AA)
            img = cv2.addWeighted(ov, 0.55 * (1 - a), img, 1 - 0.55 * (1 - a), 0)
    fade = min(1.0, (out_len - t) / 0.45)
    if fade < 1: img = (img * ease(max(fade, 0))).astype(np.uint8)
    enc.stdin.write(img.tobytes())
enc.stdin.close(); enc.wait(); dec.kill()
print(f'{OUT}: {n} frames, {out_len:.2f}s')
