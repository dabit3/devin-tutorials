#!/usr/bin/env python3
"""rail.py <cues.json> [--png t out.png]: render the right-hand rail as raw RGB frames (RAIL_W x 2160, 60 fps) on stdout.

cues.json: {"title": str, "items": [str...], "duration": s, "cues": [[t, item_index, "one-line explanation"], ...]}
Only the text moves: the active heading brightens, past headings dim, the explanation under the active one fades/slides in.
"""
import json, sys, math
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 840, 2160, 60
BG = (10, 10, 11)
FONT = '/System/Library/Fonts/SFNS.ttf'
ACTIVE, PAST, FUTURE, DETAIL, TITLE = (246, 246, 248), (92, 92, 99), (66, 66, 72), (168, 168, 176), (110, 110, 118)
X = 64                       # text left edge inside the rail
HEAD, BODY, TSIZE = 76, 48, 40
GAP, DETAIL_GAP, LINE = 66, 22, 64
FADE = 0.9                   # seconds for every text transition: old line fades, rail settles, new line fades in


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([100, min(96, size / 2), 400, weight])
    return f


FH, FB, FT = font(HEAD, 620), font(BODY, 430), font(TSIZE, 520)


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def mix(a, b, k):
    return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))


def wrap(text, f, width):
    out, line = [], ''
    for w in text.split():
        t = (line + ' ' + w).strip()
        if f.getlength(t) <= width or not line:
            line = t
        else:
            out.append(line); line = w
    return out + [line] if line else out


def balanced(text, f, width):
    n, w = len(wrap(text, f, width)), width
    while w > 200 and len(wrap(text, f, w - 8)) == n:
        w -= 8
    return wrap(text, f, w)


class Rail:
    def __init__(self, spec):
        self.items, self.cues, self.title = spec['items'], spec['cues'], spec.get('title', '')
        self.dur = spec['duration']
        self.width = W - X - 48
        self.lines = [balanced(c[2], FB, self.width) for c in self.cues]

    def state(self, t):
        i = 0
        for k, c in enumerate(self.cues):
            if c[0] <= t: i = k
        return i

    def detail_h(self, k):
        return DETAIL_GAP + LINE * len(self.lines[k]) if self.lines[k] else 0

    def frame(self, t):
        img = Image.new('RGB', (W, H), BG)
        d = ImageDraw.Draw(img)
        k = self.state(t)
        u = (t - self.cues[k][0]) / FADE if k else 1.0
        p, out, inn = ease((u - 0.25) / 0.5), ease(u / 0.35), ease((u - 0.6) / 0.4)
        old, new = (self.cues[k - 1][1] if k else -1), self.cues[k][1]
        total = len(self.items) * HEAD * 1.2 + (len(self.items) - 1) * GAP + max(self.detail_h(j) for j in range(len(self.cues)))
        y = (H - total) / 2
        if self.title:
            d.text((X, y - 170), self.title, font=FT, fill=TITLE)
            d.line([(X, y - 100), (X + 72, y - 100)], fill=(54, 54, 60), width=4)
        for j, name in enumerate(self.items):
            def col(a):
                return ACTIVE if j == a else (PAST if j < a else FUTURE)
            on = (1 - p) * (j == old) + p * (j == new)
            c = mix(col(old), col(new), p) if old >= 0 else col(new)
            if on > 0.01:
                d.rounded_rectangle([X - 40, y + 14, X - 32, y + HEAD * 1.2 - 6], radius=4, fill=mix(BG, ACTIVE, on))
            d.text((X, y), name, font=FH, fill=c)
            y += HEAD * 1.2
            if j == old and out < 1:
                self.text_block(d, self.lines[k - 1], y + DETAIL_GAP - out * 20, 1 - out)
            if j == new:
                self.text_block(d, self.lines[k], y + DETAIL_GAP + (1 - inn) * 20, inn)
            y += (1 - p) * (self.detail_h(k - 1) if j == old else 0) + p * (self.detail_h(k) if j == new else 0)
            y += GAP
        return img

    def text_block(self, d, lines, y, a):
        if a <= 0.01: return
        for n, ln in enumerate(lines):
            d.text((X, y + n * LINE), ln, font=FB, fill=mix(BG, DETAIL, a))


def main():
    spec = json.load(open(sys.argv[1]))
    r = Rail(spec)
    if len(sys.argv) > 2 and sys.argv[2] == '--png':
        r.frame(float(sys.argv[3])).save(sys.argv[4]); return
    n = round(spec['duration'] * FPS)
    last_key, last = None, None
    out = sys.stdout.buffer
    for f in range(n):
        t = f / FPS
        k = r.state(t)
        settled = t - spec['cues'][k][0] > FADE + 0.05
        key = ('s', k) if settled else None
        if key is None or key != last_key:
            last = r.frame(t).tobytes(); last_key = key
        out.write(last)


if __name__ == '__main__':
    main()
