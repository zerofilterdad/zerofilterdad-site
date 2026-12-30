import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { loadFunction } from "./helpers.mjs";

const { onRequestGet } = await loadFunction("functions/api/products.js");
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const env = { FOURTHWALL_STOREFRONT_TOKEN: "test-only-token" };
const page = (results, hasNextPage = false) => new Response(JSON.stringify({ results, paging: { hasNextPage } }));
const variant = (value, inStock, color) => ({ unitPrice: { value, currency: "USD" },
  stock: { type: "LIMITED", inStock }, attributes: { color: { name: color } } });

test("no token gives 503", async () => {
  assert.equal((await onRequestGet({ env: {} })).status, 503);
});
test("prices, sold-out state and hidden products are handled", async () => {
  globalThis.fetch = async () => page([
    { slug: "tee", name: "Tee", variants: [variant(20, 0, "Red"), variant(25, 3, "Blue")] },
    { slug: "gone", name: "Gone", variants: [variant(10, 0, "Red")] },
    { slug: "hidden", name: "Hidden", access: { type: "PRIVATE" } },
  ]);
  const r = await onRequestGet({ env });
  const text = await r.text();
  const d = JSON.parse(text);
  assert.deepEqual(d.products.map((p) => p.slug), ["tee", "gone"]);
  assert.equal(d.products[0].priceMin, 20);
  assert.equal(d.products[0].priceMax, 25);
  assert.equal(d.products[0].soldOut, false);
  assert.equal(d.products[1].soldOut, true);
  assert.ok(!text.includes("test-only-token"), "token must not be returned");
});
test("paging stops at five pages", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return page([], true); };
  await onRequestGet({ env });
  assert.equal(calls, 5);
});
test("upstream errors give 502", async () => {
  globalThis.fetch = async () => { throw new Error("down"); };
  assert.equal((await onRequestGet({ env })).status, 502);
});
test("BUG-4: the shop call has a time limit", async () => {
  let init;
  globalThis.fetch = async (_u, i) => { init = i; return page([]); };
  await onRequestGet({ env });
  assert.ok(init.signal, "no AbortSignal on the Fourthwall request");
});
