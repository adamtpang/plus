// plus code: two modes.
//   auto: a router on this machine picks the model for every request, by how
//         hard the request looks and by today's Surplus prices.
//   low, mid, high: you pick a tier, and every request uses its one model.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { AUTO_LEVELS, HOME_ITEMS, TIERS, autoPicks, homeItems, homeScreen, routeBody, startRouter, tierPrices } from "./plus.mjs";

const KEY = "inf_" + "5c5c".repeat(8);
const turn = (text, extra = {}) => ({
  model: "claude-sonnet-5.5",
  max_tokens: 32000,
  tools: [{ name: "Bash", input_schema: { type: "object" } }],
  messages: [{ role: "user", content: [{ type: "text", text }] }],
  ...extra,
});
const picks = { easy: "easy-model", ordinary: "ordinary-model", hard: "hard-model" };

test("three manual tiers, one model each", () => {
  assert.deepEqual(Object.keys(TIERS), ["low", "mid", "high"]);
  for (const t of Object.values(TIERS)) for (const k of ["label", "model"]) assert.ok(t[k], k);
});

test("auto has three levels, each with candidate models", () => {
  assert.deepEqual(AUTO_LEVELS.map((l) => l.level), ["easy", "ordinary", "hard"]);
  for (const l of AUTO_LEVELS) assert.ok(l.candidates.length >= 1);
});

test("auto: background requests are easy", () => {
  const r = routeBody({ model: "claude-haiku-4-5", max_tokens: 512, messages: [{ role: "user", content: "Write a title for this chat" }] }, "auto", picks);
  assert.equal(r.model, "easy-model");
  assert.match(r.reason, /background/);
});

test("auto: a short, plain request early in a session is easy", () => {
  const r = routeBody(turn("Add a --verbose flag to the CLI"), "auto", picks);
  assert.equal(r.model, "easy-model");
});

test("auto: an ordinary turn deeper in a session goes to the middle", () => {
  const body = turn("Now wire it into the help text " + "context ".repeat(4000));
  assert.equal(routeBody(body, "auto", picks).model, "ordinary-model");
});

test("auto: a hard turn goes to the top: debugging after a failed tool call", () => {
  const body = turn("The test still fails, debug why");
  body.messages.unshift({ role: "user", content: [{ type: "tool_result", tool_use_id: "t1", is_error: true, content: "Error: expected 3" }] });
  const r = routeBody(body, "auto", picks);
  assert.equal(r.model, "hard-model");
  assert.match(r.reason, /hard/);
});

test("auto: easy requests run without extended thinking, hard ones keep it", () => {
  const easy = routeBody(turn("hi", { thinking: { type: "enabled", budget_tokens: 4000 } }), "auto", picks);
  assert.equal(easy.body.thinking, undefined);
  const hardBody = turn("Refactor this module. " + "x".repeat(140_000), { thinking: { type: "enabled", budget_tokens: 4000 } });
  const hard = routeBody(hardBody, "auto", picks);
  assert.equal(hard.model, "hard-model");
  assert.deepEqual(hard.body.thinking, { type: "enabled", budget_tokens: 4000 });
});

test("a manual tier sends every request to its one model", () => {
  for (const body of [turn("Add a flag"), turn("The test fails, debug why " + "x".repeat(140_000)), { max_tokens: 100, messages: [] }]) {
    assert.equal(routeBody(body, "mid").model, TIERS.mid.model);
  }
  assert.equal(routeBody(turn("hi", { thinking: { type: "enabled", budget_tokens: 1 } }), "low").body.thinking, undefined);
});

test("autoPicks takes the cheapest healthy candidate at each level, and falls back to the first", () => {
  const prices = { a: { input: 1, output: 4 }, b: { input: 0.5, output: 2 } };
  const levels = [{ level: "easy", candidates: ["a", "b"] }, { level: "ordinary", candidates: ["c", "a"] }, { level: "hard", candidates: ["z"] }];
  assert.deepEqual(autoPicks(prices, levels), { easy: "b", ordinary: "a", hard: "z" });
});

// A pretend Surplus: public market data, and an /anthropic endpoint where
// non-Claude models refuse extended thinking, so the router's retry is tested.
function pretendSurplus() {
  const seen = [];
  const server = createServer(async (req, res) => {
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : {};
    seen.push({ path: req.url, body, auth: req.headers.authorization });
    if (req.url.startsWith("/api/markets/")) {
      const offer = { available: true, healthy: true, price_input_per_1m: 25000, price_output_per_1m: 125000, direct_input_per_1m: 3000000, discount_pct: 99.2 };
      return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ offers: [{ ...offer, healthy: false, price_input_per_1m: 1 }, offer] }));
    }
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

test("tierPrices reads today's best live offer for every model plus uses", async () => {
  const { server } = pretendSurplus();
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  try {
    const prices = await tierPrices(`http://127.0.0.1:${server.address().port}`);
    assert.equal(prices[TIERS.mid.model].input, 0.025);
    assert.equal(prices[TIERS.mid.model].output, 0.125);
    assert.equal(prices[TIERS.mid.model].discount, 99);
    assert.ok(prices[AUTO_LEVELS[2].candidates[0]]);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

test("the home screen offers auto first, then the three tiers, with today's prices", () => {
  assert.equal(HOME_ITEMS.find((i) => i.command === "code").mode, "auto");
  const priced = { input: 0.025, output: 0.126, discount: 99 };
  const prices = Object.fromEntries([...Object.values(TIERS).map((t) => t.model), ...AUTO_LEVELS.flatMap((l) => l.candidates)].map((m) => [m, priced]));
  prices[TIERS.high.model] = { input: 0.38, output: 1.89, discount: 81 };
  const status = { state: "ok", credit: 1, saved: 0.5, savedPct: 50, requests: 3, prices };
  const items = homeItems(status);
  assert.deepEqual(items.slice(0, 4).map((i) => i.mode), ["auto", "low", "mid", "high"]);
  const screen = homeScreen({ status, items, selected: 0, version: "1", color: false });
  assert.match(screen, /> 1\s+Auto/);
  assert.match(screen, /2\s+Low price/);
  assert.match(screen, /99% under list/);
  assert.match(screen, /\$0\.38/);
  assert.doesNotMatch(screen, /undefined|NaN/);
});

test("the router forwards to Surplus with the chosen model, retries a 400, and logs the pick", async () => {
  const { server, seen } = pretendSurplus();
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const logFile = join(mkdtempSync(join(tmpdir(), "plus-route-")), "route.log");
  const router = await startRouter({ mode: "auto", key: KEY, base: `http://127.0.0.1:${server.address().port}`, logFile, picks });
  try {
    const res = await fetch(`${router.url}/v1/messages?beta=true`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer something-else", "anthropic-beta": "some-beta" },
      body: JSON.stringify(turn("The test fails, debug why " + "x".repeat(140_000), { thinking: { type: "enabled", budget_tokens: 2000 } })),
    });
    assert.equal(res.status, 200);
    assert.match(await res.text(), /"model":"hard-model"/);
    const sent = seen.filter((s) => s.path.startsWith("/anthropic/v1/messages"));
    assert.equal(sent.at(-1).body.model, "hard-model");
    assert.equal(sent.at(-1).body.thinking, undefined, "retried without thinking after the 400");
    assert.equal(sent.at(-1).auth, `Bearer ${KEY}`, "always the Surplus key");
    assert.ok(existsSync(logFile));
    const line = JSON.parse(readFileSync(logFile, "utf8").trim().split("\n").at(-1));
    assert.equal(line.model, "hard-model");
    assert.equal(line.mode, "auto");
    assert.equal(line.retried, true);
  } finally {
    router.close();
    server.close();
    server.closeAllConnections();
  }
});
