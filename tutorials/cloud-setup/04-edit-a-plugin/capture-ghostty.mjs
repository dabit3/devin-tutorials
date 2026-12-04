#!/usr/bin/env node
/**
 * Captures the opening Ghostty shot (GitHub Dark High Contrast, full screen on
 * the 1920x1080 hiDPI virtual display -> 3840x2160 native, font-size 24)
 * showing the real local skills and rules files before /cloud-setup.
 */

import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SCREEN_INDEX = process.env.SCREEN_INDEX || "1";
const OUT_DIR = path.resolve(process.env.OUT_DIR || path.join(os.homedir(), ".cache", "cs04e-capture"));
fs.mkdirSync(OUT_DIR, { recursive: true, mode: 0o700 });
fs.chmodSync(OUT_DIR, 0o700);

const RAW_MP4 = path.resolve(process.env.GHOSTTY_RAW_MP4 || path.join(OUT_DIR, "cs04e-ghostty-raw.mp4"));
const READY_FILE = path.join(OUT_DIR, "ghostty-ready");
const START_FILE = path.join(OUT_DIR, "ghostty-start");
const DONE_FILE = path.join(OUT_DIR, "ghostty-done");
const DEMO_SCRIPT = path.join(OUT_DIR, "ghostty-demo.sh");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ensureGhosttyConfig() {
  const cfgDir = path.join(os.homedir(), ".config", "ghostty");
  const cfgPath = path.join(cfgDir, "config");
  const hadExisting = fs.existsSync(cfgPath);
  const previousContent = hadExisting ? fs.readFileSync(cfgPath) : null;

  fs.mkdirSync(cfgDir, { recursive: true });
  const cfg = [
    "theme = GitHub Dark High Contrast",
    "font-size = 24",
    "window-padding-x = 56",
    "window-padding-y = 48",
    "macos-titlebar-style = hidden",
    "cursor-style-blink = false",
    "confirm-close-surface = false",
    "auto-update = off",
    "",
  ].join("\n");
  fs.writeFileSync(cfgPath, cfg);

  return () => {
    try {
      if (hadExisting && previousContent !== null) {
        fs.writeFileSync(cfgPath, previousContent);
      } else if (!hadExisting && fs.existsSync(cfgPath)) {
        fs.unlinkSync(cfgPath);
      }
    } catch {
      // best-effort restore
    }
  };
}

const REQUIRED_HOME_PATHS = [
  ".claude/skills",
  ".claude/rules",
  ".codex/skills",
  ".claude/skills/cs04e-api-review/SKILL.md",
  ".claude/rules/cs04e-idempotency.md",
];

function verifyDemoFiles() {
  const missing = REQUIRED_HOME_PATHS.filter((rel) => !fs.existsSync(path.join(os.homedir(), rel)));
  if (missing.length > 0) {
    throw new Error(`Missing required local demo files under ~: ${missing.join(", ")}`);
  }
}

function writeDemoScript() {
  const script = `#!/bin/zsh
set -e
cd ~
clear
printf '\\e[38;5;244m~\\e[0m \\e[38;5;75m$\\e[0m '
touch "${READY_FILE}"
while [ ! -f "${START_FILE}" ]; do sleep 0.05; done

type_cmd() {
  local cmd="$1"
  local i
  for (( i=1; i<=\${#cmd}; i++ )); do
    printf '%s' "\${cmd[i]}"
    sleep 0.015
  done
  printf '\\n'
}

sleep 0.25
type_cmd "ls -1 .claude/skills .claude/rules .codex/skills"
ls -1 .claude/skills .claude/rules .codex/skills
printf '\\n\\e[38;5;244m~\\e[0m \\e[38;5;75m$\\e[0m '
sleep 1.15
type_cmd "head -n 4 .claude/skills/cs04e-api-review/SKILL.md .claude/rules/cs04e-idempotency.md"
head -n 4 .claude/skills/cs04e-api-review/SKILL.md .claude/rules/cs04e-idempotency.md
printf '\\n\\e[38;5;244m~\\e[0m \\e[38;5;75m$\\e[0m '
touch "${DONE_FILE}"
sleep 6
`;
  fs.writeFileSync(DEMO_SCRIPT, script, { mode: 0o755 });
}

function startRecorder() {
  const args = [
    "-y",
    "-f", "avfoundation",
    "-capture_cursor", "0",
    "-framerate", "60",
    "-pixel_format", "nv12",
    "-i", `${SCREEN_INDEX}:none`,
    "-c:v", "h264_videotoolbox",
    "-b:v", "45M",
    "-pix_fmt", "yuv420p",
    RAW_MP4,
  ];
  const proc = spawn("ffmpeg", args, { stdio: ["pipe", "pipe", "pipe"] });
  let stderr = "";
  let exited = false;
  let exitCode = null;
  let exitSignal = null;

  const exitPromise = new Promise((resolve) => {
    const done = (code, signal) => {
      if (exited) return;
      exited = true;
      exitCode = code;
      exitSignal = signal;
      resolve({ code, signal });
    };
    proc.on("exit", (code, signal) => done(code, signal));
    proc.on("error", () => done(-1, null));
  });

  const ready = new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else resolve();
    };
    const timer = setTimeout(() => {
      finish(new Error(`ffmpeg did not start recording within 25s.\n${stderr.slice(-1000)}`));
    }, 25000);
    proc.stderr.on("data", (d) => {
      const s = d.toString();
      stderr += s;
      if (s.includes("frame=")) finish();
    });
    proc.on("error", (err) => finish(err));
    proc.on("exit", (code, signal) => {
      if (!settled) {
        finish(new Error(`ffmpeg exited before recording started (code=${code}, signal=${signal}).\n${stderr.slice(-1000)}`));
      }
    });
  });

  return {
    ready,
    async stop() {
      const exitedEarly = exited;
      if (!exited) {
        try {
          proc.stdin.write("q");
        } catch {
          // stdin may already be closed
        }
        const stopTimer = setTimeout(() => {
          if (!exited) proc.kill("SIGINT");
        }, 15000);
        await exitPromise;
        clearTimeout(stopTimer);
      }
      return { exitedEarly, code: exitCode, signal: exitSignal, stderr };
    },
  };
}

async function main() {
  verifyDemoFiles();
  for (const f of [READY_FILE, START_FILE, DONE_FILE]) {
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  const restoreGhosttyConfig = ensureGhosttyConfig();
  let ghosttyProc = null;
  let rec = null;
  let stopped = false;
  try {
    writeDemoScript();

    ghosttyProc = spawn("/Applications/Ghostty.app/Contents/MacOS/ghostty", ["-e", DEMO_SCRIPT], {
      stdio: "ignore",
    });

    // Wait for shell inside Ghostty to initialize
    for (let i = 0; i < 60 && !fs.existsSync(READY_FILE); i++) {
      await sleep(100);
    }
    if (!fs.existsSync(READY_FILE)) {
      throw new Error("Ghostty demo shell did not become ready within 6s.");
    }
    await sleep(600);

    // Move this Ghostty window to Display 3 (1920x1080 hiDPI virtual display) and fullscreen it
    execFileSync("osascript", [
      "-e",
      `tell application "System Events"
        tell (first process whose unix id is ${ghosttyProc.pid})
          set frontmost to true
          set w to window 1
          set position of w to {1600, 0}
          set size of w to {1920, 1080}
          delay 0.35
          set value of attribute "AXFullScreen" of w to true
          delay 0.8
        end tell
      end tell`,
    ]);

    rec = startRecorder();
    await rec.ready;
    fs.writeFileSync(START_FILE, "1");

    for (let i = 0; i < 150 && !fs.existsSync(DONE_FILE); i++) {
      await sleep(100);
    }
    if (!fs.existsSync(DONE_FILE)) {
      throw new Error("Ghostty demo script did not finish cleanly before timeout.");
    }
    // Hold cleanly on the final terminal state so ffmpeg flushes all frames
    await sleep(2600);

    const stopResult = await rec.stop();
    stopped = true;
    if (stopResult.exitedEarly || stopResult.code !== 0) {
      throw new Error(
        `ffmpeg ghostty recording failed (code=${stopResult.code}, exitedEarly=${stopResult.exitedEarly}):\n${stopResult.stderr.slice(-1000)}`
      );
    }
    console.log(`Saved ${RAW_MP4}`);
  } finally {
    if (rec && !stopped) {
      await rec.stop().catch(() => {});
    }
    if (ghosttyProc && ghosttyProc.exitCode === null) {
      try {
        ghosttyProc.kill("SIGTERM");
      } catch {
        // already exited
      }
    }
    restoreGhosttyConfig();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
