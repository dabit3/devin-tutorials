"""Cut term.mp4 (local memory in Ghostty, term-take.mjs), raw.mp4 (Desktop take, take.mjs) and web.mp4
(web app take, web-take.mjs) into the final silent 4K60 tutorial.

Fixed full-frame shots joined by hard cuts: no zoom, crop or pan. The edit only retimes the capture, and the
one overlay is a soft ring at each real click point, drawn while the element is on screen.
"""
import json, subprocess, sys
import numpy as np, cv2

OUT = sys.argv[1] if len(sys.argv) > 1 else 'cs06-memory.mp4'
W, H, FPS = 3840, 2160, 60
OFFSET = -0.075                              # events clock -> recording time, measured by calib.py
START = 0.62                                 # after 'view': the /cloud-setup message is on screen
S = {'raw.mp4': 2.88, 'web.mp4': 3.0}        # CSS px -> capture px (Desktop zoomLevel 2; Chrome at 150%)

def load(path):
    ev = {k: v for k, v in json.load(open(path)).items() if isinstance(v, dict)}
    for v in ev.values(): v['t'] += OFFSET
    return ev
D, Wb, Tm = load('events.json'), load('web-events.json'), load('term-events.json')
T, U, L = ({k: v['t'] for k, v in e.items()} for e in (D, Wb, Tm))

# (source, src_start, src_end, speed): local files, then hard cuts to the Desktop send and the web app; waits are cut or sped up
segs = [('term.mp4', L['cmd0'] - 0.35, L['cmd3'] + 1.5, 1.0),     # the local memory file and MEMORY.md, printed
        ('raw.mp4', T['view'] + START, T['panel'], 1.0), ('raw.mp4', T['panel'], T['pick1'] - 0.25, 1.0),
        ('raw.mp4', T['pick1'] - 0.25, T['send'] + 0.1, 1.0), ('raw.mp4', T['send'] + 0.1, T['result'], 3.0),
        ('raw.mp4', T['result'], T['result'] + 2.2, 1.0),
        ('web.mp4', U['run'] + 0.1, U['pick1'] + 0.05, 1.0),       # the run that was just sent: both items Created
        ('web.mp4', U['file'] + 0.05, U['pick2'] + 0.05, 1.0),     # the memory file, opened in Devin Cloud
        ('web.mp4', U['note'] + 0.05, U['end'] - 0.1, 1.0)]        # the MEMORY.md note, opened in Devin Cloud
out_len = sum((b - a) / s for _, a, b, s in segs)

def src_at(t):
    for src, a, b, s in segs:
        d = (b - a) / s
        if t < d: return src, a + t * s
        t -= d
    return segs[-1][0], segs[-1][2]

def ease(x): return x * x * x * (x * (6 * x - 15) + 10)

# soft ring at each real click; the Desktop panel closes the instant Send is pressed, and each web click
# is cut right after it lands, so those rings are short presses that end on the click
clicks = [('raw.mp4', D[k]['t'], 0.5, *D[k]['at'][:2]) for k in ('pick1', 'pick2')]
clicks += [('raw.mp4', D['send']['t'] - 0.26, 0.26, *D['send']['at'][:2])]
clicks += [('web.mp4', Wb[k]['t'] - 0.3, 0.3, *Wb[k]['at'][:2]) for k in ('pick1', 'pick2')]

decode = lambda src: subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'fps={FPS}', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', OUT], stdin=subprocess.PIPE)
cur, dec, idx, frame = None, None, -1, None
n = int(round(out_len * FPS))
for k in range(n):
    t = k / FPS
    src, ts = src_at(t)
    if src != cur:                                # each source is read once, front to back
        if dec: dec.kill()
        cur, dec, idx = src, decode(src), -1
    want = int(round(ts * FPS))
    while idx < want:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3: break
        frame, idx = np.frombuffer(buf, np.uint8).reshape(H, W, 3), idx + 1
    if idx < want - 1:                            # never pad a shot with a stale frame
        enc.kill(); dec.kill(); sys.exit(f'{src} ran out of frames at {idx / FPS:.2f}s, needs {ts:.2f}s')
    img = frame.copy()
    for csrc, ct, dur, x, y in clicks:            # soft ring at the real click point
        a = (ts - ct) / dur
        if csrc == src and 0 <= a <= 1:
            sc = S[src]
            ov = img.copy()
            r = int((12 + 22 * ease(a)) * sc / 2.4)
            cv2.circle(ov, (int(round(x * sc)), int(round(y * sc))), r, (255, 255, 255), max(2, int(2.2 * sc / 2.4)), cv2.LINE_AA)
            img = cv2.addWeighted(ov, 0.55 * (1 - a), img, 1 - 0.55 * (1 - a), 0)
    fade = min(1.0, (out_len - t) / 0.45)
    if fade < 1: img = (img * ease(max(fade, 0))).astype(np.uint8)
    enc.stdin.write(img.tobytes())
enc.stdin.close(); enc.wait(); dec.kill()
print(f'{OUT}: {n} frames, {out_len:.2f}s')
