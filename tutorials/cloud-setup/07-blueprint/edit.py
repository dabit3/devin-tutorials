#!/usr/bin/env python3
"""Cut take5.mp4 into the 07-blueprint tutorial: hard cuts only, one fixed full frame (no zoom, crop or pan). Silent, 4K60 H.264."""
import os, subprocess, sys

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
# (source start, source end) in seconds, played at 1x; hand-tuned to takes/take6.mp4, retune for a new take
SEGS = [(20.4, 23.0), (23.4, 26.8), (32.0, 34.0), (36.4, 40.2)]
FADE = 0.35

dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC]))
if SEGS[-1][1] > dur: sys.exit(f'{SRC} ends before {SEGS[-1][1]}s: retune SEGS to the new take')
total = sum(b - a for a, b in SEGS)
parts = ''.join(f'[0:v]trim={a}:{b},setpts=PTS-STARTPTS[s{i}];' for i, (a, b) in enumerate(SEGS))
graph = (parts + ''.join(f'[s{i}]' for i in range(len(SEGS))) + f'concat=n={len(SEGS)}:v=1:a=0,'
         f'fps=60,fade=t=out:st={total - FADE:.3f}:d={FADE},format=yuv420p[v]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-filter_complex', graph, '-map', '[v]', '-an',
                '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-profile:v', 'high',
                '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', OUT], check=True)
print('seconds', total)
