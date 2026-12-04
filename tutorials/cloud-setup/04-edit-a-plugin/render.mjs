#!/usr/bin/env node
/**
 * Tutorial 04: Edit a bundled plugin (/cloud-setup)
 * Post-production renderer:
 *   - Reads /tmp/cs04-raw.mp4 (3840x2160 @ 60fps real Devin Desktop capture)
 *   - Applies smooth cubic-eased camera choreography across the real UI beats
 *   - Adds a minimal 3px bottom progress hairline (no captions, no _kit, no audio)
 *   - Outputs:
 *       /tmp/04-edit-a-plugin.mp4       (3840x2160, 60fps, H.264, silent)
 *       /tmp/04-edit-a-plugin-still.png (3840x2160 full-frame still)
 */

import fs from "node:fs";
import { execFileSync } from "node:child_process";

const RAW_MP4 = process.env.RAW_MP4 || "/tmp/cs04-raw.mp4";
const EVENTS_JSON = process.env.EVENTS_JSON || "/tmp/cs04-events.json";
const OUT_MP4 = process.env.OUT_MP4 || "/tmp/04-edit-a-plugin.mp4";
const OUT_PNG = process.env.OUT_PNG || "/tmp/04-edit-a-plugin-still.png";

const W = 3840;
const H = 2160;
const FPS = 60;

// Trim lead-in before t0 so Frame 0 matches start_clean_list cleanly
const TRIM_START = 0.85;
const TOTAL_DUR = 15.8;

// Camera keyframes: [timeSec, zoom, centerX (0..1), centerY (0..1)]
const KEYFRAMES = [
  [0.0,  1.00, 0.50, 0.50], // Spotless Frame 0: full /cloud-setup + Bundled plugins list
  [0.85, 1.02, 0.52, 0.49], // Subtle living drift before first click
  [1.75, 1.44, 0.79, 0.33], // Glide onto plugin detail panel
  [3.05, 1.52, 0.79, 0.37], // Focus Edit form (Name / Version / Description / Logo)
  [6.65, 1.52, 0.79, 0.41], // Follow typing down to Logo link & Save
  [8.10, 1.46, 0.79, 0.37], // Reveal saved Cognition logo + header + Skills Add
  [10.95, 1.50, 0.79, 0.43], // Focus Skills add (/cs04-release-notes) & remove (/cs04-legacy-lint)
  [12.40, 1.06, 0.54, 0.50], // Pull back for Done -> updated list -> Send to Devin Cloud
  [14.20, 1.38, 0.29, 0.39], // Glide to left pane for green Sent / Cloud setup run card
  [15.80, 1.32, 0.31, 0.41], // Gentle breathing hold on Sent confirmation
];

/**
 * Builds a piecewise cubic smoothstep FFmpeg expression over time variable `T`
 * where T = on / FPS.
 */
function buildPiecewiseExpr(colIdx) {
  const T = `(on/${FPS})`;
  // Nested if(lt(T, t1), lerp(v0, v1, smoothstep((T-t0)/(t1-t0))), ...)
  let expr = `${KEYFRAMES[KEYFRAMES.length - 1][colIdx].toFixed(4)}`;
  for (let i = KEYFRAMES.length - 2; i >= 0; i--) {
    const [t0] = KEYFRAMES[i];
    const [t1] = KEYFRAMES[i + 1];
    const v0 = KEYFRAMES[i][colIdx];
    const v1 = KEYFRAMES[i + 1][colIdx];
    const dt = (t1 - t0).toFixed(4);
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
  if (fs.existsSync(EVENTS_JSON)) {
    const ev = JSON.parse(fs.readFileSync(EVENTS_JSON, "utf8"));
    console.log(`Loaded ${ev.events.length} events from ${EVENTS_JSON}`);
  }

  const zExpr = buildPiecewiseExpr(1);
  const cxExpr = buildPiecewiseExpr(2);
  const cyExpr = buildPiecewiseExpr(3);

  // Clamp top-left (x, y) inside valid [0, iw - iw/zoom] x [0, ih - ih/zoom]
  const xExpr = `clip(${cxExpr}*iw-iw/zoom/2,0,iw-iw/zoom)`;
  const yExpr = `clip(${cyExpr}*ih-ih/zoom/2,0,ih-ih/zoom)`;

  // Minimal 3px translucent bottom progress hairline
  const progWidth = `max(2,round(${W}*t/${TOTAL_DUR.toFixed(3)}))`;

  const filterComplex = [
    `[0:v]trim=start=${TRIM_START}:duration=${TOTAL_DUR},setpts=PTS-STARTPTS,fps=${FPS}[v0]`,
    `[v0]zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=1:s=${W}x${H}:fps=${FPS}[vcam]`,
    `[vcam]drawbox=x=0:y=${H - 3}:w='${progWidth}':h=3:color=white@0.24:t=fill[vout]`,
  ].join(";");

  console.log("Rendering 4K 60fps H.264 MP4 ->", OUT_MP4);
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

  // Extract one full-frame 3840x2160 PNG still from the rendered video
  // t=10.6s frames the edited cs04-checkout-toolkit plugin (Cognition logo, description, clean skills)
  console.log("Extracting full-frame 4K PNG still ->", OUT_PNG);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss", "10.6",
      "-i", OUT_MP4,
      "-frames:v", "1",
      OUT_PNG,
    ],
    { stdio: "inherit" }
  );

  console.log("Done!");
}

main();
