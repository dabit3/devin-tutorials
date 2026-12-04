#!/usr/bin/env python3
"""Cut local.mov (Ghostty: the real local MCP and plugin config), then raw.mov (3840x2160 full-screen capture of
real Devin Desktop, then the real Devin Cloud web app) into connections.mp4.
Each shot is one fixed full frame: only hard cuts and constant speed-ups. No zoom, pan, crop or fades. Silent.
Cut points come from the marks record.mjs writes to raw.json. An optional third argument takes the
web shots from a separate web-only take (ONLY=web) instead of raw.mov; a fourth names the Ghostty take (local.mjs)."""
import json, subprocess, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else 'raw.mov'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'connections.mp4'
WEB = sys.argv[3] if len(sys.argv) > 3 else SRC
LOCAL = sys.argv[4] if len(sys.argv) > 4 else 'local.mov'
FPS = 60
marks = lambda f: {e['n']: e['t'] for e in json.load(open(f.rsplit('.', 1)[0] + '.json'))['log']}
m, w, l = marks(SRC), marks(WEB), marks(LOCAL)

# (input, source start, source end, speed); input 0 = Desktop take, 1 = web take, 2 = Ghostty take
SEGS = [(2, l['start'], l['mcp'] + 1.0, 1.0),        # local: the MCPs in .mcp.json
        (2, l['type-plugins'], l['plugins'], 3.0),               # local: list the installed plugins
        (2, l['plugins'], l['plugins'] + 1.6, 1.0),
        (0, m['cards'] + 0.8, m['card-click'] + 0.35, 1.0),      # Desktop: cards, open Connections
        (0, m['card-click'] + 0.35, m['install'] + 0.35, 1.5),   # clear one plugin, Install
        (0, m['install'] + 0.35, m['added'] + 0.2, 4.0),          # install wait
        (0, m['added'] + 0.2, m['hover-signin'] + 0.05, 2.0),     # rows show Added
        (0, m['hover-signin'] + 0.05, m['hover-signin'] + 2.0, 1.0),
        (1, w['web-run'], w['web-run'] + 3.6, 1.0),               # web: the run, every item Added
        (1, w['web-mcps'], w['web-typed'] + 2.8, 1.0),            # web: MCPs, the one waiting for Sign in
        (1, w['web-plugin'], w['web-plugin'] + 3.2, 1.0)]         # web: an installed plugin

parts = [f'[{n}:v]trim={a:.3f}:{b:.3f},setpts=(PTS-STARTPTS)/{s},fps={FPS}[s{i}]' for i, (n, a, b, s) in enumerate(SEGS)]
labels = ''.join(f'[s{i}]' for i in range(len(SEGS)))
fc = ';'.join(parts) + f';{labels}concat=n={len(SEGS)}:v=1:a=0,scale=3840:2160:flags=lanczos,format=yuv420p[v]'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', SRC, '-i', WEB, '-i', LOCAL, '-filter_complex', fc, '-map', '[v]', '-an',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-r', str(FPS),
                '-movflags', '+faststart', OUT], check=True)
