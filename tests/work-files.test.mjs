import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../functions/_middleware.js";

function context(path, method = "GET") {
  const calls = { next: 0, asset: [] };
  return {
    calls,
    request: new Request("https://example.com" + path, { method }),
    env: {
      ASSETS: {
        async fetch(req) {
          calls.asset.push(new URL(req.url).pathname);
          return new Response("<!doctype html><title>Page not found | ZeroFilterDad</title>", { status: 200, headers: { "Content-Type": "text/html" } });
        },
      },
    },
    async next() {
      calls.next++;
      return new Response("page", { status: 200 });
    },
  };
}

test("script and test files get the not-found page", async () => {
  for (const p of ["/scripts/version-assets.mjs", "/tests/assets-and-live.test.mjs", "/scripts", "/tests/", "/scripts%2Fversion-assets.mjs",
    "/%73cripts/version-assets.mjs", "/scripts//version-assets.mjs", "/tests%2Fassets-and-live.test.mjs", "/SCRIPTS/version-assets.mjs"]) {
    const c = context(p);
    const res = await onRequest(c);
    assert.equal(res.status, 404, p);
    assert.equal(c.calls.next, 0, p);
    assert.deepEqual(c.calls.asset, ["/404.html"], p);
  }
  const head = context("/tests/assets-and-live.test.mjs", "HEAD");
  const res = await onRequest(head);
  assert.equal(res.status, 404);
  assert.equal(await res.text(), "");
});

test("site pages and assets continue as before", async () => {
  for (const p of ["/", "/about", "/assets/css/style.css", "/api/live", "/robots.txt", "/scriptsomething", "/testing.html", "/zsm/updates/latest.json"]) {
    const c = context(p);
    const res = await onRequest(c);
    assert.equal(res.status, 200, p);
    assert.equal(c.calls.next, 1, p);
  }
});
