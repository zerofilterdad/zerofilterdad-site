import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { loadFunction } from "./helpers.mjs";

const { onRequest } = await loadFunction("functions/api/subscribe.js");
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const env = { ZFD_SIGNUP_WORKER_URL: "https://worker.invalid/", ZFD_SIGNUP_WORKER_SECRET: "test-only" };
const post = (body, type = "application/json", e = env) =>
  onRequest({ env: e, request: new Request("https://site.invalid/api/subscribe", {
    method: "POST", headers: { "content-type": type }, body }) });
const upstream = (status, body) => { globalThis.fetch = async () => new Response(JSON.stringify(body), { status }); };
const good = JSON.stringify({ email: "a@example.com" });

test("GET is refused", async () => {
  const r = await onRequest({ env, request: new Request("https://site.invalid/api/subscribe") });
  assert.equal(r.status, 405);
});
test("missing configuration gives a clean 500", async () => {
  assert.equal((await post(good, "application/json", {})).status, 500);
});
test("bad email, honeypot, bad JSON and oversized body never reach the worker", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response("{}"); };
  assert.equal((await post(JSON.stringify({ email: "nope" }))).status, 400);
  assert.equal((await post(JSON.stringify({ email: "a@example.com", website: "x" }))).status, 400);
  assert.equal((await post("{broken")).status, 400);
  assert.equal((await post("x".repeat(3000))).status, 413);
  assert.equal(calls, 0);
});
test("success, rate limit and upstream failure are mapped", async () => {
  upstream(200, { ok: true });
  assert.equal((await post(good)).status, 200);
  upstream(429, { error: "slow" });
  assert.equal((await post(good)).status, 429);
  upstream(500, { error: "boom" });
  assert.equal((await post(good)).status, 502);
});
test("plain form posts work (visitors without JavaScript)", async () => {
  upstream(200, { ok: true });
  assert.equal((await post("email=a%40example.com", "application/x-www-form-urlencoded")).status, 200);
});
test("BUG-3: the worker call has a time limit", async () => {
  let init;
  globalThis.fetch = async (_u, i) => { init = i; return new Response('{"ok":true}'); };
  await post(good);
  assert.ok(init.signal, "no AbortSignal: a hung worker hangs the signup form");
});
