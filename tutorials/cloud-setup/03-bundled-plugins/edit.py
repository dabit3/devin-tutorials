#!/usr/bin/env python3
"""Cut the real takes into a short silent 4K60 clip: fixed full-frame shots, hard cuts and speed-ups only.

usage: python3 edit.py raw/intro.mp4 raw/take.mp4 [raw/web.mp4] out.mp4
Cut points come from raw/intro.events.json (intro.mjs) and raw/take.events.json (capture.mjs).
The Devin plugin shot comes from the optional web-only take (WEB_ONLY=1 capture.mjs), else from the main take.
"""
import json, subprocess, sys

INTRO, TAKE, *WEB, OUT = sys.argv[1:]
WEB = WEB[0] if WEB else TAKE
events = lambda src: {e['name']: e['t'] for e in json.load(open(src.rsplit('.', 1)[0] + '.events.json'))}
iv, ev, wv = events(INTRO), events(TAKE), events(WEB)
TYPE = 2.5  # typing plays 2.5x; reading holds play in real time

# (input, start, end, speed)
SEGS = [
    # Ghostty: the local skills, subagents, commands, rule and MCP config
    (0, iv['type0'] - 0.2, iv['run0'] + 0.05, TYPE), (0, iv['run0'] + 0.05, iv['run0'] + 1.05, 1),
    (0, iv['type1'], iv['run1'] + 0.05, TYPE), (0, iv['run1'] + 0.05, iv['run1'] + 0.95, 1),
    (0, iv['type2'], iv['run2'] + 0.05, TYPE), (0, iv['run2'] + 0.05, iv['run2'] + 1.65, 1),
    # Desktop: plan ready -> leave Gemini CLI out -> send -> Sent
    (1, ev['cards'] + 0.1, ev['cards'] + 1.6, 1),
    (1, ev['uncheck'] - 1.05, ev['uncheck'] + 1.0, 1),
    (1, ev['send'] - 0.95, ev['send'] + 0.75, 1),
    (1, ev['result'] - 0.15, ev['result'] + 2.2, 1),
    # web app: search the repo's plugins -> open the Claude Code one -> open the Devin one
    (1, ev['search'] + 0.3, ev.get('claude', ev['end']), 1),
    (2, wv['devin'] - 0.45, wv['end'], 1),
]
# the logged end can run past the last recorded frame; clamp so the fade lands on real frames
dur = [float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True, check=True).stdout) for f in (INTRO, TAKE, WEB)]
SEGS = [(n, s, min(e, dur[n] - 0.05), k) for n, s, e, k in SEGS]
total = sum((e - s) / k for _, s, e, k in SEGS)
trims = ''.join(f'[{n}:v]trim={s:.3f}:{e:.3f},setpts=(PTS-STARTPTS)/{k}[v{i}];' for i, (n, s, e, k) in enumerate(SEGS))
graph = (trims + ''.join(f'[v{i}]' for i in range(len(SEGS))) + f'concat=n={len(SEGS)}:v=1:a=0,fps=60,'
         f'fade=t=out:st={total - 0.35:.3f}:d=0.35,format=yuv420p[out]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', INTRO, '-i', TAKE, '-i', WEB, '-filter_complex', graph, '-map', '[out]', '-an',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-profile:v', 'high', '-s', '3840x2160',
                '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', OUT],
               check=True)
print('seconds', round(total, 3))
