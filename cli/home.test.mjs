// The home screen: what a bare `plus` shows in a terminal, like a bare `ori`.
// Plus the install fixes that make `plus` a command everywhere.

import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { HOME_ITEMS, homeItems, homeKey, homeScreen, homeStatus, shadowingPlus } from "./plus.mjs";

const run = promisify(execFile);
const KEY = "inf_" + "7a7a".repeat(8);

const server = createServer((req, res) => {
  const json = (status, value) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(value));
  if (req.headers.authorization !== `Bearer ${KEY}`) return json(401, { error: "bad key" });
  if (req.url === "/v1/payments/balance") return json(200, { credit_balance_usdc: "4250000", fiat_available_usdc: "4250000" });
  if (req.url.startsWith("/v1/buyer/savings")) return json(200, { summary: { total_saved_usdc: "1500000", savings_pct: 61.4, request_count: 12 } });
  json(404, {});
});
let base;
test.before(async () => {
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  server.closeAllConnections();
});

test("every home item runs a real plus command", () => {
  const known = ["code", "claude", "codex", "opencode", "aider", "ask", "logs", "savings", "models", "doctor", "login", "signup", "help", "quit"];
  for (const item of HOME_ITEMS) assert.ok(known.includes(item.command), `${item.label} runs ${item.command}`);
  assert.ok(HOME_ITEMS.some((i) => i.command === "claude"));
  assert.ok(HOME_ITEMS.some((i) => i.command === "ask"));
});

test("with no key, the home screen starts with sign up and log in", () => {
  const items = homeItems({ state: "no-key" });
  assert.deepEqual(items.slice(0, 2).map((i) => i.command), ["signup", "login"]);
  const ready = homeItems({ state: "ok" });
  assert.ok(!ready.some((i) => i.command === "signup"));
});

test("arrow keys move and wrap, Enter chooses, q quits, a digit picks directly", () => {
  assert.deepEqual(homeKey({ name: "down" }, 0, 5), { selected: 1 });
  assert.deepEqual(homeKey({ name: "up" }, 0, 5), { selected: 4 });
  assert.deepEqual(homeKey({ name: "down" }, 4, 5), { selected: 0 });
  assert.deepEqual(homeKey({ name: "j" }, 1, 5), { selected: 2 });
  assert.deepEqual(homeKey({ name: "return" }, 3, 5), { selected: 3, choose: true });
  assert.deepEqual(homeKey({ name: "q" }, 3, 5), { selected: 3, quit: true });
  assert.deepEqual(homeKey({ name: "escape" }, 3, 5), { selected: 3, quit: true });
  assert.deepEqual(homeKey({ name: "c", ctrl: true }, 3, 5), { selected: 3, quit: true });
  assert.deepEqual(homeKey({ sequence: "2" }, 0, 5), { selected: 1, choose: true });
  assert.deepEqual(homeKey({ sequence: "9" }, 0, 5), { selected: 0 });
});

test("the home screen shows the account and marks the chosen line", () => {
  const status = { state: "ok", credit: 4.25, saved: 1.5, savedPct: 61, requests: 12 };
  const screen = homeScreen({ status, items: homeItems(status), selected: 0, version: "9.9.9", color: false });
  assert.match(screen, /plus 9\.9\.9/);
  assert.match(screen, /\$4\.25/);
  assert.match(screen, /saved \$1\.50 \(61%\)/);
  assert.match(screen, /> 1\s+Auto/);
  assert.match(screen, /unofficial/i);
  assert.doesNotMatch(screen, /undefined|NaN/);
  assert.doesNotMatch(screen, /\x1b\[/, "no colour codes when colour is off");
});

test("the home screen says plainly when the key is missing or refused", () => {
  const none = homeScreen({ status: { state: "no-key" }, items: homeItems({ state: "no-key" }), selected: 0, version: "1", color: false });
  assert.match(none, /no key/i);
  const bad = homeScreen({ status: { state: "refused" }, items: homeItems({ state: "refused" }), selected: 0, version: "1", color: false });
  assert.match(bad, /refused/i);
});

test("homeStatus reads credit and savings, and never needs more than a few seconds", async () => {
  const ok = await homeStatus(KEY, base);
  assert.equal(ok.state, "ok");
  assert.equal(ok.credit, 4.25);
  assert.equal(ok.saved, 1.5);
  assert.equal(ok.savedPct, 61);
  assert.equal((await homeStatus("inf_wrong", base)).state, "refused");
  assert.equal((await homeStatus(null, base)).state, "no-key");
  const started = Date.now();
  assert.equal((await homeStatus(KEY, "http://127.0.0.1:9")).state, "offline");
  assert.ok(Date.now() - started < 8000);
});

test("a bare plus that is not in a terminal still prints the help", async () => {
  const home = mkdtempSync(join(tmpdir(), "plus-home-"));
  const r = await run(process.execPath, ["cli/plus.mjs"], { env: { ...process.env, HOME: home, USERPROFILE: home, SURPLUS_API_KEY: "" } });
  assert.match(r.stdout, /plus ask "question"/);
});

test("shadowingPlus finds an older plus earlier on the PATH", () => {
  const root = mkdtempSync(join(tmpdir(), "plus-path-"));
  const old = join(root, "old");
  const mine = join(root, "mine");
  for (const d of [old, mine]) {
    mkdirSync(d);
    writeFileSync(join(d, "plus.cmd"), "");
  }
  assert.equal(shadowingPlus([old, mine], mine, [".CMD"]), old);
  assert.equal(shadowingPlus([mine, old], mine, [".CMD"]), null);
  assert.equal(shadowingPlus([join(root, "empty"), mine], mine, [".CMD"]), null);
  // An old folder whose plus.cmd only forwards to this plus is not a problem.
  writeFileSync(join(old, "plus.cmd"), `@echo off\r\nnode "${join(mine, "plus.mjs")}" %*`);
  assert.equal(shadowingPlus([old, mine], mine, [".CMD"]), null);
});

// The Windows installer, run for real against a local copy of the files.
const powershell = process.platform === "win32" && spawnSync("powershell", ["-NoProfile", "-Command", "1"]).status === 0;
test("the Windows installer adds a launcher that Git Bash can run", { skip: !powershell && "Windows only" }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "plus-install-"));
  const files = createServer((req, res) => {
    const name = req.url.split("/").pop();
    const path = join(process.cwd(), "cli", name);
    if (!existsSync(path)) return res.writeHead(404).end();
    res.writeHead(200).end(readFileSync(path));
  });
  await new Promise((done) => files.listen(0, "127.0.0.1", done));
  try {
    // LOCALAPPDATA points at a temp folder too, so the installer never touches this machine's own plus.
    const env = { ...process.env, LOCALAPPDATA: mkdtempSync(join(tmpdir(), "plus-local-")), PLUS_BASE_URL: `http://127.0.0.1:${files.address().port}`, PLUS_INSTALL_DIR: dir, PLUS_NO_MODIFY_PATH: "1" };
    await run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "cli/install.ps1"], { env });
    assert.ok(existsSync(join(dir, "plus.cmd")));
    const shim = readFileSync(join(dir, "plus"), "utf8");
    assert.match(shim, /^#!\/bin\/sh\n/);
    assert.match(shim, /exec node "\$\(dirname "\$0"\)\/plus\.mjs" "\$@"/);
    assert.doesNotMatch(shim, /\r/, "Git Bash needs plain line endings");
  } finally {
    files.close();
  }
});

test("the Windows installer turns an old surplusminus plus into a forwarder to the new one", { skip: !powershell && "Windows only" }, async () => {
  const local = mkdtempSync(join(tmpdir(), "plus-local-"));
  const old = join(local, "surplusminus", "bin");
  mkdirSync(old, { recursive: true });
  writeFileSync(join(old, "plus.cmd"), "@echo off\r\nnode old.mjs %*");
  writeFileSync(join(old, "minus.cmd"), "keep me");
  const files = createServer((req, res) => {
    const path = join(process.cwd(), "cli", req.url.split("/").pop());
    if (!existsSync(path)) return res.writeHead(404).end();
    res.writeHead(200).end(readFileSync(path));
  });
  await new Promise((done) => files.listen(0, "127.0.0.1", done));
  try {
    const dir = join(local, "plus", "bin");
    const env = { ...process.env, LOCALAPPDATA: local, PLUS_BASE_URL: `http://127.0.0.1:${files.address().port}`, PLUS_INSTALL_DIR: dir, PLUS_NO_MODIFY_PATH: "1" };
    await run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "cli/install.ps1"], { env });
    const forwarder = readFileSync(join(old, "plus.cmd"), "utf8");
    assert.ok(forwarder.includes(join(dir, "plus.mjs")), "the old plus.cmd now runs the new plus");
    assert.equal(readFileSync(join(old, "minus.cmd"), "utf8"), "keep me", "nothing else there is touched");
  } finally {
    files.close();
  }
});

test("the Windows installer puts plus first on the user PATH", () => {
  const script = readFileSync("cli/install.ps1", "utf8");
  assert.match(script, /"\$dir;\$/, "the new folder goes in front");
});
