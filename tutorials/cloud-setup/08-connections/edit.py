#!/usr/bin/env python3
"""Cut raw.mov (3840x2160 capture of the real Devin Desktop UI) into connections.mp4.
Only trims, speeds up waiting, and moves an eased camera over the footage. Silent."""
import subprocess, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else 'raw.mov'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'connections.mp4'
W, H, FPS = 3840, 2160, 60

# (source start, source end, speed)
SEGS = [(2.30, 4.10, 1.0),    # /cloud-setup typed, pointer sends it
        (4.10, 7.20, 1.5),    # cards appear, open Connections
        (7.20, 11.90, 1.25),  # uncheck one plugin, click Install
        (11.90, 20.00, 4.0),  # installing (sped up)
        (20.00, 22.60, 1.0)]  # every row Added; MCPs show Sign in

# camera keys: (output time, zoom, centre x, centre y) in 1120x630 UI units
KEYS = [(0.00, 1.70, 600, 345), (1.55, 1.76, 600, 345),
        (2.40, 1.00, 560, 315), (4.30, 1.00, 560, 315),
        (5.20, 1.45, 734, 413), (9.70, 1.45, 734, 413),
        (10.50, 1.62, 770, 312), (12.26, 1.70, 770, 312)]

def piecewise(i):
    t = 'it'
    e = str(KEYS[-1][i])
    for (t0, *a), (t1, *b) in reversed(list(zip(KEYS, KEYS[1:]))):
        s = f'(0.5-0.5*cos(PI*({t}-{t0})/{t1 - t0}))'
        e = f"if(lt({t},{t1}),{a[i - 1]}+({b[i - 1] - a[i - 1]})*{s},{e})"
    return e

Z, CX, CY = piecewise(1), piecewise(2), piecewise(3)
cam = (f"zoompan=z='{Z}':d=1:s={W}x{H}:fps={FPS}"
       f":x='max(0,min(iw-iw/zoom,({CX})/1120*iw-iw/zoom/2))'"
       f":y='max(0,min(ih-ih/zoom,({CY})/630*ih-ih/zoom/2))'")

parts, labels = [], ''
for k, (a, b, sp) in enumerate(SEGS):
    parts.append(f'[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{sp},fps={FPS}[s{k}]')
    labels += f'[s{k}]'
total = sum((b - a) / sp for a, b, sp in SEGS)
fc = ';'.join(parts) + f';{labels}concat=n={len(SEGS)}:v=1:a=0,scale=7680:4320:flags=lanczos,settb=1/{FPS},' \
     f"setpts=N/{FPS}/TB,{cam.replace('it', '(on/60)')}," \
     f'fade=in:st=0:d=0.35,fade=out:st={total - 0.45:.2f}:d=0.45,format=yuv420p[v]'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-stats', '-i', SRC, '-filter_complex', fc,
                '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
                '-profile:v', 'high', '-r', str(FPS), '-movflags', '+faststart', OUT], check=True)
print(f'{OUT}: {total:.2f}s')
