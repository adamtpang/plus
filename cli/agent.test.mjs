// plus's own coding agent: tools, the turn loop, approvals, model picks and
// the receipt. Everything runs against a pretend Surplus on localhost.

import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { AGENT_TOOLS, agentModel, agentTurn, runTool, safePath, toolCallsFromDeltas, TIERS } from "./plus.mjs";

// Keep the tests from writing a spend file in the real home folder.
delete process.env.PLUS_SPEND_CAP;

const KEY = "inf_" + "3e3e".repeat(8);
const picks = { easy: "easy-model", ordinary: "ordinary-model", hard: "hard-model" };
const project = () => {
  const root = mkdtempSync(join(tmpdir(), "plus-agent-"));
  writeFileSync(join(root, "a.txt"), "alpha\nbeta\ngamma\n");
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src", "add.js"), "export const add = (a, b) => a + b;\n");
  mkdirSync(join(root, "node_modules"));
  writeFileSync(join(root, "node_modules", "skip.js"), "alpha\n");
  return root;
};
const ctx = (root, answer = "yes") => ({ root, approve: async () => answer });

test("the agent offers six tools: list, read, search, write, edit, run", () => {
  assert.deepEqual(
    AGENT_TOOLS.map((t) => t.function.name),
    ["list_files", "read_file", "search", "write_file", "edit_file", "run_command"],
  );
});

test("safePath keeps every path inside the project folder", () => {
  const root = project();
  assert.equal(safePath(root, "src/add.js"), join(root, "src", "add.js"));
  assert.throws(() => safePath(root, "../outside.txt"), /outside/);
  assert.throws(() => safePath(root, join(tmpdir(), "x.txt")), /outside/);
});

test("list_files and search skip node_modules and .git", async () => {
  const root = project();
  const listing = await runTool("list_files", {}, ctx(root));
  assert.match(listing, /src\/add\.js/);
  assert.doesNotMatch(listing, /node_modules/);
  const found = await runTool("search", { pattern: "alpha" }, ctx(root));
  assert.match(found, /a\.txt:1: alpha/);
  assert.doesNotMatch(found, /skip\.js/);
});

test("read_file numbers the lines and can read a range", async () => {
  const root = project();
  assert.match(await runTool("read_file", { path: "a.txt" }, ctx(root)), /1\talpha\n2\tbeta\n3\tgamma/);
  const part = await runTool("read_file", { path: "a.txt", start_line: 2, end_line: 2 }, ctx(root));
  assert.match(part, /2\tbeta/);
  assert.doesNotMatch(part, /alpha/);
});

test("write_file makes folders; edit_file needs exactly one match", async () => {
  const root = project();
  assert.match(await runTool("write_file", { path: "lib/new.js", content: "one\ntwo\n" }, ctx(root)), /Wrote 2 lines/);
  assert.equal(readFileSync(join(root, "lib", "new.js"), "utf8"), "one\ntwo\n");
  assert.match(await runTool("edit_file", { path: "a.txt", old: "beta", new: "BETA" }, ctx(root)), /Edited a\.txt/);
  assert.equal(readFileSync(join(root, "a.txt"), "utf8"), "alpha\nBETA\ngamma\n");
  assert.match(await runTool("edit_file", { path: "a.txt", old: "nope", new: "x" }, ctx(root)), /^Error: .*not found/);
  writeFileSync(join(root, "twice.txt"), "x\nx\n");
  assert.match(await runTool("edit_file", { path: "twice.txt", old: "x", new: "y" }, ctx(root)), /^Error: .*2 times/);
});

test("run_command asks first, and a no means it does not run", async () => {
  const root = project();
  const declined = await runTool("run_command", { command: "node -e \"require('fs').writeFileSync('ran.txt','1')\"" }, ctx(root, "no"));
  assert.match(declined, /declined/);
  assert.throws(() => readFileSync(join(root, "ran.txt")));
  const ran = await runTool("run_command", { command: "node -e \"console.log(40 + 2)\"" }, ctx(root, "yes"));
  assert.match(ran, /exit code 0/);
  assert.match(ran, /42/);
});

test("a tool that fails returns an error the model can read, not a crash", async () => {
  const root = project();
  assert.match(await runTool("read_file", { path: "missing.txt" }, ctx(root)), /^Error: /);
  assert.match(await runTool("read_file", { path: "../../etc/passwd" }, ctx(root)), /^Error: .*outside/);
  assert.match(await runTool("no_such_tool", {}, ctx(root)), /^Error: unknown tool/);
});

test("toolCallsFromDeltas joins streamed pieces of each call", () => {
  const calls = toolCallsFromDeltas([
    [{ index: 0, id: "c1", function: { name: "read_file", arguments: '{"pa' } }],
    [{ index: 0, function: { arguments: 'th":"a.txt"}' } }],
    [{ index: 1, id: "c2", function: { name: "list_files", arguments: "{}" } }],
  ]);
  assert.deepEqual(calls, [
    { id: "c1", type: "function", function: { name: "read_file", arguments: '{"path":"a.txt"}' } },
    { id: "c2", type: "function", function: { name: "list_files", arguments: "{}" } },
  ]);
});

test("agentModel: auto picks by difficulty, a tier fixes the model", () => {
  const first = [{ role: "system", content: "s" }, { role: "user", content: "add a subtract function" }];
  assert.equal(agentModel(first, "auto", picks).model, "easy-model");
  const deeper = [...first, { role: "assistant", content: "x".repeat(30_000) }, { role: "user", content: "now add it to the README" }];
  assert.equal(agentModel(deeper, "auto", picks).model, "ordinary-model");
  const hard = [...first, { role: "tool", tool_call_id: "c", content: "Error: test failed" }, { role: "user", content: "the tests fail, debug why" }];
  const pick = agentModel(hard, "auto", picks);
  assert.equal(pick.model, "hard-model");
  assert.equal(pick.effort, "high");
  assert.equal(agentModel(hard, "low", picks).model, TIERS.low.model);
});

// A pretend Surplus that first asks to read a file, then answers.
function pretendSurplus() {
  const seen = [];
  const server = createServer(async (req, res) => {
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : {};
    seen.push({ path: req.url, body, auth: req.headers.authorization });
    if (req.url.startsWith("/v1/models/")) {
      return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ pricing: { prompt: "0.000002", completion: "0.00001" } }));
    }
    if (req.url !== "/v1/chat/completions") return res.writeHead(404).end();
    if (body.reasoning_effort === "unsupported") return res.writeHead(400).end("{}");
    const event = (e) => res.write(`data: ${JSON.stringify(e)}\n\n`);
    res.writeHead(200, { "content-type": "text/event-stream" });
    const answered = body.messages.some((m) => m.role === "tool");
    if (!answered) {
      event({ choices: [{ delta: { tool_calls: [{ index: 0, id: "c1", function: { name: "read_file", arguments: '{"path":' } }] } }] });
      event({ choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '"a.txt"}' } }] }, finish_reason: "tool_calls" }] });
      event({ choices: [], usage: { prompt_tokens: 100, completion_tokens: 10, buyer_cost_micro: 7 } });
    } else {
      event({ choices: [{ delta: { content: "The file has three lines." } }] });
      event({ choices: [{ delta: {}, finish_reason: "stop" }] });
      event({ choices: [], usage: { prompt_tokens: 200, completion_tokens: 20, buyer_cost_micro: 13 } });
    }
    res.end("data: [DONE]\n\n");
  });
  return { server, seen };
}

test("agentTurn runs the tool loop, streams the answer and adds up the receipt", async () => {
  const { server, seen } = pretendSurplus();
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const root = project();
  const out = [];
  const shown = [];
  try {
    const messages = [{ role: "system", content: "s" }, { role: "user", content: "how many lines in a.txt?" }];
    const r = await agentTurn({
      base: `http://127.0.0.1:${server.address().port}`,
      key: KEY,
      messages,
      mode: "auto",
      picks,
      ctx: ctx(root),
      io: { write: (t) => out.push(t), tool: (line) => shown.push(line) },
    });
    assert.equal(out.join(""), "The file has three lines.");
    assert.ok(shown.some((l) => /read_file/.test(l) && /a\.txt/.test(l)));
    const toolMsg = messages.find((m) => m.role === "tool");
    assert.match(toolMsg.content, /1\talpha/);
    assert.equal(r.steps, 2);
    assert.ok(Math.abs(r.paid - 0.00002) < 1e-12);
    assert.ok(r.list > r.paid);
    assert.deepEqual(r.models, { "easy-model": 2 });
    const chats = seen.filter((s) => s.path === "/v1/chat/completions");
    assert.equal(chats[0].auth, `Bearer ${KEY}`);
    assert.ok(chats[0].body.tools.length === AGENT_TOOLS.length);
    assert.equal(chats[0].body.stream, true);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
