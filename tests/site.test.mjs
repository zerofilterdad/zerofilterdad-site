import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { ROOT, read } from "./helpers.mjs";

const pages = [...readdirSync(ROOT), ...readdirSync(ROOT + "automation-guides").map((f) => "automation-guides/" + f)]
  .filter((f) => f.endsWith(".html") && !f.startsWith("google"));
const refs = (f) => [...read(f).matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);

test("every local link and file reference resolves", () => {
  const broken = [];
  for (const f of pages) for (const u of refs(f)) {
    if (/^(https?:|mailto:|tel:|data:|#|\/\/|\/api\/)/.test(u)) continue;
    const clean = u.split(/[?#]/)[0];
    if (clean === "" || clean === "/") continue;
    const p = clean.startsWith("/") ? clean.slice(1) : normalize(join(dirname(f), clean));
    if (![p, p + ".html", join(p, "index.html")].some((x) => existsSync(ROOT + x))) broken.push(f + " -> " + u);
  }
  assert.deepEqual(broken, []);
});
test("the beta update manifest matches its zip", () => {
  const m = JSON.parse(read("zsm/updates/beta.json"));
  const path = new URL(m.zip).pathname.slice(1);
  assert.equal(createHash("sha256").update(readFileSync(ROOT + path)).digest("hex"), m.sha256);
  assert.ok(m.zip.startsWith("https://zerofilterdad.com/"));
  assert.ok(m.signature);
});
test("BUG-2: assets cached for a year carry a version in their address", () => {
  const stale = new Set();
  for (const f of pages) for (const u of refs(f)) {
    if (!/assets\/(js|css)\//.test(u)) continue;
    if (!/\?v=|-v\d+\.|-\d+\.\d+\.\d+/.test(u)) stale.add(u.replace(/^\.\.\//, "/"));
  }
  assert.deepEqual([...stale], []);
});
