// The first minutes of a brand-new user: what the installers say, what plus
// says without a key, and whether `plus` is found on a Mac or Linux shell.

import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const fresh = () => mkdtempSync(join(tmpdir(), "plus-first-"));

test("without a key, plus code and plus ask point to signup as well as login", async () => {
  const home = fresh();
  const env = { ...process.env, HOME: home, USERPROFILE: home, SURPLUS_API_KEY: "" };
  for (const args of [["code", "auto"], ["ask", "hi"]]) {
    const r = await run(process.execPath, ["cli/plus.mjs", ...args], { env }).catch((err) => err);
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, /plus signup/);
    assert.match(r.stderr, /plus login/);
  }
});

// The shell installer, run for real against a local copy of the files.
const sh = spawnSync("sh", ["-c", "command -v curl"]).status === 0;
async function shellInstall(extraEnv) {
  const files = createServer((req, res) => {
    const path = join(process.cwd(), "cli", req.url.split("/").pop());
    if (!existsSync(path)) return res.writeHead(404).end();
    res.writeHead(200).end(readFileSync(path));
  });
  await new Promise((done) => files.listen(0, "127.0.0.1", done));
  try {
    const home = fresh().replace(/\\/g, "/");
    const env = { ...process.env, HOME: home, PLUS_BASE_URL: `http://127.0.0.1:${files.address().port}`, ...extraEnv };
    const first = await run("sh", ["cli/install.sh"], { env });
    const second = await run("sh", ["cli/install.sh"], { env });
    return { home, first, second };
  } finally {
    files.close();
  }
}

test("the shell installer adds plus to the PATH in the shell's own startup file, once", { skip: !sh && "needs sh and curl" }, async () => {
  const { home, first } = await shellInstall({ SHELL: "/bin/zsh" });
  const rc = readFileSync(join(home, ".zshrc"), "utf8");
  assert.equal(rc.match(/\.local\/bin/g).length, 1, "added once, even after two installs");
  assert.match(rc, /export PATH="\$HOME\/\.local\/bin:\$PATH"/);
  assert.match(first.stdout, /type +plus/);
});

test("the shell installer leaves startup files alone when asked to", { skip: !sh && "needs sh and curl" }, async () => {
  const { home, first } = await shellInstall({ SHELL: "/bin/bash", PLUS_NO_MODIFY_PATH: "1" });
  assert.ok(!existsSync(join(home, ".bashrc")));
  assert.match(first.stdout, /export PATH=/, "says what to add instead");
});

test("the Windows installer's last line says to open a new terminal and type plus", () => {
  assert.match(readFileSync("cli/install.ps1", "utf8"), /Next: +open a new terminal and type +\$name/);
});
