import { test } from "node:test";
import assert from "node:assert/strict";
import { runBrowser } from "./helpers.mjs";

const guard = (extra) => runBrowser("assets/js/consent-guard-v2.js", extra).window.zfdConsent;
const cookie = "cc_cookie=" + encodeURIComponent(JSON.stringify({ categories: ["necessary", "marketing"] }));

test("nothing optional is allowed before a choice", () => {
  const c = guard();
  assert.equal(c.allowed("necessary"), true);
  assert.equal(c.allowed("analytics"), false);
  assert.equal(c.allowed("marketing"), false);
});
test("a saved choice is honoured", () => {
  const c = guard({ cookie });
  assert.equal(c.allowed("marketing"), true);
  assert.equal(c.allowed("analytics"), false);
});
test("Global Privacy Control overrides a saved choice", () => {
  const c = guard({ cookie, navigator: { globalPrivacyControl: true } });
  assert.equal(c.allowed("marketing"), false);
});
test("a damaged cookie does not crash the page", () => {
  assert.equal(guard({ cookie: "cc_cookie=%E0%A4%A" }).allowed("marketing"), false);
});

const match = runBrowser("assets/js/mini-zero.js").window.__mzMatch;
for (const [question, want] of [
  ["when do you stream", "schedule"], ["where can I buy a hoodie", "merch"],
  ["join the discord", "community"], ["book a call", "consulting"],
  ["shedule", "schedule"], ["", null], ["purple elephants", null],
]) {
  test(`Mini Zero: "${question}" -> ${want}`, () => assert.equal(match(question), want));
}
