#!/usr/bin/env node
/**
 * Tutorial 04: Edit a bundled plugin (Local setup -> /cloud-setup -> Devin Cloud)
 * Post-production renderer:
 *   - Reads $OUT_DIR/cs04e-ghostty-raw.mp4 (3840x2160 real Ghostty capture of local skills & rules)
 *   - Reads $OUT_DIR/cs04e-raw.mp4 (3840x2160 real Devin Desktop capture at fixed full-screen framing)
 *   - Optionally reads $OUT_DIR/cs04e-sent-tail.mp4 if the Sent confirmation tail was captured separately
 *   - Reads $OUT_DIR/cs04e-cloud-raw.mp4 (3840x2160 real frameless Devin Cloud web app capture)
 *   - Normalizes VFR captures to CFR 60fps before beat trimming/speed-ups
 *   - Hard-cuts: Ghostty local setup -> Devin Desktop /cloud-setup -> Devin Cloud web app
 *   - Zero digital zoom, zero crop, zero pan (single fixed 16:9 full-screen framing per shot)
 *   - Adds a minimal 3px bottom progress hairline animated with elapsed time `t`
 *   - Outputs:
 *       /tmp/04-edit-a-plugin.mp4       (3840x2160, 60fps, H.264, silent)
 *       /tmp/04-edit-a-plugin-still.png (3840x2160 full-frame still)
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const OUT_DIR = process.env.OUT_DIR || path.join(os.homedir(), ".cache", "cs04e-capture");
const GHOSTTY_RAW_MP4 = process.env.GHOSTTY_RAW_MP4 || path.join(OUT_DIR, "cs04e-ghostty-raw.mp4");
const RAW_MP4 = process.env.RAW_MP4 || path.join(OUT_DIR, "cs04e-raw.mp4");
const EVENTS_JSON = process.env.EVENTS_JSON || path.join(OUT_DIR, "cs04e-events.json");
const SENT_TAIL_MP4 = process.env.SENT_TAIL_MP4 || path.join(OUT_DIR, "cs04e-sent-tail.mp4");
const CLOUD_RAW_MP4 = process.env.CLOUD_RAW_MP4 || path.join(OUT_DIR, "cs04e-cloud-raw.mp4");
const CLOUD_EVENTS_JSON = process.env.CLOUD_EVENTS_JSON || path.join(OUT_DIR, "cs04e-cloud-events.json");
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
  if (!fs.existsSync(GHOSTTY_RAW_MP4)) {
    throw new Error(`Missing Ghostty opening capture: ${GHOSTTY_RAW_MP4}`);
  }
  if (!fs.existsSync(RAW_MP4)) {
    throw new Error(`Missing Desktop raw capture: ${RAW_MP4}`);
  }
  if (!fs.existsSync(CLOUD_RAW_MP4)) {
    throw new Error(`Missing Devin Cloud raw capture: ${CLOUD_RAW_MP4}`);
  }

  const ghosttyDur = probeDuration(GHOSTTY_RAW_MP4);
  const rawDur = probeDuration(RAW_MP4);
  const eventsData = fs.existsSync(EVENTS_JSON)
    ? JSON.parse(fs.readFileSync(EVENTS_JSON, "utf8"))
    : { events: [] };
  const ev = Object.fromEntries(eventsData.events.map((e) => [e.name, e.t]));

  const hasSentTail = fs.existsSync(SENT_TAIL_MP4);
  const sentTailDur = hasSentTail ? probeDuration(SENT_TAIL_MP4) : 0;

  const cloudDur = probeDuration(CLOUD_RAW_MP4);
  const cloudEventsData = fs.existsSync(CLOUD_EVENTS_JSON)
    ? JSON.parse(fs.readFileSync(CLOUD_EVENTS_JSON, "utf8"))
    : { events: [] };
  const cev = Object.fromEntries(cloudEventsData.events.map((e) => [e.name, e.t]));

  // Part 0: Ghostty opening shot (~4.3s: fast typing of ls + head -> 1.9s hold on local skills & rules)
  const gHoldStart = Math.max(0.5, ghosttyDur - 2.1);
  const gTypeStart = Math.min(1.0, Math.max(0.0, gHoldStart - 1.0));
  const ghosttyBeats = [
    [gTypeStart, gHoldStart, 2.4],
    [gHoldStart, ghosttyDur, 1.9],
  ].filter(([s, e]) => e - s > 0.05);

  const endCapture = ev.end_capture ?? rawDur;
  const leadIn = Math.max(0, Math.min(2.0, rawDur - endCapture));
  const at = (t) => Math.max(0, Math.min(rawDur, leadIn + t));

  const clickSendAt = at(ev.click_send ?? 13.4);
  const sendConfirmAt =
    ev.sent_confirmed != null
      ? at(ev.sent_confirmed)
      : hasSentTail
        ? rawDur
        : Math.max(clickSendAt + 0.2, rawDur - 1.5);

  // Part 1: Devin Desktop beats [startSec, endSec, maxOutputSec]
  const desktopBeats = [
    [at(0.0),                           at(ev.click_plugin_row ?? 1.0),    1.0],  // Bundled plugins list
    [at(ev.click_plugin_row ?? 1.0),    at(ev.click_edit ?? 2.1),          1.1],  // Open plugin detail panel
    [at(ev.click_edit ?? 2.1),          at(ev.type_name ?? 3.5),           1.1],  // Open Edit form & clear name
    [at(ev.type_name ?? 3.5),           at(ev.click_save ?? 7.5),          3.4],  // Type name, description & logo URL
    [at(ev.click_save ?? 7.5),          at(ev.click_add_skill ?? 8.8),     1.3],  // Save -> Cognition logo + header
    [at(ev.click_add_skill ?? 8.8),     at(ev.select_added_skill ?? 9.8),  1.0],  // Open Skills +Add dropdown
    [at(ev.select_added_skill ?? 9.8),  at(ev.click_remove_skill ?? 11.0), 1.3],  // Add /cs04e-release-notes
    [at(ev.click_remove_skill ?? 11.0), at(ev.click_done ?? 12.2),         1.4],  // Remove /cs04e-legacy-lint
    [at(ev.click_done ?? 12.2),         clickSendAt,                       1.2],  // Done -> updated Bundled plugins list
    [clickSendAt,                       sendConfirmAt,                     0.9],  // Trim network wait while Sending...
  ].filter(([s, e]) => e - s > 0.05);

  if (!hasSentTail && rawDur - sendConfirmAt > 0.2) {
    desktopBeats.push([sendConfirmAt, rawDur, 1.5]);
  }

  // Part 2: Devin Cloud web app beats
  const cloudEndCapture = cev.cloud_detail_hold_end ?? cloudDur;
  const cloudLeadIn = Math.max(0, Math.min(1.0, cloudDur - cloudEndCapture));
  const cat = (t) => Math.max(0, Math.min(cloudDur, cloudLeadIn + t));
  const cloudClick = cat(cev.click_cloud_plugin ?? 1.6);
  const cloudBeats = [
    [cat(0.15),   cloudClick,                            1.6], // Clean filtered Plugins list: cs04e-ledger-toolkit Installed for you
    [cloudClick,  Math.min(cloudDur, cloudClick + 4.8),  4.6], // Open plugin detail drawer: logo, name, description, skills, rules
  ].filter(([s, e]) => e - s > 0.05);

  // Build FFmpeg inputs and filter_complex
  const inputs = ["-i", GHOSTTY_RAW_MP4, "-i", RAW_MP4];
  let nextInputIdx = 2;
  let sentTailInputIdx = -1;
  if (hasSentTail) {
    sentTailInputIdx = nextInputIdx++;
    inputs.push("-i", SENT_TAIL_MP4);
  }
  const cloudInputIdx = nextInputIdx++;
  inputs.push("-i", CLOUD_RAW_MP4);

  const filterParts = [];
  const concatInputs = [];
  let totalDur = 0;

  // Part 0: Ghostty opening beats
  const gSplit = ghosttyBeats.map((_, i) => `[g_in${i}]`).join("");
  filterParts.push(`[0:v]fps=${FPS},scale=${W}:${H}:flags=lanczos,split=${ghosttyBeats.length}${gSplit}`);
  ghosttyBeats.forEach(([s, e, maxOut], idx) => {
    const srcDur = e - s;
    const outDur = Math.min(srcDur, maxOut);
    const speedFactor = outDur / srcDur;
    totalDur += outDur;
    filterParts.push(
      `[g_in${idx}]trim=start=${s.toFixed(3)}:end=${e.toFixed(3)},setpts=(PTS-STARTPTS)*${speedFactor.toFixed(5)}[gs${idx}]`
    );
    concatInputs.push(`[gs${idx}]`);
  });

  // Part 1: Devin Desktop main beats
  const dSplit = desktopBeats.map((_, i) => `[d_in${i}]`).join("");
  filterParts.push(`[1:v]fps=${FPS},scale=${W}:${H}:flags=lanczos,split=${desktopBeats.length}${dSplit}`);
  desktopBeats.forEach(([s, e, maxOut], idx) => {
    const srcDur = e - s;
    const outDur = Math.min(srcDur, maxOut);
    const speedFactor = outDur / srcDur;
    totalDur += outDur;
    filterParts.push(
      `[d_in${idx}]trim=start=${s.toFixed(3)}:end=${e.toFixed(3)},setpts=(PTS-STARTPTS)*${speedFactor.toFixed(5)}[ds${idx}]`
    );
    concatInputs.push(`[ds${idx}]`);
  });

  // Optional Desktop Sent confirmation tail
  if (hasSentTail) {
    const tailStart = Math.min(0.4, Math.max(0, sentTailDur - 1.6));
    const tailEnd = Math.min(sentTailDur, tailStart + 1.5);
    const outDur = tailEnd - tailStart;
    totalDur += outDur;
    filterParts.push(
      `[${sentTailInputIdx}:v]fps=${FPS},scale=${W}:${H}:flags=lanczos,trim=start=${tailStart.toFixed(3)}:end=${tailEnd.toFixed(3)},setpts=PTS-STARTPTS[dtail]`
    );
    concatInputs.push(`[dtail]`);
  }

  // Part 2: Devin Cloud web app beats
  const cSplit = cloudBeats.map((_, i) => `[c_in${i}]`).join("");
  filterParts.push(`[${cloudInputIdx}:v]fps=${FPS},scale=${W}:${H}:flags=lanczos,split=${cloudBeats.length}${cSplit}`);
  let stillTime = totalDur + 3.0;
  cloudBeats.forEach(([s, e, maxOut], idx) => {
    const srcDur = e - s;
    const outDur = Math.min(srcDur, maxOut);
    const speedFactor = outDur / srcDur;
    if (idx === cloudBeats.length - 1) {
      stillTime = totalDur + outDur * 0.65;
    }
    totalDur += outDur;
    filterParts.push(
      `[c_in${idx}]trim=start=${s.toFixed(3)}:end=${e.toFixed(3)},setpts=(PTS-STARTPTS)*${speedFactor.toFixed(5)}[cs${idx}]`
    );
    concatInputs.push(`[cs${idx}]`);
  });

  filterParts.push(
    `${concatInputs.join("")}concat=n=${concatInputs.length}:v=1:a=0,fps=${FPS}[v0]`
  );
  filterParts.push(
    `color=c=white@0.24:s=${W}x3:r=${FPS}:d=${totalDur.toFixed(3)},format=rgba[bar]`
  );
  filterParts.push(
    `[v0][bar]overlay=x='-${W}+${W}*t/${totalDur.toFixed(3)}':y=${H - 3}:shortest=1[vout]`
  );

  const filterComplex = filterParts.join(";");
  console.log(
    `Rendering ${totalDur.toFixed(2)}s fixed-frame 4K 60fps H.264 MP4 (${concatInputs.length} beats: Ghostty -> Desktop -> Devin Cloud) -> ${OUT_MP4}`
  );
  execFileSync(
    "ffmpeg",
    [
      "-y",
      ...inputs,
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

  // Extract one full-frame 3840x2160 PNG still from the landed Devin Cloud plugin detail view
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
