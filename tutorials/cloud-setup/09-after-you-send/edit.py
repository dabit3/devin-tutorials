#!/usr/bin/env python3
# One fixed full-frame shot: the take is only trimmed and sped up (no zoom, crop or pan), then a short fade out.
# usage: python3 edit.py RAW_DIR OUT.mp4
import subprocess, sys
raw, out = sys.argv[1], sys.argv[2]
# (start s, end s, speed) in take.mov
SEGS = [(1.3, 5.3, 1), (5.3, 7.0, 6), (7.0, 9.2, 1), (9.2, 11.4, 4), (11.4, 14.8, 1),
        (14.8, 16.9, 4), (16.9, 20.6, 1)]
dur = sum((b - a) / k for a, b, k in SEGS)
parts = [f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{k},fps=60[s{i}]" for i, (a, b, k) in enumerate(SEGS)]
fc = ";".join(parts) + ";" + "".join(f"[s{i}]" for i in range(len(SEGS))) + \
     f"concat=n={len(SEGS)}:v=1:a=0,fade=t=out:st={dur - 0.4:.3f}:d=0.4,format=yuv420p[v]"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{raw}/take.mov", "-filter_complex", fc,
                "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-r", "60",
                "-movflags", "+faststart", out], check=True)
print(f"{out}: {dur:.2f} s")
