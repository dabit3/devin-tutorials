#!/usr/bin/env python3
"""Cuts the raw captures into the caption-band edit and renders the final MP4.

Usage: render.py <raw_dir> <layers_dir> <out.mp4> [--still t out.png]
Every shot is a fixed full-frame capture: only trims, speed-ups and hard cuts. The one exception is the
`/cloud-setup` take, which opens on a close-up of the message box and eases out to the full frame.
"""
import json, subprocess, sys, os

RAW, LAYERS, OUT = sys.argv[1:4]
STILL = sys.argv[sys.argv.index("--still") + 1:sys.argv.index("--still") + 3] if "--still" in sys.argv else None
FX, FY, FW, FH = 280, 60, 3280, 1845
CAP_Y, PROG_Y = 1902, 2078
FADE_IN, FADE_OUT, SLIDE = 0.45, 0.3, 18
END, XFADE = 3.4, 0.6  # logo end card length (matches gen.swift) and the crossfade into it

CAPTIONS = [
    "One command moves your local setup to Devin Cloud",
    "Send your skills, rules and MCPs",
    "Send your secrets",
    "Send how your repo gets set up",
    "Your whole setup, now in Devin Cloud",
    "Devin checks it all works in the cloud",
]
# The Cloud montage shows this checklist instead of a caption; a segment captioned "cK" lights items 1..K.
CHECKS = ["Skills", "Rules", "MCPs", "Secrets", "Repo setup"]
# Background colour behind the recording dot in each source (Ghostty theme / Desktop / Chrome).
DOT_FILL = {"ghostty": "0x0b0d11", "desktop": "0x1a1a1a", "cloud": "0x131313"}
# (source, start, end, speed, caption index or "cK", progress beat[, zoom])
# zoom = {"rect": [x, y, w, h] in source px, "release": local s, "ease": s}: hold the rect, then ease out to full frame.
SEGMENTS = json.load(open(os.path.join(os.path.dirname(__file__), "segments.json")))

os.makedirs(LAYERS, exist_ok=True)
subprocess.run([os.path.join(os.path.dirname(__file__), "gen"), LAYERS, *CAPTIONS, "--check", *CHECKS,
                "--logo", os.path.join(os.path.dirname(__file__), "devin-logo-light.png")], check=True)

sources = sorted({s[0] for s in SEGMENTS})
inputs, idx = [], {}
for name in sources:
    idx[name] = len(inputs) // 2
    inputs += ["-i", os.path.join(RAW, name + ".mp4")]
n = len(sources)
for f in ["bg.png", "mask.png", "border.png"]:
    inputs += ["-loop", "1", "-framerate", "60", "-i", os.path.join(LAYERS, f)]
BG, MASK, BORDER = n, n + 1, n + 2

fc, labels, t, cues, beats = [], [], 0.0, [], []
def zoom_filter(z):
    # Upscale 2x so the crop offsets land on half source pixels, then let zoompan ease from the rect to the full frame.
    x0, y0, w0, h0 = z["rect"]
    p = f"clip((it-{z['release']})/{z['ease']}\\,0\\,1)"
    q = f"({p})*({p})*(3-2*({p}))"
    w = f"({w0}+(3840-{w0})*{q})"
    return (f"scale=7680:4320:flags=bicubic,zoompan=z='3840/{w}':x='2*{x0}*(1-{q})':y='2*{y0}*(1-{q})'"
            f":d=1:s={FW}x{FH}:fps=60")

for k, (src, a, b, speed, cap, beat, *zoom) in enumerate(SEGMENTS):
    # The capture display shows macOS's recording dot in its top-right corner; paint it out.
    size = zoom_filter(zoom[0]) if zoom else f"scale={FW}:{FH}:flags=lanczos"
    fc.append(f"[{idx[src]}:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{speed},fps=60,"
              f"drawbox=x=3796:y=0:w=44:h=36:color={DOT_FILL.get(src, DOT_FILL['cloud'])}:t=fill,"
              # The test-session takes also caught a stray white corner widget bottom-right; paint it the page colour.
              + ("drawbox=x=3756:y=2076:w=84:h=84:color=0x111111:t=fill," if src in ("c-test", "c-report") else "") +
              f"{size},format=rgba,setsar=1[s{k}]")
    labels.append(f"[s{k}]")
    dur = (b - a) / speed
    if not cues or cues[-1][0] != cap:
        cues.append([cap, t, t + dur])
    else:
        cues[-1][2] = t + dur
    if not beats or beats[-1][0] != beat:
        beats.append([beat, t, t + dur])
    else:
        beats[-1][2] = t + dur
    t += dur
TOTAL = t
fc.append(f"{''.join(labels)}concat=n={len(labels)}:v=1:a=0[foot]")
fc.append(f"[{MASK}:v]format=gray,trim=duration={TOTAL}[m]")
fc.append("[foot][m]alphamerge[fm]")
fc.append(f"[{BG}:v]trim=duration={TOTAL},format=rgba[bg]")
fc.append(f"[bg][fm]overlay={FX}:{FY}:shortest=1[v0]")
fc.append(f"[v0][{BORDER}:v]overlay=0:0:shortest=1[v1]")

cur, extra = "v1", n + 3
layer_inputs = []
def add_layer(png, start, end, y, slide, fade_in=FADE_IN):
    global cur, extra
    d = end - start
    layer_inputs.extend(["-loop", "1", "-framerate", "60", "-t", f"{d:.3f}", "-i", os.path.join(LAYERS, png)])
    i = extra; extra += 1
    fc.append(f"[{i}:v]format=rgba,fade=t=in:st=0:d={fade_in}:alpha=1,"
              f"fade=t=out:st={max(0, d - FADE_OUT):.3f}:d={FADE_OUT}:alpha=1,setpts=PTS-STARTPTS+{start:.3f}/TB[l{i}]")
    ye = f"{y}+{slide}*pow(max(0\\,1-(t-{start:.3f})/{fade_in})\\,2)" if slide else str(y)
    fc.append(f"[{cur}][l{i}]overlay=x=0:y='{ye}':eof_action=pass:eval=frame[o{i}]")
    cur = f"o{i}"

checks = [c for c in cues if isinstance(c[0], str)]
cues = [c for c in cues if not isinstance(c[0], str)]
if checks:
    end = checks[-1][2]
    add_layer("chk_off.png", checks[0][1] + 0.05, end, CAP_Y, SLIDE)
    lit = 0
    for cap, a, b in checks:
        for k in range(lit + 1, int(cap[1:]) + 1):
            add_layer(f"chk_on{k}.png", a + 0.12, end, CAP_Y, 10, 0.22)
        lit = int(cap[1:])
for cap, a, b in cues:
    add_layer(f"cap{cap:02d}.png", a + 0.05, b if b < TOTAL - 0.01 else TOTAL + FADE_OUT + 0.1, CAP_Y, SLIDE)
for beat, a, b in beats:
    add_layer(f"prog{beat}.png", a, b if b < TOTAL - 0.01 else TOTAL + FADE_OUT + 0.1, PROG_Y, 0)
layer_inputs.extend(["-framerate", "60", "-i", os.path.join(LAYERS, "end", "%04d.png")])
fc.append(f"[{cur}]format=yuv420p,settb=AVTB,fps=60[main]")
fc.append(f"[{extra}:v]format=yuv420p,settb=AVTB,fps=60[end]")
fc.append(f"[main][end]xfade=transition=fade:duration={XFADE}:offset={TOTAL - XFADE:.3f}[out]")
TOTAL_OUT = TOTAL - XFADE + END

print(f"total {TOTAL_OUT:.2f}s (end card from {TOTAL - XFADE:.2f}s)")
for cap, a, b in sorted(cues + checks, key=lambda c: c[1]):
    print(f"  {a:6.2f}-{b:6.2f}  {cap if isinstance(cap, str) else CAPTIONS[cap]}")
graph = ";\n".join(fc)
open(OUT + ".filter.txt", "w").write(graph)
common = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-stats", "-y", *inputs, *layer_inputs,
          "-/filter_complex", OUT + ".filter.txt", "-map", "[out]", "-an"]
if STILL:
    subprocess.run([*common, "-ss", STILL[0], "-frames:v", "1", STILL[1]], check=True)
else:
    subprocess.run([*common, "-t", f"{TOTAL_OUT:.3f}", "-r", "60", "-c:v", "libx264", "-preset", "medium", "-crf", "16",
                    "-profile:v", "high", "-level", "5.2", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], check=True)
