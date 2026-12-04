#!/usr/bin/env python3
"""Cut the real takes into one silent 4K60 video with floating captions.

edit.py <spec.json> <out.mp4>
spec: {"segments": [{"src": "x.mkv", "from": s, "to": s, "speed": 1, "cap": "text"|null, "pos": "bottom"|"top", "crop": [x, y, w, h]}]}
"crop" (optional, source px, 16:9) frames one whole shot tighter; it never changes within a shot.
"full": true marks a clip that is already a full 3840x2160 composition (edit/lift.mp4 from `cards lift`).
Segments with the same consecutive caption share one caption card.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FW, FH, X0, Y0 = 3840, 2160, 3712, 2088, 64, 36
FADE_IN, FADE_OUT, RISE, LAG = 0.5, 0.35, 28, 0.25
spec = json.load(open(sys.argv[1])); out = sys.argv[2]
base = os.path.dirname(os.path.abspath(sys.argv[1]))
segs = spec["segments"]

t, caps = 0.0, []
for s in segs:
    s["dur"] = (s["to"] - s["from"]) / s.get("speed", 1)
    key = (s.get("cap"), s.get("pos", "bottom"))
    if key[0] and caps and caps[-1]["key"] == key and abs(caps[-1]["b"] - t) < 1e-6:
        caps[-1]["b"] = t + s["dur"]
    elif key[0]:
        caps.append({"key": key, "a": t, "b": t + s["dur"]})
    t += s["dur"]
total = t

args = ["ffmpeg", "-y", "-loglevel", "error", "-stats"]
fc = []
for i, s in enumerate(segs):
    args += ["-ss", f"{s['from']:.3f}", "-t", f"{s['to'] - s['from']:.3f}", "-i", os.path.join(base, s["src"])]
n = len(segs)
framed = [i for i, s in enumerate(segs) if not s.get("full")]
fidx = {}   # one surround input per framed shot, so concat never queues 4K frames for later shots
for i in framed:
    fidx[i] = n + len(fidx)
    args += ["-loop", "1", "-framerate", "60", "-t", f"{(segs[i]['to'] - segs[i]['from']) / segs[i].get('speed', 1):.3f}",
             "-i", os.path.join(HERE, "frame.png")]
for i, s in enumerate(segs):
    if s.get("full"):   # already a full 3840x2160 composition (the lift-and-shift handoff)
        fc.append(f"[{i}:v]setpts=PTS-STARTPTS,fps=60,setsar=1,format=yuv420p[s{i}]")
        continue
    # cover the macOS screen-recording dot (top-right) with the neighbouring pixels
    fc.append(f"[{i}:v]split[a{i}][b{i}];[b{i}]crop=64:56:3712:0[p{i}];[a{i}][p{i}]overlay=3776:0,"
              + (f"crop={s['crop'][2]}:{s['crop'][3]}:{s['crop'][0]}:{s['crop'][1]}," if s.get("crop") else "") +
              f"setpts=(PTS-STARTPTS)/{s.get('speed', 1)},fps=60,scale={FW}:{FH}:flags=lanczos,setsar=1,"
              f"pad={W}:{H}:{X0}:{Y0}:color=0x050608[q{i}];[q{i}][{fidx[i]}:v]overlay=0:0:shortest=1:format=auto,format=yuv420p[s{i}]")
fc.append("".join(f"[s{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[v1]")
last = "v1"
for k, c in enumerate(caps):
    png = os.path.join(HERE, f"cap{k}.png")
    subprocess.run([os.path.join(HERE, "cards"), "caption", c["key"][0], png], check=True)
    ch = 156
    a, b = c["a"] + LAG, c["b"] - 0.05
    yb = H - Y0 - 72 - ch if c["key"][1] == "bottom" else Y0 + 24
    sign = 1 if c["key"][1] == "bottom" else -1
    idx = n + len(framed) + k
    args += ["-loop", "1", "-framerate", "60", "-t", f"{total:.3f}", "-i", png]
    fc.append(f"[{idx}:v]format=rgba,fade=in:st={a:.3f}:d={FADE_IN}:alpha=1,fade=out:st={b - FADE_OUT:.3f}:d={FADE_OUT}:alpha=1[c{k}]")
    y = f"{yb}+{sign * RISE}*pow(1-min(1\\,max(0\\,(t-{a:.3f})/{FADE_IN}))\\,3)"
    fc.append(f"[{last}][c{k}]overlay=x=(W-w)/2:y='{y}':enable='between(t,{a:.3f},{b:.3f})':format=auto[o{k}]")
    last = f"o{k}"
    print(f"{a:6.2f}-{b:6.2f} {c['key'][1]:6} {c['key'][0]}")
fc.append(f"[{last}]format=yuv420p[out]")
args += ["-filter_complex", ";".join(fc), "-map", "[out]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "16",
         "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", "60", "-t", f"{total:.3f}", "-movflags", "+faststart", out]
print(f"total {total:.2f}s")
subprocess.run(args, check=True)
