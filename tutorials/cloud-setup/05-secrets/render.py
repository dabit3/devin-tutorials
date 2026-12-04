#!/usr/bin/env python3
"""
Fresh, minimal 4K 60fps post-production renderer for Cloud Setup Tutorial 05: Secrets.
Reads raw.mp4 + events.json from capture.mjs, applies smooth eased camera zooms/pans,
composites a clean vector-crisp cursor with subtle click ripples, and encodes a silent
3840x2160 60fps H.264 MP4 + a full-frame 4K PNG still.

Usage:
  python3 render.py /tmp/cs05_work /tmp/cs05_work/05-secrets.mp4 /tmp/cs05_work/05-secrets-still.png
"""

import json
import math
import os
import subprocess
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 3840, 2160
FPS = 60
SYNC_OFFSET = 0.65  # avfoundation buffer lead relative to capture.mjs t0


def ease_in_out_cubic(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return 4 * u * u * u if u < 0.5 else 1 - pow(-2 * u + 2, 3) / 2


def ease_out_cubic(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return 1 - pow(1 - u, 3)


def build_cursor_sprite(scale: float = 1.0) -> tuple[Image.Image, tuple[int, int]]:
    """Minimal monochrome macOS-style arrow cursor with soft shadow (fresh, crisp at 4K)."""
    # Render at 2x then downsample for razor-sharp antialiasing
    s = 2 * scale
    cw, ch = int(64 * s), int(76 * s)
    ox, oy = int(12 * s), int(10 * s)

    pts = [
        (0, 0),
        (0, 38),
        (9.5, 29.5),
        (16.5, 44.5),
        (21.5, 42.2),
        (14.5, 27.5),
        (26.5, 27.0),
    ]
    poly = [(ox + x * s, oy + y * s) for x, y in pts]

    # Soft drop shadow
    sh = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.polygon([(x, y + 3 * s) for x, y in poly], fill=(0, 0, 0, 145))
    sh = sh.filter(ImageFilter.GaussianBlur(radius=3.5 * s))

    # Crisp dark fill with clean white outline
    fg = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    fd.polygon(poly, fill=(18, 18, 20, 255), outline=(250, 250, 252, 255))
    # Thicker white rim
    for i in range(len(poly)):
        p1 = poly[i]
        p2 = poly[(i + 1) % len(poly)]
        fd.line([p1, p2], fill=(250, 250, 252, 255), width=max(2, int(2.6 * s)))

    out = Image.alpha_composite(sh, fg)
    out = out.resize((cw // 2, ch // 2), Image.Resampling.LANCZOS)
    return out, (ox // 2, oy // 2)


def sample_camera(t: float, keyframes: list[tuple[float, float, float, float]]) -> tuple[float, float, float]:
    """Interpolate (scale, cx, cy) across keyframes [(t, scale, cx, cy), ...]."""
    if t <= keyframes[0][0]:
        return keyframes[0][1], keyframes[0][2], keyframes[0][3]
    for i in range(len(keyframes) - 1):
        t0, s0, x0, y0 = keyframes[i]
        t1, s1, x1, y1 = keyframes[i + 1]
        if t <= t1:
            u = ease_in_out_cubic((t - t0) / max(1e-6, t1 - t0))
            return (
                s0 + (s1 - s0) * u,
                x0 + (x1 - x0) * u,
                y0 + (y1 - y0) * u,
            )
    return keyframes[-1][1], keyframes[-1][2], keyframes[-1][3]


def sample_cursor(t: float, samples: list[dict], appear_t: float, disappear_t: float):
    """Return (x, y, alpha) in 4K raw coordinates, or None if hidden."""
    if not samples or t < appear_t or t > disappear_t + 0.35:
        return None
    alpha = 1.0
    if t < appear_t + 0.25:
        alpha = ease_out_cubic((t - appear_t) / 0.25)
    elif t > disappear_t:
        alpha = max(0.0, 1.0 - (t - disappear_t) / 0.35)

    if t <= samples[0]["t"]:
        return samples[0]["x"], samples[0]["y"], alpha
    if t >= samples[-1]["t"]:
        return samples[-1]["x"], samples[-1]["y"], alpha

    # Binary search
    lo, hi = 0, len(samples) - 1
    while lo + 1 < hi:
        mid = (lo + hi) // 2
        if samples[mid]["t"] <= t:
            lo = mid
        else:
            hi = mid
    a, b = samples[lo], samples[hi]
    dt = b["t"] - a["t"]
    u = (t - a["t"]) / dt if dt > 1e-6 else 0.0
    return a["x"] + (b["x"] - a["x"]) * u, a["y"] + (b["y"] - a["y"]) * u, alpha


def clamp_crop(scale: float, cx: float, cy: float) -> tuple[float, float, float, float]:
    """Return (x0, y0, x1, y1) crop box in 3840x2160 clamped inside the frame."""
    cw = W / scale
    ch = H / scale
    x0 = max(0.0, min(W - cw, cx - cw / 2.0))
    y0 = max(0.0, min(H - ch, cy - ch / 2.0))
    return x0, y0, x0 + cw, y0 + ch


def main():
    if len(sys.argv) < 4:
        print("Usage: render.py <work_dir> <out_mp4> <out_still_png>")
        sys.exit(1)

    work_dir, out_mp4, out_still = sys.argv[1], sys.argv[2], sys.argv[3]
    raw_mp4 = os.path.join(work_dir, "raw.mp4")
    events_path = os.path.join(work_dir, "events.json")
    ev = json.load(open(events_path))

    # Shift all event timestamps to match avfoundation video timeline
    marks = {k: (v + SYNC_OFFSET if isinstance(v, (int, float)) else v) for k, v in ev["marks"].items()}
    cursor_samples = [{"t": c["t"] + SYNC_OFFSET, "x": c["x"], "y": c["y"]} for c in ev["cursor"]]
    clicks = [{"t": c["t"] + SYNC_OFFSET, "x": c["x"], "y": c["y"], "name": c.get("name", "")} for c in ev["clicks"]]

    # Probe exact raw duration
    dur_str = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", raw_mp4
    ]).decode().strip()
    raw_dur = float(dur_str)

    # Trim final duration: start at clean frame 0 (0.10s into raw to skip any initial VFR settle)
    # and end 1.6s after sendConfirmed so the video is tight (~14.5s) and never static >1.5s
    t_start = 0.10
    t_end = min(raw_dur - 0.15, (marks.get("sendConfirmed") or 13.2) + 1.65)
    out_dur = t_end - t_start
    n_frames = int(round(out_dur * FPS))
    print(f"Rendering {n_frames} frames ({out_dur:.2f}s @ {FPS}fps) from [{t_start:.2f}s .. {t_end:.2f}s]")

    # Smooth eased camera keyframes in raw video time: (t, scale, center_x, center_y)
    # Every beat smoothly guides the eye onto the one thing that matters:
    #   1. Clean full frame -> zoom into Secrets panel grouped by .env & .env.local (all unselected)
    #   2. Push into secret detail + Value field & eye icon as fake value reveals
    #   3. Return to list framing both checkboxes and bottom bar as 2 of 5 are selected
    #   4. Gentle move to "Send to Devin Cloud" -> ease to left chat showing "Secrets · Sent" + "Cloud setup run · Sent"
    keyframes = [
        (0.00, 1.00, 1920, 1080),
        (0.75, 1.00, 1920, 1080),
        (1.90, 1.38, 2880, 760),
        (2.55, 1.38, 2880, 760),
        (3.45, 1.62, 2880, 760),
        (4.45, 1.65, 2860, 770),
        (6.05, 1.58, 2860, 760),
        (7.45, 1.20, 2900, 1260),
        (9.95, 1.20, 2900, 1260),
        (11.35, 1.38, 3100, 1520),
        (12.05, 1.44, 3100, 1520),
        (13.15, 1.24, 1240, 680),
        (16.00, 1.20, 1240, 680),
    ]

    appear_t = marks["cursorAppear"]
    disappear_t = marks["sendClick"] + 0.35

    cursor_img, (hot_x, hot_y) = build_cursor_sprite(scale=1.05)

    # Decode raw.mp4 as exact 60fps CFR stream starting at t_start
    dec_cmd = [
        "ffmpeg", "-v", "error",
        "-ss", f"{t_start:.4f}",
        "-i", raw_mp4,
        "-vf", f"fps={FPS}",
        "-frames:v", str(n_frames),
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    enc_cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
        "-i", "-",
        "-an",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        out_mp4,
    ]

    dec = subprocess.Popen(dec_cmd, stdout=subprocess.PIPE)
    enc = subprocess.Popen(enc_cmd, stdin=subprocess.PIPE)

    frame_bytes = W * H * 3
    select2_t = marks.get("select2")
    send_click_t = marks.get("sendClick")
    if isinstance(select2_t, (int, float)) and isinstance(send_click_t, (int, float)):
        still_target_t = min(select2_t + 0.55, send_click_t - 0.15)
        if still_target_t < select2_t:
            still_target_t = (select2_t + send_click_t) / 2.0
    elif isinstance(send_click_t, (int, float)):
        still_target_t = send_click_t - 0.50
    else:
        still_target_t = 10.65
    still_target_t = max(t_start, min(t_end - 1.0 / FPS, still_target_t))
    still_saved = False

    for fi in range(n_frames):
        buf = dec.stdout.read(frame_bytes)
        if len(buf) < frame_bytes:
            break
        t = t_start + fi / FPS
        img = Image.frombytes("RGB", (W, H), buf)

        # 1. Composite subtle click ripple + crisp cursor onto raw 4K frame
        cur = sample_cursor(t, cursor_samples, appear_t, disappear_t)
        active_ripples = [c for c in clicks if 0.0 <= (t - c["t"]) <= 0.34]

        if cur is not None or active_ripples:
            overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            draw = ImageDraw.Draw(overlay)
            for c in active_ripples:
                u = (t - c["t"]) / 0.34
                r = 12 + 34 * ease_out_cubic(u)
                a = int(130 * (1.0 - u) * (1.0 - u))
                draw.ellipse(
                    (c["x"] - r, c["y"] - r, c["x"] + r, c["y"] + r),
                    outline=(255, 255, 255, a),
                    width=3,
                )
            if cur is not None:
                cx_p, cy_p, alpha = cur
                spr = cursor_img
                if alpha < 0.999:
                    r_ch, g_ch, b_ch, a_ch = spr.split()
                    a_ch = a_ch.point(lambda v: int(v * alpha))
                    spr = Image.merge("RGBA", (r_ch, g_ch, b_ch, a_ch))
                overlay.alpha_composite(spr, (int(round(cx_p - hot_x)), int(round(cy_p - hot_y))))
            img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")

        # 2. Apply smooth eased camera zoom & pan
        scale, cam_x, cam_y = sample_camera(t, keyframes)
        if scale > 1.0005:
            x0, y0, x1, y1 = clamp_crop(scale, cam_x, cam_y)
            img = img.crop((x0, y0, x1, y1)).resize((W, H), Image.Resampling.BICUBIC)

        # Save one representative full-frame 4K PNG still
        if not still_saved and t >= still_target_t:
            img.save(out_still, "PNG", optimize=True)
            still_saved = True
            print(f"Saved still at t={t:.2f}s -> {out_still}")

        enc.stdin.write(img.tobytes())
        if fi % 120 == 0:
            print(f"  frame {fi}/{n_frames} (t={t:.2f}s, scale={scale:.2f})")

    dec.stdout.close()
    dec.wait()
    enc.stdin.close()
    enc.wait()
    if enc.returncode != 0:
        raise RuntimeError(f"ffmpeg encode failed with code {enc.returncode}")
    print("Done ->", out_mp4)


if __name__ == "__main__":
    main()
