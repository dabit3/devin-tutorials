#!/usr/bin/env python3
"""Cut raw.mov (3840x2160 full-screen capture of the real Devin Desktop UI) into connections.mp4.
One fixed full frame: only hard cuts and constant speed-ups. No zoom, pan, crop or fades. Silent."""
import subprocess, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else 'raw.mov'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'connections.mp4'
FPS = 60

# (source start, source end, speed)
SEGS = [(2.30, 4.40, 1.0),    # cards in chat; pointer opens Connections
        (4.40, 8.90, 1.5),    # panel opens, one plugin cleared, Install clicked
        (8.90, 17.90, 4.0),   # installing (sped up)
        (17.90, 20.40, 2.0),  # rows show Added
        (20.40, 22.60, 1.0)]  # pointer rests on Sign in

parts = [f'[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{s},fps={FPS}[s{i}]' for i, (a, b, s) in enumerate(SEGS)]
labels = ''.join(f'[s{i}]' for i in range(len(SEGS)))
fc = ';'.join(parts) + f';{labels}concat=n={len(SEGS)}:v=1:a=0,scale=3840:2160:flags=lanczos,format=yuv420p[v]'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', SRC, '-filter_complex', fc, '-map', '[v]', '-an',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-r', str(FPS),
                '-movflags', '+faststart', OUT], check=True)
