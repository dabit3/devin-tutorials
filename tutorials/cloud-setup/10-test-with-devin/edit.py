#!/usr/bin/env python3
"""edit.py RAW OUT.mp4 STILL.png: retime one fixed full-frame 4K60 take.

Every output frame is a whole, unscaled source frame: no crop, zoom or pan.
The edit only changes playback speed (real time, then fast through the wait).
"""
import subprocess, sys

RAW, OUT, STILL = sys.argv[1:4]
W, H, FPS = 3840, 2160, 60
# (source start s, source end s, speed): click Test with Devin, the cloud session works, the report.
SEGMENTS = [(1.0, 3.6, 1.0), (3.6, 37.3, 7.5), (37.3, 39.4, 1.0)]
STILL_AT = 39.2  # source time of the PNG still

picks = []  # source frame index for each output frame
for start, end, speed in SEGMENTS:
    n = round((end - start) / speed * FPS)
    picks += [round((start + i * speed / FPS) * FPS) for i in range(n)]

frame = W * H * 3 // 2
dec = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", RAW, "-f", "rawvideo",
                        "-pix_fmt", "yuv420p", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "yuv420p",
                        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
                        "-preset", "medium", "-crf", "16", "-profile:v", "high", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
src, buf = -1, None
for want in picks:
    while src < want:
        buf = dec.stdout.read(frame)
        if len(buf) < frame:
            sys.exit(f"source ended at frame {src}")
        src += 1
    enc.stdin.write(buf)
enc.stdin.close(); enc.wait(); dec.kill()
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(STILL_AT), "-i", RAW,
                "-frames:v", "1", STILL], check=True)
print(f"{len(picks) / FPS:.2f} s, {len(picks)} frames -> {OUT}")
