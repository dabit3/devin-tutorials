#!/usr/bin/env node
/**
 * Captures the Devin Cloud web app (app.devin.ai/org/<org>/customize) in a
 * frameless full-screen Chrome window on the 1920x1080 hiDPI virtual display
 * (3840x2160 native, page zoom 2.0 -> 1333x750 CSS @ 2.88 DPR, matching
 * Devin Desktop), proving the edited plugin landed in Devin Cloud.
 *
 * Precondition:
 *   Chrome running with --remote-debugging-port=9336 in --app fullscreen on
 *   Display 3, signed in to app.devin.ai/org/<org>/customize with page zoom
 *   matching Devin Desktop and filtered to the newly sent plugin.
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const CDP_URL = process.env.CLOUD_CDP_URL || "http://127.0.0.1:9336";
const SCREEN_INDEX = process.env.SCREEN_INDEX || "1";
const PLUGIN_NAME = process.env.PLUGIN_NAME || "cs04e-ledger-toolkit";
const OUT_DIR = process.env.OUT_DIR || path.join(os.homedir(), ".cache", "cs04e-capture");
fs.mkdirSync(OUT_DIR, { recursive: true, mode: 0o700 });
fs.chmodSync(OUT_DIR, 0o700);

const RAW_MP4 = process.env.CLOUD_RAW_MP4 || path.join(OUT_DIR, "cs04e-cloud-raw.mp4");
const EVENTS_JSON = process.env.CLOUD_EVENTS_JSON || path.join(OUT_DIR, "cs04e-cloud-events.json");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getJson(url) {
  return new Promise((res, rej) => {
    http
      .get(url, (r) => {
        let d = "";
        r.on("data", (c) => (d += c));
        r.on("end", () => res(JSON.parse(d)));
      })
      .on("error", rej);
  });
}

async function connectCDP() {
  const pages = await getJson(`${CDP_URL}/json/list`);
  const target =
    pages.find((p) => p.type === "page" && (p.url || "").includes("app.devin.ai")) ||
    pages.find((p) => p.type === "page");
  if (!target) throw new Error("No Chrome page target found");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });
  let id = 0;
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const cid = ++id;
      const onMsg = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id === cid) {
          ws.removeEventListener("message", onMsg);
          if (msg.error) rej(new Error(JSON.stringify(msg.error)));
          else res(msg.result);
        }
      };
      ws.addEventListener("message", onMsg);
      ws.send(JSON.stringify({ id: cid, method, params }));
    });
  return { ws, send };
}

async function evalJS(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    throw new Error(JSON.stringify(res.exceptionDetails));
  }
  return res.result?.value;
}

async function clickCenter(cdp, rect) {
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none", buttons: 0 });
  await sleep(60);
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await sleep(50);
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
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
    proc,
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
  const cdp = await connectCDP();
  const events = [];
  let t0 = 0;
  const mark = (name, extra = {}) => {
    const t = t0 ? (Date.now() - t0) / 1000 : 0;
    events.push({ t: Number(t.toFixed(3)), name, ...extra });
    console.log(`[${t.toFixed(2)}s] ${name}`, Object.keys(extra).length ? JSON.stringify(extra) : "");
  };

  const vp = await evalJS(cdp, `({ w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio })`);
  console.log("Connected to Devin Cloud web app viewport:", vp);

  // Close any open details drawer and blur search input for a clean frame 0
  await evalJS(cdp, `(() => {
    const closeBtn = document.querySelector("button[aria-label='Close']") ||
      Array.from(document.querySelectorAll("button")).find(b => {
        const r = b.getBoundingClientRect();
        return r.x > window.innerWidth - 80 && r.y < 80 && r.width > 0 && r.width < 50;
      });
    if (closeBtn) closeBtn.click();
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
  })()`);
  await sleep(600);

  // Park mouse on empty dark background and click once to clear any focus ring or tooltip
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200, y: 680, button: "none", buttons: 0 });
  await sleep(60);
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 200, y: 680, button: "left", buttons: 1, clickCount: 1 });
  await sleep(40);
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 200, y: 680, button: "left", buttons: 0, clickCount: 1 });
  await sleep(400);

  const rec = startRecorder();
  let stopped = false;
  let stopResult = null;
  try {
    await rec.ready;
    t0 = Date.now();
    mark("cloud_list_clean", { viewport: vp });

    // Hold on the clean filtered Plugins list showing the landed plugin
    await sleep(1600);

    // Click the plugin row to open its detail panel
    const pluginRect = await evalJS(cdp, `(() => {
      for (const el of document.querySelectorAll("div, button, a, span")) {
        const t = (el.innerText || "").trim();
        const r = el.getBoundingClientRect();
        if (t.startsWith(${JSON.stringify(PLUGIN_NAME)}) && r.height > 12 && r.height < 80 && r.width > 80) {
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        }
      }
      return null;
    })()`);
    if (!pluginRect) throw new Error(`Plugin row ${PLUGIN_NAME} not found`);
    mark("click_cloud_plugin", { rect: pluginRect });
    await clickCenter(cdp, pluginRect);

    // Move mouse away to empty background so no hover ring or tooltip appears
    await sleep(250);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200, y: 680, button: "none", buttons: 0 });

    // Wait for detail drawer content to render and hold generously so ffmpeg flushes cleanly
    await sleep(5500);
    mark("cloud_detail_hold_end");

    stopResult = await rec.stop();
    stopped = true;
    if (stopResult.exitedEarly || stopResult.code !== 0) {
      throw new Error(
        `ffmpeg cloud recording failed (code=${stopResult.code}, exitedEarly=${stopResult.exitedEarly}):\n${stopResult.stderr.slice(-1000)}`
      );
    }

    fs.writeFileSync(EVENTS_JSON, JSON.stringify({ viewport: vp, events }, null, 2));
    console.log(`Saved ${RAW_MP4} and ${EVENTS_JSON}`);
  } finally {
    if (!stopped) {
      await rec.stop().catch(() => {});
    }
    cdp.ws.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
