"""Measure the offset between events.json clock and raw.mp4 time from visible UI changes."""
import json, subprocess, numpy as np
W, H, S = 3840, 2160, 2.88  # CSS px -> capture px at window.zoomLevel 2
ev = json.load(open('events.json'))
probes = {k: ev[k]['at'][:2] for k in ev if k.startswith('pick') or k == 'send'}
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', 'raw.mp4', '-vf', 'fps=60', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], stdout=subprocess.PIPE)
prev, i, seen = {}, 0, {}
while True:
    b = dec.stdout.read(W * H)
    if len(b) < W * H: break
    f = np.frombuffer(b, np.uint8).reshape(H, W)
    for k, (x, y) in probes.items():
        v = f[int(y * S) - 12:int(y * S) + 12, int(x * S) - 12:int(x * S) + 12].mean()
        if k in prev and abs(v - prev[k]) > 25 and k not in seen and i / 60 > ev[k]['t'] - 1: seen[k] = i / 60
        prev[k] = v
    i += 1
print({k: (round(seen.get(k, -1), 3), ev[k]['t'], round(seen.get(k, -1) - ev[k]['t'], 3)) for k in probes})
