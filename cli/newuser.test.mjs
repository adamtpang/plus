// A brand-new user: sign up, add credit, code, without retyping commands,
// and a plain message (not a raw refusal) when the account has no credit.

import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { agentTurn, homeItems, homeStart, outOfCredit, reopensHome } from "./plus.mjs";

delete process.env.PLUS_SPEND_CAP;

test("with $0 credit, the home screen puts Add credit first and starts on it", () => {
  const status = { state: "ok", credit: 0 };
  const items = homeItems(status);
  assert.equal(items[0].command, "topup");
  assert.equal(items[0].label, "Add credit");
  assert.equal(homeStart(items, status), 0);
});

test("with credit, there is no Add credit row and Auto is picked", () => {
  const status = { state: "ok", credit: 4.2 };
  const items = homeItems(status);
  assert.ok(!items.some((i) => i.command === "topup"));
  assert.equal(items[homeStart(items, status)].mode, "auto");
});

test("with no key, the screen starts on Sign up", () => {
  const status = { state: "no-key" };
  const items = homeItems(status);
  assert.equal(items[homeStart(items, status)].command, "signup");
});

test("signing up, logging in and adding credit come back to the home screen", () => {
  for (const c of ["signup", "login", "topup"]) assert.ok(reopensHome(c), c);
  for (const c of ["code", "quit", "help", "claude"]) assert.ok(!reopensHome(c), c);
});

test("outOfCredit spots a payment refusal, and nothing else", () => {
  assert.ok(outOfCredit(402, ""));
  assert.ok(outOfCredit(400, JSON.stringify({ error: { message: "Insufficient balance for this request" } })));
  assert.ok(outOfCredit(403, "not enough credit"));
  assert.ok(!outOfCredit(401, "invalid api key"));
  assert.ok(!outOfCredit(400, "model not found"));
});

test("a turn on an account with no credit says how to add some", async () => {
  const server = createServer((req, res) => {
    req.resume();
    res.writeHead(402, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: { code: "payment_required", message: "Insufficient credit" } }));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await assert.rejects(
      agentTurn({
        base,
        key: "inf_" + "1".repeat(32),
        messages: [{ role: "user", content: "hi" }],
        mode: "low",
        picks: {},
        ctx: { root: mkdtempSync(tmpdir() + "/plus-nu-"), approve: async () => "no" },
        io: { write: () => {} },
      }),
      (err) => /no credit/i.test(err.message) && /topup 10/.test(err.message),
    );
  } finally {
    server.close();
  }
});

test("the credit estimate counts Stripe's invoice fee too, up to its cap", async () => {
  const { creditEstimate } = await import("./plus.mjs");
  const bal = { stripe_fee_bps: 290, stripe_fee_fixed_micro: "300000", stripe_invoice_fee_bps: 40, stripe_invoice_fee_max_micro: "2000000" };
  // The real top-up on 1 December 2026: $10 by card credited $9.37.
  assert.equal(creditEstimate(10, bal).toFixed(2), "9.37");
  // $2000: 0.4% would be $8, but the invoice fee stops at $2.
  assert.equal(creditEstimate(2000, bal).toFixed(2), "1939.70");
  // An account whose reply has no invoice fee is worked out as before.
  assert.equal(creditEstimate(50, { stripe_fee_bps: 290, stripe_fee_fixed_micro: "300000" }).toFixed(2), "48.25");
});

import { homeScreen } from "./plus.mjs";

const visible = (s) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "");
const manyItems = Array.from({ length: 17 }, (_, i) => ({ command: "x" + i, label: "Item " + i, hint: "a long hint ".repeat(12) }));
const okStatus = { state: "ok", credit: 5, saved: 0, savedPct: 0, requests: 0 };

test("the home screen never draws a line wider than the terminal", () => {
  for (const color of [true, false]) {
    const screen = homeScreen({ status: okStatus, items: manyItems, selected: 0, version: "1", color, columns: 60 });
    for (const line of screen.split("\n")) assert.ok(visible(line).length < 60, `too wide: ${visible(line).length}`);
    // With colour off, a cut line must not gain a colour code.
    if (!color) assert.equal(screen, visible(screen));
  }
});

test("the home screen fits a short terminal and keeps the selected row in view", () => {
  const screen = homeScreen({ status: okStatus, items: manyItems, selected: 15, version: "1", color: false, rows: 14 });
  assert.ok(screen.split("\n").length <= 14, `too tall: ${screen.split("\n").length}`);
  assert.match(screen, /> .*Item 15/);
  assert.doesNotMatch(screen, /Item 0  /);
});

test("with room to spare the home screen shows every row", () => {
  const screen = homeScreen({ status: okStatus, items: manyItems, selected: 0, version: "1", color: false, rows: 60, columns: 400 });
  for (let i = 0; i < 17; i++) assert.match(screen, new RegExp(`Item ${i}  `));
});
