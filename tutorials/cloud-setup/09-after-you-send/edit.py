#!/usr/bin/env python3
# Hard cuts between fixed full-frame shots: each take is only trimmed and sped up (no zoom, crop or pan),
# then a short fade out. usage: python3 edit.py RAW_DIR OUT.mp4
import subprocess, sys
raw, out = sys.argv[1], sys.argv[2]
TAKES = ["term", "desk", "web", "env", "env2"]
MARK = {k: float(v) + 0.3 for k, v in (l.split() for l in open(f"{raw}/web.marks"))}  # capture.sh: page ready
SEGS = [  # (take, start, end, speed)
    ("term", 1.7, 5.1, 1.5), ("term", 5.1, 7.6, 1),  # Ghostty: the local setup that gets sent
    ("desk", 1.5, 3.9, 1), ("desk", 3.9, 6.4, 1), ("desk", 6.4, 8.8, 3), ("desk", 8.8, 11.4, 1),  # run page
    ("web", 0.6, 3.4, 1),     # Customize > Plugins: cs09-payments-kit
    ("web", MARK["secrets"], MARK["secrets"] + 3, 1),   # Settings > Secrets: CS09_WEBHOOK_SECRET
    ("web", MARK["memory"], MARK["memory"] + 3, 1),   # Customize > Memory: cs09-release-checklist
    ("env", 5.0, 7.5, 1),     # Blueprint: Building snapshot
    ("env2", 0.3, 4.6, 1),    # Blueprint: Last built
]
dur = sum((b - a) / k for _, a, b, k in SEGS)
parts = [f"[{TAKES.index(t)}:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{k},fps=60[s{i}]" for i, (t, a, b, k) in enumerate(SEGS)]
fc = ";".join(parts) + ";" + "".join(f"[s{i}]" for i in range(len(SEGS))) + \
     f"concat=n={len(SEGS)}:v=1:a=0,fade=t=out:st={dur - 0.4:.3f}:d=0.4,format=yuv420p[v]"
ins = [x for t in TAKES for x in ("-i", f"{raw}/{t}.mov")]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *ins, "-filter_complex", fc,
                "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-r", "60",
                "-movflags", "+faststart", out], check=True)
print(f"{out}: {dur:.2f} s")
