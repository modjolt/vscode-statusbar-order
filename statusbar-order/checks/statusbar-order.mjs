// Starts the built VS Code's own web server with a throwaway profile and opens it in headless Chrome on a
// folder, with the user settings a person would write (data/Machine/settings.json). The pointer moves with
// real mouse events, and what the status bar shows is read back: which side each item is on and where.
// The workbench is the same code as in the desktop app.
//
//   node statusbar-order.mjs stock    without the setting the items keep their sides, and a click on an
//                                     item still runs its command  (guard)
//   node statusbar-order.mjs setting  "workbench.statusBar.itemOrder" moves the cursor position to the left
//                                     and the problems count to the far right  (proof)
//   node statusbar-order.mjs drag     dragging the indentation item from the right to the left moves it there,
//                                     does not run its command, and the order, kept in the user settings, is the
//                                     same after the window reloads  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "setting", "drag"].includes(mode)) {
  console.error("usage: node statusbar-order.mjs stock|setting|drag");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "so-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "so-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
// the folder and the shared settings beside it: in the temporary folder, outside the app
const root = fs.mkdtempSync(path.join(os.tmpdir(), "so-ws-"));
const work = path.join(root, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "a.txt"), "hello\n");
const machine = path.dirname(settings);
const json = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 2)); };
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true, "git.enabled": false,
};
if (mode === "user") {
  json(path.join(machine, "base.json"), { "window.title": "from-base ${activeEditorShort}", "workbench.statusBar.visible": false });
  json(settings, { ...base, "extends": "./base.json", "workbench.statusBar.visible": true });
} else if (mode === "folder") {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}" });
  const shared = path.join(root, "shared");
  json(path.join(shared, "team.json"), { "extends": ["./company.json"], "files.exclude": { "**/hidden.txt": true }, "editor.detectIndentation": false, "[plaintext]": { "editor.tabSize": 7 } });
  // extends team.json back: a loop must not hang or fail
  json(path.join(shared, "company.json"), { "extends": "./team.json", "[plaintext]": { "editor.tabSize": 3 } });
  json(path.join(work, ".vscode/settings.json"), { "extends": "../../shared/team.json", "[plaintext]": { "editor.insertSpaces": false } });
} else {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}", "editor.detectIndentation": false, "editor.tabSize": 5 });
  json(path.join(work, ".vscode/settings.json"), { "files.exclude": { "**/hidden.txt": true }, "[plaintext]": { "editor.tabSize": 6, "editor.insertSpaces": false } });
}

json(settings, { ...base, ...(mode === "setting" ? { "workbench.statusBar.itemOrder": { "left": ["status.editor.selection"], "right": ["status.problems"] } } : {}) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile, root]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const url = () => `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}`;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "a.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");
const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const mouse = async (type, x, y, button = "left", clickCount = 1) => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : (button === "middle" ? 4 : 1), clickCount });
const click = async (b, { button = "left", count = 1 } = {}) => {
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  for (let c = 1; c <= count; c++) { await mouse("mousePressed", x, y, button, c); await mouse("mouseReleased", x, y, button, c); }
};

const title = () => js("document.title");
const item = (re) => `[...document.querySelectorAll(".part.statusbar .statusbar-item")].find(e => ${re}.test(e.textContent.trim()) && e.getBoundingClientRect().width > 0)`;
const where = (re) => js(`(() => { const e = ${item(re)}; if (!e) return null; const r = e.getBoundingClientRect(); return { side: e.parentElement.classList.contains("left-items") ? "left" : "right", x: r.left, w: r.width, y: r.top, h: r.height }; })()`);
const rightmost = () => js(`(() => { const items = [...document.querySelectorAll(".part.statusbar .right-items > .statusbar-item")].filter(e => e.getBoundingClientRect().width > 0); items.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right); return items[0]?.id; })()`);
const quickPick = () => js(`(() => { const q = document.querySelector(".quick-input-widget"); return !!q && getComputedStyle(q).display !== "none"; })()`);
const SEL = "/^Ln \\d+, Col \\d+/", IND = "/^(Spaces|Tab Size): \\d+/", PROB = "/^\\d+\\s+\\d+$/";

await until("the editor did not open", 90, async () => (await title())?.includes("a.txt"));
const sel = await until("no cursor position in the status bar", 30, () => where(SEL));
const ind = await until("no indentation item in the status bar", 30, () => where(IND));
const prob = await until("no problems item in the status bar", 30, () => where(PROB));

if (mode === "stock") {
  if (sel.side !== "right" || ind.side !== "right" || prob.side !== "left") await fail(`the items moved without the setting: position ${sel.side}, indentation ${ind.side}, problems ${prob.side}`);
  await click(ind);
  await until("a click on the indentation item did not open its menu", 10, quickPick);
  console.log("OK stock: position and indentation on the right, problems on the left, a click on an item runs its command");
  await end(0);
}

if (mode === "setting") {
  if (sel.side !== "left") await fail("the cursor position is not on the left, where workbench.statusBar.itemOrder puts it");
  if (prob.side !== "right") await fail("the problems count is not on the right, where workbench.statusBar.itemOrder puts it");
  if (sel.x > prob.x) await fail("the cursor position is not left of the problems count");
  const last = await rightmost();
  if (last !== "status.problems") await fail(`the rightmost item is ${last}, not the problems count`);
  if (ind.side !== "right") await fail("the indentation item, which is not listed, left its side");
  console.log(`OK setting: cursor position on the left (x ${Math.round(sel.x)}), problems count the rightmost item (x ${Math.round(prob.x)}), unlisted items in place`);
  await end(0);
}

// drag: from its place on the right to just after the problems count, on the left
const fromX = ind.x + ind.w / 2, y = ind.y + ind.h / 2;
const toX = prob.x + prob.w + 30;
await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: fromX, y });
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: fromX, y, button: "left", buttons: 1, clickCount: 1 });
for (let i = 1; i <= 12; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: fromX + (toX - fromX) * i / 12, y, button: "left", buttons: 1 }); await sleep(40); }
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: toX, y, button: "left", buttons: 0, clickCount: 1 });
const moved = await until("the indentation item is not on the left after dragging it there", 10, async () => { const w = await where(IND); return w?.side === "left" ? w : null; });
if (moved.x < prob.x) await fail("the indentation item is not after the problems count, where it was dropped");
await sleep(800);
if (await quickPick()) await fail("dropping the item ran its command (its menu opened)");
await send("Page.navigate", { url: url() });
await sleep(3000);
await until("the editor did not open after the reload", 90, async () => (await title())?.includes("a.txt"));
const after = await until("no indentation item after the reload", 30, () => where(IND));
if (after.side !== "left") await fail("after the reload the indentation item is back on the right");
console.log(`OK drag: the indentation item moved to the left after the problems count, its command did not run, and it stays there after a reload (the order is kept in the user settings)`);
await end(0);
