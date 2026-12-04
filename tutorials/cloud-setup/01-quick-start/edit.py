#!/usr/bin/env python3
"""Cut the three raw 4K takes into the final silent ~37 s video.

Part 0 is the Ghostty take (capture/local.mkv): the local setup that gets sent.
Part 1 is the Devin Desktop take (capture/take.mkv): /cloud-setup, then Send to
Devin Cloud on each card. Part 2 is the web take (capture/web.mkv): the same
items in app.devin.ai. Each shot is one fixed full frame: no crop, zoom or pan.
Only time is edited (hard cuts, waiting sped up). Every pixel is recorded UI.
SEGS are source times from these takes; retime them for new takes.
usage: python3 edit.py capture/local.mkv capture/take.mkv capture/web.mkv out.mp4
"""
import os, subprocess, sys, tempfile

LOCAL, DESK, WEB, OUT = sys.argv[1:5]
FPS = 60

# (source, start, end, speed). Hard cuts between segments.
SEGS = [
    (LOCAL, 0.60, 7.50, 2.3),    # repo, agent files, MCPs, secrets masked, memory: typing sped up
    (LOCAL, 8.50, 10.00, 1.0),   # the whole local setup on screen
    (DESK, 7.40, 9.30, 1.0),     # session opens on /cloud-setup; cards + Bundled plugins panel
    (DESK, 55.00, 58.60, 4.0),   # Send to Devin Cloud: sending
    (DESK, 58.60, 59.40, 1.0),   # Sent + Cloud setup run card
    (DESK, 76.50, 80.40, 1.5),   # Secrets: pick the fake secrets, send
    (DESK, 80.40, 81.90, 2.0),
    (DESK, 81.90, 82.50, 1.0),
    (DESK, 100.20, 103.60, 1.5), # Memory: pick notes, send
    (DESK, 103.60, 105.20, 2.0),
    (DESK, 105.20, 105.80, 1.0),
    (DESK, 117.30, 118.20, 1.0), # Blueprint draft: Send to Devin Cloud
    (DESK, 118.20, 120.00, 1.5), # sending
    (DESK, 128.00, 129.50, 1.0), # every card Sent
    (WEB, 1.00, 4.20, 1.0),      # Cloud setup run: plugins and secrets Created
    (WEB, 5.20, 8.00, 1.0),      # memory Created, Blueprint building
    (WEB, 20.20, 23.50, 1.0),    # plugin: MCPs, skills, rules
    (WEB, 30.00, 32.60, 1.0),    # secrets: names only, values hidden
    (WEB, 40.60, 43.60, 1.0),    # imported memory note
    (WEB, 50.90, 53.40, 1.0),    # repo Blueprint: building snapshot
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
