#!/usr/bin/env python3
"""Edit raw 4K takes of Devin Desktop into the final silent 60 fps tutorial.
Time is only compressed (speed ramps over static stretches) and the camera only
crops/zooms the real footage; no UI is drawn, moved or composited."""
import subprocess, sys, numpy as np, cv2, os
RAW = os.path.expanduser(sys.argv[1] if len(sys.argv) > 1 else '~/cs09raw')
OUT = sys.argv[2] if len(sys.argv) > 2 else 'cs09-after-you-send.mp4'
W, H, FPS, S = 3840, 2160, 60, 0.9          # canvas, fps, resting scale of the window on the canvas

# (take, src_in, src_out, speed) -- take2: send memory -> Open -> run page -> Back -> list; take3: click run -> scroll
SEGS = [('take2', 1.6, 5.4, 1), ('take2', 5.4, 7.8, 12), ('take2', 7.8, 11.2, 1), ('take2', 11.2, 19.6, 16),
        ('take2', 19.6, 22.4, 1), ('take2', 22.4, 30.2, 16), ('take2', 30.2, 31.6, 1),
        ('take3', 1.7, 3.2, 1), ('take3', 3.2, 4.85, 8), ('take3', 4.85, 8.6, 1)]
starts, acc = [], 0.0
for s in SEGS: starts.append(acc); acc += (s[2] - s[1]) / s[3]
DUR = acc
def T(take, t):  # output time of a source moment
    for (k, a, b, sp), st in zip(SEGS, starts):
        if k == take and a <= t <= b: return st + (t - a) / sp
    raise ValueError((take, t))

# camera keyframes: (output time, zoom, centre x, centre y) in source pixels
CARDS, RUN_CARD, MID = (1181, 950), (1181, 1180), (1920, 1080)
K = [(0, 1.94, *CARDS), (T('take2', 2.0), 1.94, *CARDS), (T('take2', 2.9), 1.0, *MID), (T('take2', 3.6), 1.0, *MID),
     (T('take2', 4.5), 1.94, *CARDS), (T('take2', 5.4), 1.94, *CARDS), (T('take2', 8.6), 1.8, *RUN_CARD),
     (T('take2', 9.8), 1.8, *RUN_CARD), (T('take2', 10.4), 1.12, 1960, 1180), (T('take2', 11.2), 1.55, 1900, 1240),
     (T('take2', 19.9), 1.55, 1820, 1180), (T('take2', 20.9), 1.35, 1650, 1050), (T('take2', 21.5), 1.35, 1650, 1050),
     (T('take2', 22.4), 1.6, 2006, 968), (T('take2', 31.6), 1.6, 2006, 968), (T('take3', 2.45), 1.6, 2006, 968),
     (T('take3', 3.2), 1.15, 1990, 1200), (T('take3', 5.9), 1.2, 1990, 1150), (T('take3', 6.9), 1.4, 1990, 1060),
     (DUR, 1.5, 1990, 1060)]
ease = lambda u: 4*u**3 if u < .5 else 1 - (-2*u + 2)**3 / 2
def cam(t):
    for a, b in zip(K, K[1:]):
        if a[0] <= t <= b[0]:
            u = ease((t - a[0]) / max(b[0] - a[0], 1e-6))
            return [a[i] + (b[i] - a[i]) * u for i in (1, 2, 3)]
    return K[-1][1:]

yy, xx = np.mgrid[0:H, 0:W]
bg = (np.clip(13 - np.hypot((xx - W/2) / W, (yy + H*.2) / H) * 9, 6, 13)[..., None] * [1, 1, 1.15]).astype(np.float32)
mask = np.zeros((H, W), np.float32); r = 46
cv2.rectangle(mask, (r, 0), (W - r, H), 1, -1); cv2.rectangle(mask, (0, r), (W, H - r), 1, -1)
for c in [(r, r), (W - r, r), (r, H - r), (W - r, H - r)]: cv2.circle(mask, c, r, 1, -1, cv2.LINE_AA)
shadow = cv2.GaussianBlur(cv2.copyMakeBorder(mask, 0, 0, 0, 0, cv2.BORDER_CONSTANT), (0, 0), 60) * .75

def render(frame, t):
    z, cx, cy = cam(t); k = z * S
    if k >= 1:  # keep the crop inside the footage when zoomed past full-bleed
        hw, hh = W / 2 / k, H / 2 / k; cx = min(max(cx, hw), W - hw); cy = min(max(cy, hh), H - hh)
    M = np.float32([[k, 0, W/2 - k*cx], [0, k, H/2 - k*cy]])
    img = cv2.warpAffine(frame, M, (W, H), flags=cv2.INTER_CUBIC).astype(np.float32)
    if k >= 1.0: out = img
    else:
        m = cv2.warpAffine(mask, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
        sh = cv2.warpAffine(shadow, M + np.float32([[0, 0, 0], [0, 0, 24]]), (W, H))[..., None]
        out = bg * (1 - sh) * (1 - m) + img * m
    fade = min(1, (DUR - t) / 0.45)
    return np.clip(out * ease(max(fade, 0)), 0, 255).astype(np.uint8)

enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                        '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
n = 0
for (take, a, b, sp), st in zip(SEGS, starts):
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{a}', '-i', f'{RAW}/{take}.mov', '-t', f'{b - a + 0.1}',
                            '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    idx, frame = -1, None
    while True:
        t = n / FPS
        if t >= st + (b - a) / sp - 1e-9: break
        want = round((t - st) * sp * FPS)
        while idx < want:
            buf = dec.stdout.read(W * H * 3)
            if len(buf) < W * H * 3: break
            frame = np.frombuffer(buf, np.uint8).reshape(H, W, 3); idx += 1
        enc.stdin.write(render(frame, t).tobytes()); n += 1
    dec.kill()
enc.stdin.close(); enc.wait()
print(f'{n} frames, {n / FPS:.2f}s -> {OUT}')
