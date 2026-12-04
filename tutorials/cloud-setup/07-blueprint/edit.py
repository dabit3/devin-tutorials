#!/usr/bin/env python3
"""Cut the Ghostty take, the Desktop take and the web takes into the 07-blueprint tutorial: hard cuts only, one fixed full frame per shot (no zoom, crop or pan). Silent, 4K60 H.264.

python3 edit.py takes/ out/07-blueprint.mp4
"""
import os, subprocess, sys

TAKES, OUT = sys.argv[1], sys.argv[2]
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
# (take, source start, source end, speed) in seconds; hand-tuned to these takes, retune for new ones
SEGS = [
    ('local.mp4', 1.2, 5.2, 1),       # Ghostty: package.json scripts, CI workflow, README run steps
    ('desktop.mp4', 8.0, 9.6, 1),     # /cloud-setup sent: cards, Blueprint Drafting…
    ('desktop.mp4', 22.0, 24.2, 1),   # draft ready: Review, then send
    ('desktop.mp4', 26.6, 31.2, 1),   # open the card, read environment.yaml
    ('desktop.mp4', 32.4, 35.2, 1),   # Send to Devin Cloud
    ('desktop.mp4', 36.0, 38.8, 1),   # Sent
    ('web-blueprint.mp4', 0.8, 5.6, 1),  # app.devin.ai: the Blueprint, Building snapshot
    ('web-build.mp4', 0.5, 3.5, 1),      # the snapshot build, live logs for the repo
    ('web-done.mp4', 0.5, 5.5, 1),       # build finished
]
FADE = 0.35

files = sorted({s[0] for s in SEGS}, key=[s[0] for s in SEGS].index)
for f in files:
    dur = float(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'csv=p=0', os.path.join(TAKES, f)]))
    end = max(b for t, a, b, _ in SEGS if t == f)
    if end > dur:
        sys.exit(f'{f} ends before {end}s: retune SEGS to the new take')
total = sum((b - a) / k for _, a, b, k in SEGS)
parts = ''.join(
    f'[{files.index(t)}:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{k},fps=60,'
    f'scale=3840:2160:flags=lanczos,setsar=1,format=yuv420p[s{i}];'
    for i, (t, a, b, k) in enumerate(SEGS)
)
graph = (
    parts
    + ''.join(f'[s{i}]' for i in range(len(SEGS)))
    + f'concat=n={len(SEGS)}:v=1:a=0,'
    f'fade=t=out:st={total - FADE:.3f}:d={FADE},format=yuv420p[v]'
)
inputs = [x for f in files for x in ('-i', os.path.join(TAKES, f))]
subprocess.run([
    'ffmpeg', '-v', 'error', '-y', *inputs,
    '-filter_complex', graph, '-map', '[v]', '-an',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '15',
    '-profile:v', 'high', '-colorspace', 'bt709',
    '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', OUT
], check=True)
print('seconds', round(total, 2))
