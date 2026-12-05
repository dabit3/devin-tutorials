#!/usr/bin/env python3
"""
Cut the raw 4K takes into the final silent video: fixed full-screen shots, hard cuts, one plain
caption per step.

1. Devin Desktop (capture/take.mkv, take_b.mkv): /cloud-setup typed and sent on Home, then the cursor clicks Send to Devin
   Cloud on Bundled plugins (skills, rules, MCPs), Secrets and Blueprint (environment setup).
2. Devin web app (capture/web.mkv): the Cloud setup run, every item now in Devin Cloud.
3. Devin Desktop (capture/test.mkv, report.mkv): the cursor clicks Test with Devin, a new cloud
   session starts from the sent setup and reports that every item works.
Each shot is one fixed full frame: no crop, zoom or pan. Only time is edited: hard cuts, waiting
sped up, short holds on a shot's last frame. SEGS are source times from these takes; retime them
for new takes. Captions need Pillow (pip3 install pillow).
usage: python3 edit.py capture/take.mkv capture/take_b.mkv capture/web.mkv capture/test.mkv \
         capture/report.mkv out.mp4
"""
import os, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

DESK, DESK_B, WEB, TEST, REPORT, OUT = sys.argv[1:7]
FPS, W, H = 60, 3840, 2160
FONT = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 84)

# (source, start, end, speed, hold, caption, caption at top): hold freezes the last frame (s).
SEGS = [
    (DESK, 3.40, 4.75, 1.0, 0, "Run /cloud-setup in Devin Desktop", True),  # Home
    (DESK, 5.10, 7.00, 1.0, 0, "Run /cloud-setup in Devin Desktop", True),  # typing; cut skips the full command list
    (DESK, 7.00, 8.00, 2.5, 0, "Run /cloud-setup in Devin Desktop", True),
    (DESK, 8.00, 8.93, 1.0, 0, "Run /cloud-setup in Devin Desktop", True),  # sent
    (DESK, 8.93, 12.50, 1.0, 0.6, "Run /cloud-setup in Devin Desktop", False),  # session opens, scan
    (DESK, 141.00, 146.50, 1.0, 0, "Send your skills, rules and MCPs", False),
    (DESK, 170.00, 178.00, 2.5, 0, "Send your secrets", False),
    (DESK, 178.00, 179.90, 1.0, 0, "Send your secrets", False),  # ends before the Blueprint file opens
    (DESK_B, 6.72, 10.80, 1.0, 0.5, "Send your environment setup", False),  # Blueprint Sending → Sent, file closed
    (WEB, 1.60, 5.20, 1.0, 1.4, "It's all in Devin Cloud now", True),  # lower rows are the secrets
    (TEST, 1.50, 9.00, 1.0, 0, "Start a cloud session with the same setup", False),
    (TEST, 9.00, 86.00, 30.0, 0, "Start a cloud session with the same setup", False),
    (REPORT, 7.40, 12.20, 1.0, 0.3, "Everything works in the cloud", False),
]
TOTAL = sum((b - a) / k + h for _, a, b, k, h, _, _ in SEGS)


def caption(text, top, path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    l, t, r, b = d.textbbox((0, 0), text, font=FONT)
    pw, ph = r - l + 2 * 72, 172
    x0, y0 = (W - pw) // 2, 28 if top else int(H * 0.815) - ph  # top edge, or just above the composer
    d.rounded_rectangle((x0, y0, x0 + pw, y0 + ph), radius=ph // 2, fill=(14, 14, 16, 235),
                        outline=(255, 255, 255, 40), width=3)
    d.text((W / 2, y0 + ph / 2), text, font=FONT, fill=(245, 245, 247, 255), anchor="mm")
    img.save(path)


tmp = tempfile.mkdtemp(prefix="cs01-")
parts = []
for n, (src, a, b, k, h, text, top) in enumerate(SEGS):
    p, cap = os.path.join(tmp, f"{n:02d}.mkv"), os.path.join(tmp, f"{n:02d}.png")
    caption(text, top, cap)
    fc = (f"[0:v]setpts=(PTS-STARTPTS)/{k},fps={FPS},tpad=stop_mode=clone:stop_duration={h}[v];"
          f"[v][1:v]overlay=0:0,format=yuv420p")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a}", "-t", f"{b - a}", "-i", src,
                    "-loop", "1", "-i", cap, "-an", "-filter_complex", fc, "-t", f"{(b - a) / k + h:.3f}",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "8", p], check=True)
    parts.append(p)
lst = os.path.join(tmp, "list.txt")
open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))

vf = f"fps={FPS},fade=out:st={TOTAL - 0.45:.3f}:d=0.45,format=yuv420p"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-an", "-sn",
                "-vf", vf, "-r", str(FPS), "-c:v", "libx264", "-preset", "slow", "-crf", "15",
                "-profile:v", "high", "-movflags", "+faststart", "-t", f"{TOTAL:.3f}", OUT], check=True)
shutil.rmtree(tmp)
print(f"{OUT}: {TOTAL:.2f}s")
