#!/usr/bin/env python3
"""Cut the raw 4K take into the final silent ~17 s video.

One fixed full frame for the whole video: no crop, zoom or pan. Only time is
edited (hard cuts, waiting sped up). Every pixel is the recorded Devin Desktop UI.
SEGS are source times from this take; retime them for a new take.
usage: python3 edit.py take.mkv out.mp4
"""
import os, subprocess, sys, tempfile

SRC, OUT = sys.argv[1], sys.argv[2]
FPS = 60

# (source start, source end, speed). Hard cuts between segments.
SEGS = [
    (8.30, 10.20, 1.0),   # session opens on /cloud-setup; cards + Bundled plugins panel
    (56.80, 61.40, 4.0),  # Send to Devin Cloud: sending
    (61.40, 62.20, 1.0),  # Sent + Cloud setup run card
    (79.60, 83.50, 1.5),  # Secrets: pick the fake secrets, send
    (83.50, 85.00, 2.0),
    (85.00, 85.60, 1.0),
    (103.50, 106.60, 1.5), # Memory: pick notes, send
    (106.60, 108.20, 2.0),
    (108.20, 108.80, 1.0),
    (120.60, 121.50, 1.0), # Blueprint draft: Send to Devin Cloud
    (121.50, 123.30, 1.5), # sending
    (123.30, 125.30, 1.0), # every card Sent; hold on the run card
]
TOTAL = sum((b - a) / k for a, b, k in SEGS)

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

vf = f"fps={FPS},fade=out:st={TOTAL - 0.45:.3f}:d=0.45,format=yuv420p"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-an", "-sn",
                "-vf", vf, "-r", str(FPS), "-c:v", "libx264", "-preset", "slow", "-crf", "15",
                "-profile:v", "high", "-movflags", "+faststart", "-t", f"{TOTAL:.3f}", OUT], check=True)
for p in parts: os.remove(p)
print(f"{OUT}: {TOTAL:.2f}s")
