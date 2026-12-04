#!/usr/bin/env node
/**
 * Tutorial 04: Edit a bundled plugin (/cloud-setup)
 * Captures real 3840x2160 @ 60fps Devin Desktop footage via AVFoundation
 * while driving the real UI over Chrome DevTools Protocol (port 9335).
 *
 * Outputs (in private 0700 dir, never committed):
 *   $OUT_DIR/cs04b-raw.mp4     — native 3840x2160 60fps silent H.264 capture
 *   $OUT_DIR/cs04b-events.json — exact timestamps & viewport rects for post-production
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const CDP_URL = process.env.CDP_URL || "http://127.0.0.1:9335";
const SCREEN_INDEX = process.env.SCREEN_INDEX || "1";
const OUT_DIR = process.env.OUT_DIR || path.join(os.homedir(), ".cache", "cs04e-capture");
fs.mkdirSync(OUT_DIR, { recursive: true, mode: 0o700 });
fs.chmodSync(OUT_DIR, 0o700);

const RAW_MP4 = process.env.RAW_MP4 || path.join(OUT_DIR, "cs04e-raw.mp4");
const EVENTS_JSON = process.env.EVENTS_JSON || path.join(OUT_DIR, "cs04e-events.json");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || "Eval exception");
    }
    return res.result?.value;
  }
  async clickAt(x, y) {
    await this.send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x,
      y,
      button: "none",
    });
    await sleep(35);
    await this.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x,
      y,
      button: "left",
      clickCount: 1,
    });
    await sleep(40);
    await this.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x,
      y,
      button: "left",
      clickCount: 1,
    });
  }
  async parkMouse() {
    await this.send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 5,
      y: 895,
      button: "none",
    });
    await this.eval(`document.activeElement?.blur?.()`);
  }
  async typeText(text, delayMs = 14) {
    for (let i = 0; i < text.length; i += 2) {
      await this.send("Input.insertText", { text: text.slice(i, i + 2) });
      await sleep(delayMs);
    }
  }
  async selectAllAndDelete() {
    await this.send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "a",
      code: "KeyA",
      modifiers: 4,
      windowsVirtualKeyCode: 65,
    });
    await this.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "a",
      code: "KeyA",
      modifiers: 4,
      windowsVirtualKeyCode: 65,
    });
    await sleep(35);
    await this.send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Backspace",
      code: "Backspace",
      windowsVirtualKeyCode: 8,
    });
    await this.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Backspace",
      code: "Backspace",
      windowsVirtualKeyCode: 8,
    });
  }
}

async function connect() {
  const targets = await (await fetch(`${CDP_URL}/json/list`)).json();
  const page = targets.find((x) => x.type === "page");
  if (!page) throw new Error("No Devin Desktop page target found on " + CDP_URL);
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  return new CDP(ws);
}

async function findButtonRect(cdp, matcherSrc) {
  return cdp.eval(`(() => {
    const match = ${matcherSrc};
    const els = [...document.querySelectorAll("button, [role=button], [role=menuitem], [role=option], label, div")];
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (match(el, r)) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r.toJSON(), text: (el.innerText||"").trim().slice(0,60) };
      }
    }
    return null;
  })()`);
}

function startRecorder() {
  const proc = spawn(
    "ffmpeg",
    [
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
    ],
    { stdio: ["pipe", "pipe", "pipe"] }
  );

  let exited = false;
  let exitCode = null;
  let exitedEarly = false;
  let stopRequested = false;
  let stderrTail = "";

  proc.stderr.on("data", (buf) => {
    stderrTail = (stderrTail + buf.toString()).slice(-1200);
  });

  const closedPromise = new Promise((resolve) => {
    proc.on("close", (code) => {
      exited = true;
      exitCode = code;
      if (!stopRequested) exitedEarly = true;
      resolve(code);
    });
  });

  const readyPromise = new Promise((resolve, reject) => {
    const onData = (buf) => {
      if (buf.toString().includes("frame=")) {
        cleanup();
        resolve();
      }
    };
    const onClose = (code) => {
      cleanup();
      reject(new Error(`ffmpeg exited before recording started (code ${code}): ${stderrTail}`));
    };
    const onError = (err) => {
      cleanup();
      reject(err);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`ffmpeg did not emit first frame within 25s: ${stderrTail}`));
    }, 25000);
    const cleanup = () => {
      clearTimeout(timer);
      proc.stderr.off("data", onData);
      proc.off("close", onClose);
      proc.off("error", onError);
    };
    proc.stderr.on("data", onData);
    proc.on("close", onClose);
    proc.on("error", onError);
  });

  const stop = async () => {
    stopRequested = true;
    if (exited) return { code: exitCode, exitedEarly, stderrTail };
    try {
      proc.stdin.write("q");
      proc.stdin.end();
    } catch {}
    const killTimer = setTimeout(() => {
      if (!exited) proc.kill("SIGTERM");
    }, 15000);
    const code = await closedPromise;
    clearTimeout(killTimer);
    return { code, exitedEarly, stderrTail };
  };

  return { proc, readyPromise, stop };
}

async function main() {
  const cdp = await connect();
  const viewport = await cdp.eval(`({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })`);
  console.log("Connected to Devin Desktop viewport:", viewport);

  await cdp.parkMouse();
  await sleep(350);

  const recorder = startRecorder();
  try {
    await recorder.readyPromise;

    const t0 = Date.now();
    const events = [];
    const mark = (name, meta = {}) => {
      const t = (Date.now() - t0) / 1000;
      events.push({ t, name, ...meta });
      console.log(`[${t.toFixed(2)}s] ${name}`, Object.keys(meta).length ? JSON.stringify(meta) : "");
    };

    mark("start_clean_list", { viewport });
    await sleep(950);

    // 1. Click bundled plugin row (claude)
    const claudeRow = await findButtonRect(
      cdp,
      `(el, r) => el.tagName === "BUTTON" && r.x > window.innerWidth * 0.5 && (el.innerText||"").includes("ledger-api-claude")`
    );
    if (!claudeRow) throw new Error("Could not find ledger-api-claude plugin row");
    mark("click_plugin_row", { rect: claudeRow.rect });
    await cdp.clickAt(claudeRow.x, claudeRow.y);
    await cdp.parkMouse();
    await sleep(900);

    // 2. Click Edit button
    const editBtn = await findButtonRect(
      cdp,
      `(el, r) => el.tagName === "BUTTON" && r.x > window.innerWidth * 0.5 && (el.innerText||"").trim() === "Edit"`
    );
    if (!editBtn) throw new Error("Could not find Edit button");
    mark("click_edit", { rect: editBtn.rect });
    await cdp.clickAt(editBtn.x, editBtn.y);
    await sleep(600);

    // 3. Edit Name, Description, Logo link
    const inputs = await cdp.eval(`(() => {
      return [...document.querySelectorAll("input, textarea")]
        .map(el => ({
          tag: el.tagName,
          type: el.type || "",
          placeholder: el.placeholder || "",
          value: el.value || "",
          rect: el.getBoundingClientRect().toJSON()
        }))
        .filter(x => x.rect.x > window.innerWidth * 0.5 && x.rect.width > 80 && x.rect.height > 16);
    })()`);
    mark("edit_form_open", { count: inputs.length });

    const nameInput = inputs.find((i) => i.value.includes("ledger-api-claude")) || inputs[0];
    await cdp.clickAt(nameInput.rect.x + nameInput.rect.width - 20, nameInput.rect.y + nameInput.rect.height / 2);
    await sleep(100);
    await cdp.selectAllAndDelete();
    await sleep(70);
    mark("type_name");
    await cdp.typeText("cs04e-ledger-toolkit", 14);
    await sleep(180);

    const descInput =
      inputs.find((i) => i.tag === "TEXTAREA" || i.placeholder.toLowerCase().includes("desc")) ||
      inputs[2];
    if (descInput) {
      await cdp.clickAt(descInput.rect.x + 24, descInput.rect.y + descInput.rect.height / 2);
      await sleep(100);
      mark("type_description");
      await cdp.typeText("Ledger API skills & idempotency rules", 15);
      await sleep(180);
    }

    const logoInput =
      inputs.find((i) => i.placeholder.toLowerCase().includes("http") || i.placeholder.toLowerCase().includes("logo")) ||
      inputs[3];
    if (logoInput) {
      await cdp.clickAt(logoInput.rect.x + 24, logoInput.rect.y + logoInput.rect.height / 2);
      await sleep(100);
      mark("type_logo");
      await cdp.typeText("https://github.com/CognitionAI.png", 13);
      await sleep(220);
    }

    // 4. Click Save
    const saveBtn = await findButtonRect(
      cdp,
      `(el, r) => el.tagName === "BUTTON" && r.x > window.innerWidth * 0.5 && (el.innerText||"").trim() === "Save"`
    );
    if (!saveBtn) throw new Error("Could not find Save button");
    mark("click_save", { rect: saveBtn.rect });
    await cdp.clickAt(saveBtn.x, saveBtn.y);
    await cdp.parkMouse();
    await sleep(950);

    // 5. Click + Add under Skills
    const addBtn = await findButtonRect(
      cdp,
      `(el, r) => el.tagName === "BUTTON" && r.x > window.innerWidth * 0.5 && (el.innerText||"").trim() === "Add"`
    );
    if (!addBtn) throw new Error("Could not find Skills Add button");
    mark("click_add_skill", { rect: addBtn.rect });
    await cdp.clickAt(addBtn.x, addBtn.y);
    await sleep(650);

    // Select /cs04e-release-notes from the Add dropdown
    const releaseSkill = await findButtonRect(
      cdp,
      `(el, r) => r.x > window.innerWidth * 0.5 && (el.innerText||"").trim() === "/cs04e-release-notes"`
    );
    if (!releaseSkill) throw new Error("Could not find /cs04e-release-notes in Add dropdown");
    mark("select_added_skill", { rect: releaseSkill.rect });
    await cdp.clickAt(releaseSkill.x, releaseSkill.y);
    await cdp.parkMouse();
    await sleep(900);

    // 6. Remove /cs04e-legacy-lint via its trash button
    const removeBtn = await cdp.eval(`(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.trim() === "/cs04e-legacy-lint") {
          let el = node.parentElement;
          for (let i = 0; i < 6 && el; i++) {
            const btns = [...el.querySelectorAll("button")];
            if (btns.length === 1) {
              const r = btns[0].getBoundingClientRect();
              if (r.x > window.innerWidth * 0.5 && r.width > 0) {
                return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r.toJSON() };
              }
            }
            el = el.parentElement;
          }
        }
      }
      return null;
    })()`);
    if (!removeBtn) throw new Error("Could not find remove button for /cs04e-legacy-lint");
    mark("click_remove_skill", { rect: removeBtn.rect });
    await cdp.clickAt(removeBtn.x, removeBtn.y);
    await cdp.parkMouse();
    await sleep(900);

    // 7. Click Done
    const doneBtn = await findButtonRect(
      cdp,
      `(el, r) => el.tagName === "BUTTON" && r.x > window.innerWidth * 0.5 && (el.innerText||"").trim() === "Done"`
    );
    if (!doneBtn) throw new Error("Could not find Done button");
    mark("click_done", { rect: doneBtn.rect });
    await cdp.clickAt(doneBtn.x, doneBtn.y);
    await cdp.parkMouse();
    await sleep(950);

    // 8. Click Send to Devin Cloud
    const sendBtn = await findButtonRect(
      cdp,
      `(el, r) => el.tagName === "BUTTON" && r.x > window.innerWidth * 0.5 && (el.innerText||"").trim() === "Send to Devin Cloud"`
    );
    if (!sendBtn) throw new Error("Could not find Send to Devin Cloud button");
    mark("click_send", { rect: sendBtn.rect });
    await cdp.clickAt(sendBtn.x, sendBtn.y);
    await cdp.parkMouse();

    for (let i = 0; i < 60; i++) {
      await sleep(300);
      const testBtn = await findButtonRect(
        cdp,
        `(el, r) => el.tagName === "BUTTON" && r.x < window.innerWidth * 0.5 && (el.innerText||"").trim() === "Test with Devin"`
      );
      if (testBtn) {
        mark("sent_confirmed");
        break;
      }
    }
    await sleep(4500);
    mark("end_capture");

    const { code, exitedEarly, stderrTail } = await recorder.stop();
    if (exitedEarly || code !== 0) {
      throw new Error(
        `ffmpeg recording failed (code=${code}, exitedEarly=${exitedEarly}): ${stderrTail}`
      );
    }

    fs.chmodSync(RAW_MP4, 0o600);
    fs.writeFileSync(EVENTS_JSON, JSON.stringify({ viewport, events }, null, 2), { mode: 0o600 });
    console.log("Saved", RAW_MP4, "and", EVENTS_JSON);
  } finally {
    await recorder.stop();
    try {
      fs.chmodSync(RAW_MP4, 0o600);
    } catch {}
    cdp.ws.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
