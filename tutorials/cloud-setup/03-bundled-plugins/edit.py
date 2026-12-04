#!/usr/bin/env python3
"""Cut the real take into a short silent 4K60 clip: one fixed full-frame shot, hard cuts only.

usage: python3 edit.py raw/take.mp4 out.mp4
Cut points come from raw/take.events.json, written by capture.mjs.
"""
import json, subprocess, sys

SRC, OUT = sys.argv[1], sys.argv[2]
ev = {e['name']: e['t'] for e in json.load(open(SRC.rsplit('.', 1)[0] + '.events.json'))}

# plan ready -> leave Gemini CLI out -> send -> Sent
SEGS = [
    (max(ev['sent'] - 0.2, ev['cards'] - 0.5), ev['cards'] + 1.2),
    (ev['uncheck'] - 1.05, ev['uncheck'] + 1.0),
    (ev['send'] - 0.95, ev['send'] + 0.75),
    (ev['result'] - 0.15, ev['result'] + 3.0),
]
total = sum(e - s for s, e in SEGS)
trims = ''.join(f'[0:v]trim={s:.3f}:{e:.3f},setpts=PTS-STARTPTS[v{i}];' for i, (s, e) in enumerate(SEGS))
graph = (trims + ''.join(f'[v{i}]' for i in range(len(SEGS))) + f'concat=n={len(SEGS)}:v=1:a=0,fps=60,'
         f'fade=t=out:st={total - 0.35:.3f}:d=0.35,format=yuv420p[out]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-filter_complex', graph, '-map', '[out]', '-an',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-profile:v', 'high', '-s', '3840x2160',
                '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', OUT],
               check=True)
print('seconds', round(total, 3))
