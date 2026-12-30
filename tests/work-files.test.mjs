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

const repoOnly = [
  "/README.md", "/CLAUDE.md", "/AGENTS.md", "/.gitignore", "/docs/zsm-updates-hosting.md",
  "/docs/new-notes.md", "/NOTES.md", "/assets/notes.md", "/docs/LICENSE.md",
  "/audit/SECURITY.md", "/audit", "/functions/api/live.js", "/functions/_middleware.js",
  "/package.json", "/package-lock.json", "/yarn.lock", "/wrangler.toml", "/wrangler.json",
  "/tsconfig.json", "/vite.config.js", "/_headers", "/_redirects",
];

test("repository-only files get the not-found page, including encoded addresses", async () => {
  for (const p of repoOnly) {
    const variants = [
      p,
      p.replace(/\.([^.\/]+)$/, "%2E$1"),
      "/" + p.slice(1).replace(/\//g, "%2F"),
      "/" + "%" + p.charCodeAt(1).toString(16).padStart(2, "0") + p.slice(2),
      "/" + p,
      p.toUpperCase(),
    ];
    for (const v of variants) {
      const c = context(v);
      const res = await onRequest(c);
      assert.equal(res.status, 404, v);
      assert.equal(c.calls.next, 0, v);
      assert.match(await res.text(), /Page not found/, v);
    }
  }
});

test("license, public pages and update files remain available", async () => {
  for (const p of ["/LICENSE.md", "/LICENSE%2Emd", "/index.html", "/404.html", "/.well-known/security.txt",
    "/zsm/version.json", "/zsm/updates/beta.json", "/zsm/updates/files/update.zip", "/llms.txt",
    "/sitemap.xml", "/assets/js/live-status.js", "/assets/vendor/cookieconsent-LICENSE.txt", "/.env", "/.git/config"]) {
    const c = context(p);
    const res = await onRequest(c);
    assert.equal(res.status, 200, p);
    assert.equal(c.calls.next, 1, p);
  }
});
