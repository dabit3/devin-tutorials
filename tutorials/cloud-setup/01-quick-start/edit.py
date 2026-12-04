#!/usr/bin/env python3
"""
Cut the raw 4K takes into the final silent video: fixed full-screen shots, hard cuts.

1. Ghostty (capture/local.mkv): the local setup, repo origin, skill and rules, MCP, .env masked.
2. Devin Desktop (capture/take.mkv, take_b.mkv): /cloud-setup, then the cursor clicks Send to Devin
   Cloud on Bundled plugins, Secrets and Blueprint, ending with every card Sent.
3. Devin web app (capture/web.mkv): the Cloud setup run, the plugin, the secrets and the Blueprint
   setup steps, now in Devin Cloud.
4. Devin Desktop (capture/test.mkv, report.mkv): the cursor clicks Test with Devin, a new cloud
   session starts from the sent setup and reports that every item works.
Each shot is one fixed full frame: no crop, zoom or pan. Only time is edited: hard cuts, waiting
sped up, and short holds on a shot's last frame. SEGS are source times from these takes; retime
them for new takes.
usage: python3 edit.py capture/local.mkv capture/take.mkv capture/take_b.mkv capture/web.mkv \
         capture/test.mkv capture/report.mkv out.mp4
"""
import os, subprocess, sys, tempfile

LOCAL, DESK, DESK_B, WEB, TEST, REPORT, OUT = sys.argv[1:8]
FPS = 60

# (source, start, end, speed, hold): hard cuts between segments; hold freezes the last frame (s).
SEGS = [
    (LOCAL, 0.80, 5.30, 1.25, 0),   # origin, skill + rules, MCP, .env masked: typing sped up
    (LOCAL, 5.30, 7.40, 1.0, 2.0),  # the whole local setup on screen
    (DESK, 9.00, 12.50, 1.0, 0),    # /cloud-setup scans the local setup into cards
    (DESK, 141.00, 146.50, 1.0, 0), # Bundled plugins all selected: cursor clicks Send to Devin Cloud
    (DESK, 168.50, 178.00, 2.0, 0), # Secrets: cursor selects both
    (DESK, 178.00, 181.50, 1.0, 0), # cursor clicks Send to Devin Cloud
    (DESK_B, 3.00, 11.00, 1.0, 0),  # Blueprint: cursor clicks Send to Devin Cloud, every card Sent
    (WEB, 1.60, 6.60, 1.0, 0),      # Cloud setup run: Ready; plugins and secrets Created
    (WEB, 12.40, 16.40, 1.0, 0),    # plugin: MCP, skill, rules
    (WEB, 22.00, 25.60, 1.0, 0),    # secrets: names only, values hidden
    (WEB, 31.60, 34.40, 1.0, 1.0),  # repo Blueprint: its environment.yaml setup steps
    (TEST, 1.50, 9.00, 1.0, 0),     # cursor clicks Test with Devin; a new cloud session starts
    (TEST, 9.00, 86.00, 20.0, 0),   # the session tests each sent item: waiting sped up
    (TEST, 86.00, 89.50, 1.0, 0),   # its report arrives
    (REPORT, 1.70, 6.00, 1.0, 0),   # report table: Blueprint and plugin rows
    (REPORT, 7.40, 12.20, 1.0, 0),  # secrets rows, 6 of 6 items work
]
TOTAL = sum((b - a) / k + h for _, a, b, k, h in SEGS)

tmp = tempfile.mkdtemp(prefix="cs01-")
parts = []
for n, (src, a, b, k, h) in enumerate(SEGS):
    p = os.path.join(tmp, f"{n:02d}.mkv")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a}", "-t", f"{b - a}", "-i", src, "-an",
                    "-vf", f"setpts=(PTS-STARTPTS)/{k},fps={FPS},tpad=stop_mode=clone:stop_duration={h}", "-c:v", "libx264", "-preset", "fast",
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
