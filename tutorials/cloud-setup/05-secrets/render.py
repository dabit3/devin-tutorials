#!/usr/bin/env python3
"""
Fresh, minimal 4K 60fps post-production renderer for Cloud Setup Tutorial 05: Secrets.
Reads Desktop raw.mp4 + events.json (and optional Devin Cloud web app cloud_raw.mp4 +
cloud_events.json) from work_dir, keeps one fixed full-screen 16:9 framing per shot
(zero digital zoom, crop, or pan), hard-cuts between Desktop and Devin Cloud, composites
a clean vector-crisp cursor with subtle click ripples, and encodes a silent 3840x2160
60fps H.264 MP4 + a full-frame 4K PNG still.

Usage:
  python3 render.py /tmp/cs05_work /tmp/cs05_work/05-secrets.mp4 /tmp/cs05_work/05-secrets-still.png
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFilter

W, H = 3840, 2160
FPS = 60
SYNC_OFFSET = 0.65  # avfoundation buffer lead relative to capture script t0


def ease_out_cubic(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return 1 - pow(1 - u, 3)


def build_cursor_sprite(scale: float = 1.0) -> tuple[Image.Image, tuple[int, int]]:
    """Minimal monochrome macOS-style arrow cursor with soft shadow (fresh, crisp at 4K)."""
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

    sh = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.polygon([(x, y + 3 * s) for x, y in poly], fill=(0, 0, 0, 145))
    sh = sh.filter(ImageFilter.GaussianBlur(radius=3.5 * s))

    fg = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    fd.polygon(poly, fill=(18, 18, 20, 255), outline=(250, 250, 252, 255))
    for i in range(len(poly)):
        p1 = poly[i]
        p2 = poly[(i + 1) % len(poly)]
        fd.line([p1, p2], fill=(250, 250, 252, 255), width=max(2, int(2.6 * s)))

    out = Image.alpha_composite(sh, fg)
    out = out.resize((cw // 2, ch // 2), Image.Resampling.LANCZOS)
    return out, (ox // 2, oy // 2)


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


def probe_duration(path: str) -> float:
    dur_str = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", path
    ]).decode().strip()
    return float(dur_str)


def render_segment(
    raw_mp4: str,
    events_path: str,
    enc_stdin,
    cursor_img: Image.Image,
    hot_xy: tuple[int, int],
    *,
    label: str,
    t_start: float,
    t_end: float,
    appear_t: float,
    disappear_t: float,
    still_target_t: float | None = None,
    out_still: str | None = None,
) -> int:
    with open(events_path) as f:
        ev = json.load(f)

    cursor_samples = [{"t": c["t"] + SYNC_OFFSET, "x": c["x"], "y": c["y"]} for c in ev["cursor"]]
    clicks = [{"t": c["t"] + SYNC_OFFSET, "x": c["x"], "y": c["y"], "name": c.get("name", "")} for c in ev["clicks"]]

    out_dur = max(0.0, t_end - t_start)
    n_frames = int(round(out_dur * FPS))
    print(f"[{label}] Rendering {n_frames} frames ({out_dur:.2f}s @ {FPS}fps) from [{t_start:.2f}s .. {t_end:.2f}s]")

    dec_cmd = [
        "ffmpeg", "-v", "error",
        "-ss", f"{t_start:.4f}",
        "-i", raw_mp4,
        "-vf", f"fps={FPS}",
        "-frames:v", str(n_frames),
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    dec = subprocess.Popen(dec_cmd, stdout=subprocess.PIPE)
    frame_bytes = W * H * 3
    hot_x, hot_y = hot_xy
    still_saved = False
    written = 0

    for fi in range(n_frames):
        buf = dec.stdout.read(frame_bytes)
        if len(buf) < frame_bytes:
            break
        t = t_start + fi / FPS
        img = Image.frombytes("RGB", (W, H), buf)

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

        if out_still and still_target_t is not None and not still_saved and t >= still_target_t:
            img.save(out_still, "PNG", optimize=True)
            still_saved = True
            print(f"[{label}] Saved still at t={t:.2f}s -> {out_still}")

        enc_stdin.write(img.tobytes())
        written += 1
        if fi % 120 == 0:
            print(f"  [{label}] frame {fi}/{n_frames} (t={t:.2f}s)")

    dec.stdout.close()
    dec.wait()
    return written


def render_plain_segment(
    raw_mp4: str,
    enc_stdin,
    *,
    label: str,
    t_start: float,
    t_end: float,
) -> int:
    duration = t_end - t_start
    n_frames = int(round(duration * FPS))
    print(f"[{label}] Rendering {n_frames} frames ({duration:.2f}s @ {FPS}fps) from [{t_start:.2f}s .. {t_end:.2f}s]")

    dec_cmd = [
        "ffmpeg", "-v", "error",
        "-ss", f"{t_start:.6f}",
        "-i", raw_mp4,
        "-t", f"{duration + 0.1:.6f}",
        "-vf", f"fps={FPS},scale={W}:{H}:flags=lanczos",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    dec = subprocess.Popen(dec_cmd, stdout=subprocess.PIPE)
    frame_bytes = W * H * 3
    written = 0

    for fi in range(n_frames):
        raw = dec.stdout.read(frame_bytes)
        if len(raw) < frame_bytes:
            break
        enc_stdin.write(raw)
        written += 1
        if fi % 120 == 0:
            print(f"  [{label}] frame {fi}/{n_frames} (t={t_start + fi / FPS:.2f}s)")

    dec.stdout.close()
    dec.wait()
    return written


def main():
    if len(sys.argv) < 4:
        print("Usage: render.py <work_dir> <out_mp4> <out_still_png>")
        sys.exit(1)

    work_dir, out_mp4, out_still = sys.argv[1], sys.argv[2], sys.argv[3]
    local_mp4 = os.path.join(work_dir, "local_raw.mp4")
    raw_mp4 = os.path.join(work_dir, "raw.mp4")
    events_path = os.path.join(work_dir, "events.json")
    cloud_mp4 = os.path.join(work_dir, "cloud_raw.mp4")
    cloud_events_path = os.path.join(work_dir, "cloud_events.json")

    with open(events_path) as f:
        ev = json.load(f)
    marks = {k: (v + SYNC_OFFSET if isinstance(v, (int, float)) else v) for k, v in ev["marks"].items()}
    raw_dur = probe_duration(raw_mp4)

    has_local = os.path.exists(local_mp4)
    has_cloud = os.path.exists(cloud_mp4) and os.path.exists(cloud_events_path)
    if has_cloud:
        desktop_mtime = max(os.path.getmtime(raw_mp4), os.path.getmtime(events_path))
        cloud_mtime = min(os.path.getmtime(cloud_mp4), os.path.getmtime(cloud_events_path))
        if cloud_mtime < desktop_mtime:
            sys.exit(
                "Refusing to render: cloud_raw.mp4 / cloud_events.json are older than raw.mp4 / events.json. "
                "Re-run capture_cloud.mjs for the new Desktop take or remove stale cloud_* files."
            )

    # Shot 1 (Devin Desktop): clean Frame 0 through Sent confirmation
    t1_start = 0.10
    post_confirm_hold = 1.45 if has_cloud else 1.65
    t1_end = min(raw_dur - 0.15, (marks.get("sendConfirmed") or 13.2) + post_confirm_hold)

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
    still_target_t = max(t1_start, min(t1_end - 1.0 / FPS, still_target_t))

    cursor_img, hot_xy = build_cursor_sprite(scale=1.15)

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
    enc = subprocess.Popen(enc_cmd, stdin=subprocess.PIPE)

    total_frames = 0
    if has_local:
        local_dur = probe_duration(local_mp4)
        t0_start = 0.15
        t0_end = min(local_dur - 0.15, 4.15)
        total_frames += render_plain_segment(
            local_mp4,
            enc.stdin,
            label="local",
            t_start=t0_start,
            t_end=t0_end,
        )

    total_frames += render_segment(
        raw_mp4,
        events_path,
        enc.stdin,
        cursor_img,
        hot_xy,
        label="desktop",
        t_start=t1_start,
        t_end=t1_end,
        appear_t=marks["cursorAppear"],
        disappear_t=marks["sendClick"] + 0.35,
        still_target_t=still_target_t,
        out_still=out_still,
    )

    if has_cloud:
        with open(cloud_events_path) as f:
            cev = json.load(f)
        cmarks = {k: (v + SYNC_OFFSET if isinstance(v, (int, float)) else v) for k, v in cev["marks"].items()}
        cloud_dur = probe_duration(cloud_mp4)
        t2_start = 0.15
        t2_end = min(cloud_dur - 0.15, (cmarks.get("searchDone") or cloud_dur) + 1.85)
        total_frames += render_segment(
            cloud_mp4,
            cloud_events_path,
            enc.stdin,
            cursor_img,
            hot_xy,
            label="cloud",
            t_start=t2_start,
            t_end=t2_end,
            appear_t=cmarks["cursorAppear"],
            disappear_t=cmarks.get("cursorHide") or (cmarks["searchClick"] + 0.25),
        )

    enc.stdin.close()
    enc.wait()
    if enc.returncode != 0:
        raise RuntimeError(f"ffmpeg encode failed with code {enc.returncode}")
    print(f"Done -> {out_mp4} ({total_frames} frames, {total_frames / FPS:.2f}s)")


if __name__ == "__main__":
    main()
