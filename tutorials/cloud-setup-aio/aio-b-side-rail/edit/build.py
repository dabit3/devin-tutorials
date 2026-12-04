#!/usr/bin/env python3
"""build.py edit.json out.mp4 [--still t still.png]

Cuts the raw takes (hard cuts, optional speed-ups to skip waiting), places the footage at a fixed size
in a rounded frame on the left of a near-black 4K canvas, and composites the side rail from rail.py.
The footage never moves or scales over time; only the rail text animates.
"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import rail

CW, CH, FPS = 3840, 2160, 60
FW, FH = 2816, 1584                 # footage box: 73% of the canvas width, 16:9
FX, FY = 120, (CH - FH) // 2
RAD = 44
RX = FX + FW + 64                   # rail x
BG = rail.BG


def rounded(size, radius, fill, bg, ss=4):
    w, h = size
    im = Image.new('RGBA', (w * ss, h * ss), bg)
    ImageDraw.Draw(im).rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], radius * ss, fill=fill)
    return im.resize(size, Image.LANCZOS)


def assets(tmp):
    canvas = Image.new('RGB', (CW, CH), BG)
    edge = rounded((FW + 4, FH + 4), RAD + 2, (40, 40, 45, 255), (0, 0, 0, 0))
    canvas.paste(edge, (FX - 2, FY - 2), edge)
    canvas.save(f'{tmp}/canvas.png')
    rounded((FW, FH), RAD, (255, 255, 255, 255), (0, 0, 0, 255)).convert('L').save(f'{tmp}/mask.png')


def plan(spec):
    t, cues = 0.0, []
    for s in spec['segments']:
        if 'cue' in s:
            cues.append([round(t, 3), s['cue'][0], s['cue'][1]])
        s['len'] = (s['out'] - s['in']) / s.get('speed', 1)
        t += s['len']
    return t, cues


def main():
    spec = json.load(open(sys.argv[1]))
    takes = os.path.expanduser(spec['takes'])
    dur, cues = plan(spec)
    rspec = {'title': spec['title'], 'items': spec['items'], 'duration': dur, 'cues': cues}
    tmp = tempfile.mkdtemp()
    json.dump(rspec, open(f'{tmp}/rail.json', 'w'))
    assets(tmp)
    if '--still' in sys.argv:
        t, png = float(sys.argv[sys.argv.index('--still') + 1]), sys.argv[sys.argv.index('--still') + 2]
        acc = 0.0
        for s in spec['segments']:
            if t < acc + s['len']: break
            acc += s['len']
        src_t = s['in'] + (t - acc) * s.get('speed', 1)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(src_t), '-i', f"{takes}/{s['src']}", '-frames:v', '1',
                        '-vf', f'scale={FW}:{FH}:flags=lanczos', f'{tmp}/f.png'], check=True)
        out = Image.open(f'{tmp}/canvas.png').convert('RGB')
        out.paste(Image.open(f'{tmp}/f.png').convert('RGB'), (FX, FY), Image.open(f'{tmp}/mask.png'))
        out.paste(rail.Rail(rspec).frame(t), (RX, 0))
        out.save(png)
        print(png); return
    srcs = sorted({s['src'] for s in spec['segments']})
    args = ['ffmpeg', '-v', 'error', '-stats', '-y', '-loop', '1', '-framerate', str(FPS), '-i', f'{tmp}/canvas.png',
            '-loop', '1', '-framerate', str(FPS), '-i', f'{tmp}/mask.png',
            '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{rail.W}x{rail.H}', '-framerate', str(FPS), '-i', 'pipe:0']
    for x in srcs:
        args += ['-i', f'{takes}/{x}']
    f, parts = [], []
    for i, s in enumerate(spec['segments']):
        n = 3 + srcs.index(s['src'])
        f.append(f"[{n}:v]trim={s['in']}:{s['out']},setpts=(PTS-STARTPTS)/{s.get('speed', 1)},fps={FPS},"
                 f"scale={FW}:{FH}:flags=lanczos,format=yuv420p,setsar=1[s{i}]")
        parts.append(f'[s{i}]')
    f.append(f"{''.join(parts)}concat=n={len(parts)}:v=1:a=0,format=rgba[v]")
    f.append("[1:v]format=gray[m]")
    f.append("[v][m]alphamerge[fv]")
    f.append(f"[0:v][fv]overlay={FX}:{FY}:shortest=1[c]")
    f.append(f"[c][2:v]overlay={RX}:0:shortest=1,format=yuv420p[out]")
    args += ['-filter_complex', ';'.join(f), '-map', '[out]', '-an', '-t', f'{dur:.3f}', '-r', str(FPS),
             '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
             '-movflags', '+faststart', sys.argv[2]]
    r = subprocess.Popen([sys.executable, f'{HERE}/rail.py', f'{tmp}/rail.json'], stdout=subprocess.PIPE)
    p = subprocess.Popen(args, stdin=r.stdout)
    r.stdout.close()                # ffmpeg owns the pipe; if it exits early, rail.py gets EPIPE instead of blocking
    code = p.wait()
    r.wait()
    sys.exit(code or r.returncode)


if __name__ == '__main__':
    main()
