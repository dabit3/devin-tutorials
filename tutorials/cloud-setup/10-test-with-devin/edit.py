#!/usr/bin/env python3
"""edit.py LOCAL.mp4 DESKTOP.mp4 WEB.mp4 OUT.mp4 STILL.png: join three fixed full-frame 4K60 takes.

Every output frame is a whole, unscaled source frame: no crop, zoom or pan.
The edit only picks source times and playback speed; shots meet on hard cuts.
"""
import subprocess, sys

LOCAL, DESKTOP, WEB, OUT, STILL = sys.argv[1:6]
W, H, FPS = 3840, 2160, 60
# (take, source start s, source end s, speed)
SEGMENTS = [
    (LOCAL, 0.6, 7.2, 2.0),      # Ghostty: the local skill, rule and .env secret (value masked)
    (LOCAL, 7.2, 8.7, 1.0),
    (DESKTOP, 1.0, 3.6, 1.0),    # Desktop: click Test with Devin on the Cloud setup run card
    (DESKTOP, 3.6, 37.3, 7.5),   # the cloud session works through each sent item
    (DESKTOP, 37.3, 39.4, 1.0),  # its report: 2 of 2 items work
    (WEB, 1.2, 3.65, 1.0),       # web app: the same run, then a click on the secret
    (WEB, 4.3, 6.6, 1.0),        # Secrets, filtered to CS10B_LEDGER_API_KEY
    (WEB, 12.5, 15.3, 1.0),      # the ledger-api blueprint's setup steps, the environment the session ran in
]
STILL_FROM, STILL_AT = DESKTOP, 39.2  # source of the PNG still

def frames(path):
    dec = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", path, "-vf", f"fps={FPS}",
                            "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], stdout=subprocess.PIPE)
    return dec

size = W * H * 3 // 2
enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "yuv420p",
                        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
                        "-preset", "medium", "-crf", "16", "-profile:v", "high", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
decs, total = {}, 0
for path, start, end, speed in SEGMENTS:
    if path not in decs:
        decs[path] = [frames(path), -1, None]
    d = decs[path]
    for i in range(round((end - start) / speed * FPS)):
        want = round((start + i * speed / FPS) * FPS)
        if want < d[1]:
            sys.exit("segments of one take must move forward")
        while d[1] < want:
            d[2] = d[0].stdout.read(size)
            if len(d[2]) < size:
                sys.exit(f"{path} ended at frame {d[1]}")
            d[1] += 1
        enc.stdin.write(d[2]); total += 1
enc.stdin.close(); enc.wait()
for d in decs.values():
    d[0].kill()
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(STILL_AT), "-i", STILL_FROM,
                "-frames:v", "1", STILL], check=True)
print(f"{total / FPS:.2f} s, {total} frames -> {OUT}")
