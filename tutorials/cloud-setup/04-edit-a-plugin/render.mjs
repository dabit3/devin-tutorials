#!/usr/bin/env node
/**
 * Tutorial 04: Edit a bundled plugin (/cloud-setup)
 * Post-production renderer:
 *   - Reads $OUT_DIR/cs04b-raw.mp4 (3840x2160 @ 60fps real Devin Desktop capture)
 *   - Derives timing dynamically from $OUT_DIR/cs04b-events.json
 *   - Applies smooth cubic-eased camera choreography across the real UI beats
 *   - Adds a minimal 3px bottom progress hairline animated with elapsed time `t`
 *   - Outputs:
 *       /tmp/04-edit-a-plugin.mp4       (3840x2160, 60fps, H.264, silent)
 *       /tmp/04-edit-a-plugin-still.png (3840x2160 full-frame still)
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const OUT_DIR = process.env.OUT_DIR || path.join(os.homedir(), ".cache", "cs04b-capture");
const RAW_MP4 = process.env.RAW_MP4 || path.join(OUT_DIR, "cs04b-raw.mp4");
const EVENTS_JSON = process.env.EVENTS_JSON || path.join(OUT_DIR, "cs04b-events.json");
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

/**
 * Builds a piecewise cubic smoothstep FFmpeg expression over time variable `T`
 * where T = on / FPS.
 */
function buildPiecewiseExpr(keyframes, colIdx) {
  const T = `(on/${FPS})`;
  let expr = `${keyframes[keyframes.length - 1][colIdx].toFixed(4)}`;
  for (let i = keyframes.length - 2; i >= 0; i--) {
    const [t0] = keyframes[i];
    const [t1] = keyframes[i + 1];
    const v0 = keyframes[i][colIdx];
    const v1 = keyframes[i + 1][colIdx];
    const dt = Math.max(0.05, t1 - t0).toFixed(4);
    const p = `clip((${T}-${t0.toFixed(4)})/${dt},0,1)`;
    const s = `(${p}*${p}*(3-2*${p}))`;
    const val = `(${v0.toFixed(4)}+${(v1 - v0).toFixed(4)}*${s})`;
    expr = `if(lt(${T},${t1.toFixed(4)}),${val},${expr})`;
  }
  return expr;
}

function main() {
  if (!fs.existsSync(RAW_MP4)) {
    throw new Error(`Missing raw capture: ${RAW_MP4}`);
  }
  const rawDur = probeDuration(RAW_MP4);
  const eventsData = fs.existsSync(EVENTS_JSON)
    ? JSON.parse(fs.readFileSync(EVENTS_JSON, "utf8"))
    : { events: [] };
  const evByName = Object.fromEntries(eventsData.events.map((e) => [e.name, e.t]));

  const endCapture = evByName.end_capture ?? rawDur;
  // Derive FFmpeg lead-in offset before t0 dynamically
  const trimStart = Math.max(0, Math.min(1.5, rawDur - endCapture));
  const sentTime = evByName.sent_confirmed ?? (endCapture - 1.4);
  const totalDur = Math.min(rawDur - trimStart, Math.min(16.0, sentTime + 1.45));

  const tRow = evByName.click_plugin_row ?? 0.95;
  const tEdit = evByName.click_edit ?? 2.1;
  const tSave = evByName.click_save ?? 6.5;
  const tAdd = evByName.click_add_skill ?? 7.7;
  const tDone = evByName.click_done ?? 10.7;
  const tSend = evByName.click_send ?? 11.9;

  // Camera keyframes: [timeSec, zoom, centerX (0..1), centerY (0..1)]
  const keyframes = [
    [0.0,                 1.00, 0.50, 0.50], // Spotless Frame 0: full /cloud-setup + Bundled plugins list
    [tRow - 0.15,         1.02, 0.52, 0.49], // Subtle drift before first click
    [tRow + 0.75,         1.44, 0.79, 0.33], // Glide onto plugin detail panel
    [tEdit + 0.85,        1.52, 0.79, 0.37], // Focus Edit form (Name / Version / Description / Logo)
    [tSave - 0.15,        1.52, 0.79, 0.41], // Follow typing down to Logo link & Save
    [tAdd + 0.10,         1.46, 0.79, 0.37], // Reveal saved Cognition logo + header + Skills Add
    [tDone - 0.25,        1.50, 0.79, 0.43], // Focus Skills add (/cs04b-release-notes) & remove (/cs04b-legacy-lint)
    [tSend - 0.10,        1.06, 0.54, 0.50], // Pull back for Done -> updated list -> Send to Devin Cloud
    [sentTime - 0.20,     1.38, 0.29, 0.39], // Glide to left pane for green Sent / Cloud setup run card
    [totalDur,            1.32, 0.31, 0.41], // Gentle breathing hold on Sent confirmation
  ];

  const zExpr = buildPiecewiseExpr(keyframes, 1);
  const cxExpr = buildPiecewiseExpr(keyframes, 2);
  const cyExpr = buildPiecewiseExpr(keyframes, 3);

  const xExpr = `clip(${cxExpr}*iw-iw/zoom/2,0,iw-iw/zoom)`;
  const yExpr = `clip(${cyExpr}*ih-ih/zoom/2,0,ih-ih/zoom)`;

  // Animate 3px translucent white bottom hairline cleanly from x=-W to x=0 using elapsed time `t`
  const filterComplex = [
    `[0:v]trim=start=${trimStart.toFixed(3)}:duration=${totalDur.toFixed(3)},setpts=PTS-STARTPTS,fps=${FPS}[v0]`,
    `[v0]zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=1:s=${W}x${H}:fps=${FPS}[vcam]`,
    `color=c=white@0.24:s=${W}x3:r=${FPS}:d=${totalDur.toFixed(3)},format=rgba[bar]`,
    `[vcam][bar]overlay=x='-${W}+${W}*t/${totalDur.toFixed(3)}':y=${H - 3}:shortest=1[vout]`,
  ].join(";");

  console.log(`Rendering ${totalDur.toFixed(2)}s 4K 60fps H.264 MP4 (trimStart=${trimStart.toFixed(2)}s) -> ${OUT_MP4}`);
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

  // Extract one full-frame 3840x2160 PNG still right after remove skill (clean updated plugin view)
  const stillTime = Math.max(1, (tDone - 0.55)).toFixed(2);
  console.log(`Extracting full-frame 4K PNG still at t=${stillTime}s -> ${OUT_PNG}`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss", stillTime,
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
