// plus code: three tiers, and a local router that picks a model for every
// request Claude Code makes, by how hard the request looks.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { HOME_ITEMS, TIERS, homeItems, homeScreen, routeBody, startRouter, tierPrices } from "./plus.mjs";

const KEY = "inf_" + "5c5c".repeat(8);
const turn = (text, extra = {}) => ({
  model: "claude-sonnet-5.5",
  max_tokens: 32000,
  tools: [{ name: "Bash", input_schema: { type: "object" } }],
  messages: [{ role: "user", content: [{ type: "text", text }] }],
  ...extra,
});

test("the three tiers each name a light, a main and a heavy model", () => {
  assert.deepEqual(Object.keys(TIERS), ["low", "mid", "high"]);
  for (const t of Object.values(TIERS)) for (const k of ["label", "light", "main", "heavy"]) assert.ok(t[k], k);
});

test("background requests go to the light model", () => {
  const r = routeBody({ model: "claude-haiku-4-5", max_tokens: 512, messages: [{ role: "user", content: "Write a title for this chat" }] }, "mid");
  assert.equal(r.model, TIERS.mid.light);
  assert.match(r.reason, /background/);
});

test("an ordinary coding turn goes to the main model", () => {
  const r = routeBody(turn("Add a --verbose flag to the CLI"), "mid");
  assert.equal(r.model, TIERS.mid.main);
  assert.equal(r.body.model, TIERS.mid.main);
});

test("a hard turn goes to the heavy model: debugging after a failed tool call", () => {
  const body = turn("The test still fails, debug why");
  body.messages.unshift({ role: "user", content: [{ type: "tool_result", tool_use_id: "t1", is_error: true, content: "Error: expected 3" }] });
  const r = routeBody(body, "mid");
  assert.equal(r.model, TIERS.mid.heavy);
  assert.match(r.reason, /hard/);
});

test("a very long context with a refactor goes to the heavy model", () => {
  const r = routeBody(turn("Refactor this module. " + "x".repeat(140_000)), "high");
  assert.equal(r.model, TIERS.high.heavy);
});

test("the low tier turns extended thinking off to save money; the others keep it", () => {
  const low = routeBody(turn("hi", { thinking: { type: "enabled", budget_tokens: 4000 } }), "low");
  assert.equal(low.body.thinking, undefined);
  const high = routeBody(turn("hi", { thinking: { type: "enabled", budget_tokens: 4000 } }), "high");
  assert.deepEqual(high.body.thinking, { type: "enabled", budget_tokens: 4000 });
});

test("tierPrices reads today's best live offer for each tier's main model", async () => {
  const markets = createServer((req, res) => {
    const offer = { available: true, healthy: true, price_input_per_1m: 25000, price_output_per_1m: 125000, direct_input_per_1m: 3000000, direct_output_per_1m: 15000000, discount_pct: 99.2 };
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ offers: [{ ...offer, healthy: false, price_input_per_1m: 1 }, offer] }));
  });
  await new Promise((done) => markets.listen(0, "127.0.0.1", done));
  try {
    const prices = await tierPrices(`http://127.0.0.1:${markets.address().port}`);
    assert.equal(prices.mid.input, 0.025);
    assert.equal(prices.mid.output, 0.125);
    assert.equal(prices.mid.discount, 99);
  } finally {
    markets.close();
  }
});

test("the home screen starts with the three tiers and shows today's prices", () => {
  assert.ok(HOME_ITEMS.slice(0, 5).some((i) => i.command === "code"));
  const status = { state: "ok", credit: 1, saved: 0.5, savedPct: 50, requests: 3, tiers: { low: { input: 0.0012, output: 0.0042, discount: 99 }, mid: { input: 0.025, output: 0.126, discount: 99 }, high: { input: 0.38, output: 1.89, discount: 81 } } };
  const items = homeItems(status);
  assert.deepEqual(items.slice(0, 3).map((i) => i.tier), ["low", "mid", "high"]);
  const screen = homeScreen({ status, items, selected: 1, version: "1", color: false });
  assert.match(screen, /> 2\s+Middle/);
  assert.match(screen, /99% under list/);
  assert.match(screen, /\$0\.38/);
  assert.doesNotMatch(screen, /undefined|NaN/);
});

// A pretend Surplus /anthropic endpoint. Non-Claude models refuse thinking,
// the way a bridged seller can, so the router's retry is tested too.
function pretendSurplus() {
  const seen = [];
  const server = createServer(async (req, res) => {
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : {};
    seen.push({ path: req.url, body, auth: req.headers.authorization ?? req.headers["x-api-key"], beta: req.headers["anthropic-beta"] });
    if (!req.url.startsWith("/anthropic/v1/messages")) return res.writeHead(404).end();
    if (!body.model.startsWith("claude") && (body.thinking || req.headers["anthropic-beta"])) {
      return res.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({ error: { message: "thinking not supported" } }));
    }
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write(`event: message_start\ndata: ${JSON.stringify({ type: "message_start", message: { model: body.model } })}\n\n`);
    res.end(`event: message_stop\ndata: {"type":"message_stop"}\n\n`);
  });
  return { server, seen };
}

test("the router forwards to Surplus with the chosen model and streams the answer back", async () => {
  const { server, seen } = pretendSurplus();
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const logFile = join(mkdtempSync(join(tmpdir(), "plus-route-")), "route.log");
  const router = await startRouter({ tier: "mid", key: KEY, base: `http://127.0.0.1:${server.address().port}`, logFile });
  try {
    const res = await fetch(`${router.url}/v1/messages?beta=true`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${KEY}`, "anthropic-beta": "some-beta" },
      body: JSON.stringify(turn("Add a flag", { thinking: { type: "enabled", budget_tokens: 2000 } })),
    });
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.match(text, new RegExp(`"model":"${TIERS.mid.main}"`));
    const sent = seen.filter((s) => s.path.startsWith("/anthropic/v1/messages"));
    assert.equal(sent.at(-1).body.model, TIERS.mid.main);
    assert.equal(sent.at(-1).body.thinking, undefined, "retried without thinking after the 400");
    assert.equal(sent.at(-1).auth, `Bearer ${KEY}`);
    assert.ok(existsSync(logFile));
    const line = JSON.parse(readFileSync(logFile, "utf8").trim().split("\n").at(-1));
    assert.equal(line.model, TIERS.mid.main);
    assert.equal(line.tier, "mid");
  } finally {
    router.close();
    server.close();
    server.closeAllConnections();
  }
});
