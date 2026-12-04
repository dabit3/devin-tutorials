#!/usr/bin/env node
/**
 * Tutorial 04: Edit a bundled plugin (/cloud-setup)
 * Post-production renderer:
 *   - Reads $OUT_DIR/cs04d-raw.mp4 (3840x2160 real Devin Desktop capture at fixed full-screen framing)
 *   - Normalizes VFR capture to CFR 60fps before beat trimming/speed-ups
 *   - Derives beat boundaries dynamically from $OUT_DIR/cs04d-events.json
 *   - Zero digital zoom, zero crop, zero pan (single fixed 16:9 full-screen framing throughout)
 *   - Adds a minimal 3px bottom progress hairline animated with elapsed time `t`
 *   - Outputs:
 *       /tmp/04-edit-a-plugin.mp4       (3840x2160, 60fps, H.264, silent)
 *       /tmp/04-edit-a-plugin-still.png (3840x2160 full-frame still)
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const OUT_DIR = process.env.OUT_DIR || path.join(os.homedir(), ".cache", "cs04d-capture");
const RAW_MP4 = process.env.RAW_MP4 || path.join(OUT_DIR, "cs04d-raw.mp4");
const EVENTS_JSON = process.env.EVENTS_JSON || path.join(OUT_DIR, "cs04d-events.json");
const OUT_MP4 = process.env.OUT_MP4 || "/tmp/04-edit-a-plugin.mp4";
const OUT_PNG = process.env.OUT_PNG || "/tmp/04-edit-a-plugin-still.png";

const W = 3840;
const H = 2160;
const FPS = 60;

function probeDuration(file) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file],
    { encoding: "utf8" }
  ).trim();
  return parseFloat(out);
}

function main() {
  if (!fs.existsSync(RAW_MP4)) {
    throw new Error(`Missing raw capture: ${RAW_MP4}`);
  }
  const rawDur = probeDuration(RAW_MP4);
  const eventsData = fs.existsSync(EVENTS_JSON)
    ? JSON.parse(fs.readFileSync(EVENTS_JSON, "utf8"))
    : { events: [] };
  const ev = Object.fromEntries(eventsData.events.map((e) => [e.name, e.t]));

  const endCapture = ev.end_capture ?? rawDur;
  const leadIn = Math.max(0, Math.min(2.0, rawDur - endCapture));
  const at = (t) => Math.max(0, Math.min(rawDur, leadIn + t));

  // Real UI beats: [startSec, endSec, maxOutputSec]
  // Segments longer than maxOutputSec are sped up smoothly; shorter segments play at 1.0x.
  const beats = [
    [at(0.0),                           at(ev.click_plugin_row ?? 1.0),    1.0],  // Clean Frame 0: Bundled plugins list
    [at(ev.click_plugin_row ?? 1.0),    at(ev.click_edit ?? 2.1),          1.1],  // Open plugin detail panel
    [at(ev.click_edit ?? 2.1),          at(ev.type_name ?? 3.5),           1.1],  // Open Edit form & clear name
    [at(ev.type_name ?? 3.5),           at(ev.click_save ?? 7.5),          3.4],  // Type name, description & logo URL
    [at(ev.click_save ?? 7.5),          at(ev.click_add_skill ?? 8.8),     1.2],  // Save -> Cognition logo + header
    [at(ev.click_add_skill ?? 8.8),     at(ev.select_added_skill ?? 9.8),  1.0],  // Open Skills +Add dropdown
    [at(ev.select_added_skill ?? 9.8),  at(ev.click_remove_skill ?? 11.0), 1.2],  // Add /cs04d-release-notes
    [at(ev.click_remove_skill ?? 11.0), at(ev.click_done ?? 12.2),         1.3],  // Remove /cs04d-legacy-lint (still beat)
    [at(ev.click_done ?? 12.2),         at(ev.click_send ?? 13.4),         1.2],  // Done -> updated Bundled plugins list
    [at(ev.click_send ?? 13.4),         at(ev.sent_confirmed ?? 14.8),     0.8],  // Trim network wait while Sending...
    [at(ev.sent_confirmed ?? 14.8),     rawDur,                            1.4],  // Hold on Bundled plugins Sent
  ].filter(([s, e]) => e - s > 0.05);

  const splitOutputs = beats.map((_, i) => `[in${i}]`).join("");
  const filterParts = [
    // Convert VFR screen capture to CFR 60fps first at native 3840x2160 (zero zoom, zero pan, zero crop)
    `[0:v]fps=${FPS},scale=${W}:${H}:flags=lanczos,split=${beats.length}${splitOutputs}`,
  ];
  const concatInputs = [];
  let totalDur = 0;
  let stillTime = 10.0;

  beats.forEach(([s, e, maxOut], idx) => {
    const srcDur = e - s;
    const outDur = Math.min(srcDur, maxOut);
    const speedFactor = outDur / srcDur;
    if (idx === 7) {
      // Mid-point of post-remove clean plugin detail view
      stillTime = totalDur + outDur * 0.55;
    }
    totalDur += outDur;
    filterParts.push(
      `[in${idx}]trim=start=${s.toFixed(3)}:end=${e.toFixed(3)},setpts=(PTS-STARTPTS)*${speedFactor.toFixed(5)}[s${idx}]`
    );
    concatInputs.push(`[s${idx}]`);
  });

  filterParts.push(
    `${concatInputs.join("")}concat=n=${beats.length}:v=1:a=0,fps=${FPS}[v0]`
  );
  filterParts.push(
    `color=c=white@0.24:s=${W}x3:r=${FPS}:d=${totalDur.toFixed(3)},format=rgba[bar]`
  );
  filterParts.push(
    `[v0][bar]overlay=x='-${W}+${W}*t/${totalDur.toFixed(3)}':y=${H - 3}:shortest=1[vout]`
  );

  const filterComplex = filterParts.join(";");
  console.log(`Rendering ${totalDur.toFixed(2)}s fixed-frame 4K 60fps H.264 MP4 (${beats.length} beats) -> ${OUT_MP4}`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", RAW_MP4,
      "-filter_complex", filterComplex,
      "-map", "[vout]",
      "-an",
      "-r", String(FPS),
      "-c:v", "libx264",
      "-profile:v", "high",
      "-level", "5.2",
      "-crf", "17",
      "-preset", "medium",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      OUT_MP4,
    ],
    { stdio: "inherit" }
  );

  // Extract one full-frame 3840x2160 PNG still from the clean updated plugin view
  console.log(`Extracting full-frame 4K PNG still at t=${stillTime.toFixed(2)}s -> ${OUT_PNG}`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss", stillTime.toFixed(2),
      "-i", OUT_MP4,
      "-frames:v", "1",
      "-update", "1",
      OUT_PNG,
    ],
    { stdio: "inherit" }
  );

  console.log("Done!");
}

main();
