#!/usr/bin/env python3
"""Cut the raw 4K take into the final silent ~17 s video.

Only time is edited (waiting removed or sped up) plus one smooth camera
(crop-zoom) path. Every pixel is the recorded Devin Desktop UI.
SEGS and KEYS are source times from this take's capture/events.log; retime
them for a new take.
usage: python3 edit.py take.mkv out.mp4
"""
import os, subprocess, sys, tempfile

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 3840, 2160, 60

# (source start, source end, speed). Gaps between segments are static frames.
SEGS = [
    (2.65, 4.85, 1.0),   # type /cloud-setup
    (12.45, 13.05, 1.0), # send
    (13.40, 14.55, 1.0), # cards + side panel
    (26.93, 27.53, 1.0), # Bundled plugins: Send to Devin Cloud
    (27.53, 32.33, 6.0), # sending
    (32.33, 33.53, 1.0), # Sent + Cloud setup run card
    (42.10, 46.40, 2.0), # Secrets: pick fake secrets, send
    (46.40, 49.40, 4.0),
    (49.40, 50.20, 1.0),
    (60.00, 63.30, 2.0), # Memory: pick notes, send
    (63.30, 64.30, 2.0),
    (64.30, 65.10, 1.0),
    (74.30, 75.50, 1.0), # Blueprint draft: Send to Devin Cloud
    (75.50, 77.60, 3.0), # sending
    (77.60, 79.30, 1.0), # every card Sent; hold on the run card
]

def out_time(t):
    """Map a source time to output time."""
    acc = 0.0
    for a, b, k in SEGS:
        if t <= a: return acc
        if t <= b: return acc + (t - a) / k
        acc += (b - a) / k
    return acc

TOTAL = out_time(1e9)

# Camera keyframes: (source time, center x, center y, zoom), eased with smoothstep.
# Zoom only moves onto things already on screen.
KEYS = [
    (2.65, 1988, 962, 1.90),   # composer only (keeps the Home rows below it out of frame)
    (4.85, 1988, 962, 1.92),
    (13.05, 1988, 962, 1.92),
    (13.40, 1988, 962, 1.92),
    (14.10, 1920, 1080, 1.00), # whole app once the session opens
    (33.53, 1920, 1080, 1.04),
    (50.20, 1920, 1080, 1.00),
    (65.10, 1920, 1080, 1.04),
    (77.70, 1920, 1080, 1.00),
    (78.60, 1160, 1050, 1.80), # cards + Sent run card, after Blueprint shows Sent
    (79.30, 1160, 1040, 1.86),
]
K = [(round(out_time(t) * FPS), x, y, 1 / z) for t, x, y, z in KEYS]

def expr(i):  # i: 1=cx 2=cy 3=s(=1/zoom), piecewise smoothstep in output frame `on`
    e = f"{K[-1][i]}"
    for (fa, *va), (fb, *vb) in reversed(list(zip(K, K[1:]))):
        a, b = va[i - 1], vb[i - 1]
        if fb == fa or a == b:
            seg = f"{a}"
        else:
            p = f"clip((on-{fa})/{fb - fa},0,1)"
            seg = f"({a}+({b - a})*{p}*{p}*(3-2*{p}))"
        e = f"if(lt(on,{fb}),{seg},{e})"
    return e

cx, cy, s = expr(1), expr(2), expr(3)
L, R = f"({cx}-{W/2}*{s})", f"({cx}+{W/2}*{s})"
T, B = f"({cy}-{H/2}*{s})", f"({cy}+{H/2}*{s})"
persp = (f"perspective=x0='{L}':y0='{T}':x1='{R}':y1='{T}':x2='{L}':y2='{B}':x3='{R}':y3='{B}'"
         ":interpolation=cubic:eval=frame")

tmp = tempfile.mkdtemp(prefix="cs01-")
parts = []
for n, (a, b, k) in enumerate(SEGS):
    p = os.path.join(tmp, f"{n:02d}.mkv")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a}", "-t", f"{b - a}", "-i", SRC, "-an",
                    "-vf", f"setpts=(PTS-STARTPTS)/{k},fps={FPS}", "-c:v", "libx264", "-preset", "fast",
                    "-crf", "8", "-pix_fmt", "yuv420p", p], check=True)
    parts.append(p)
lst = os.path.join(tmp, "list.txt")
open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))

vf = f"fps={FPS},{persp},fade=out:st={TOTAL - 0.45:.3f}:d=0.45,format=yuv420p"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-an", "-sn",
                "-vf", vf, "-r", str(FPS), "-c:v", "libx264", "-preset", "slow", "-crf", "15",
                "-profile:v", "high", "-movflags", "+faststart", "-t", f"{TOTAL:.3f}", OUT], check=True)
for p in parts: os.remove(p)
print(f"{OUT}: {TOTAL:.2f}s")
