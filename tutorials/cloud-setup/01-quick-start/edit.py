#!/usr/bin/env python3
"""Cut the three raw 4K takes into the final silent ~20 s video: four fixed full-screen shots.

1. Ghostty (capture/local.mkv): the local setup, repo origin, skill and rules, MCP, .env masked.
2. Devin Desktop (capture/take.mkv): /cloud-setup, then Send to Devin Cloud on each card.
3. and 4. Devin web app (capture/web.mkv): the Cloud setup run, then the plugin, secrets and
   Blueprint setup steps in Devin Cloud.
Each shot is one fixed full frame: no crop, zoom or pan. Only time is edited (hard cuts,
waiting sped up). Every pixel is recorded UI. SEGS are source times from these takes;
retime them for new takes.
usage: python3 edit.py capture/local.mkv capture/take.mkv capture/web.mkv out.mp4
"""
import os, subprocess, sys, tempfile

LOCAL, DESK, WEB, OUT = sys.argv[1:5]
FPS = 60

# (source, start, end, speed). Hard cuts between segments.
SEGS = [
    (LOCAL, 0.80, 5.30, 2.0),    # origin, skill + rules, MCP, .env masked: typing sped up
    (LOCAL, 5.30, 7.00, 1.0),    # the whole local setup on screen
    (DESK, 6.70, 7.50, 1.0),     # /cloud-setup scans the local setup
    (DESK, 53.60, 55.00, 1.0),   # Bundled plugins all selected: Send to Devin Cloud
    (DESK, 78.80, 80.30, 1.0),   # Secrets selected: Send to Devin Cloud
    (DESK, 99.60, 100.50, 1.0),  # Blueprint draft: Send to Devin Cloud
    (DESK, 108.20, 109.60, 1.0), # every card Sent, Cloud setup run Sent
    (WEB, 1.70, 5.30, 1.0),      # Cloud setup run: Ready; plugins and secrets Created
    (WEB, 12.40, 14.40, 1.0),    # plugin: MCP, skill, rules
    (WEB, 21.70, 23.70, 1.0),    # secrets: names only, values hidden
    (WEB, 32.10, 34.10, 1.0),    # repo Blueprint: its environment.yaml setup steps
]
TOTAL = sum((b - a) / k for _, a, b, k in SEGS)

tmp = tempfile.mkdtemp(prefix="cs01-")
parts = []
for n, (src, a, b, k) in enumerate(SEGS):
    p = os.path.join(tmp, f"{n:02d}.mkv")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a}", "-t", f"{b - a}", "-i", src, "-an",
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
