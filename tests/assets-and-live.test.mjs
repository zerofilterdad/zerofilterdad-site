import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { onRequestGet } from "../functions/api/live.js";
import { update } from "../scripts/version-assets.mjs";

test("website asset addresses match the current files", () => {
  assert.deepEqual(update(undefined, { write: false }), []);
});

test("asset versions change when a file changes and keep fragments", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "site-assets-"));
  try {
    fs.mkdirSync(path.join(root, "assets/css"), { recursive: true });
    fs.mkdirSync(path.join(root, "assets/img"), { recursive: true });
    fs.writeFileSync(path.join(root, "assets/img/a.svg"), "<svg/>");
    fs.writeFileSync(path.join(root, "assets/css/a.css"), 'body{background:url("../img/a.svg")}');
    const page = path.join(root, "index.html");
    fs.writeFileSync(page, '<link href="/assets/css/a.css?v=5"><use href="/assets/img/a.svg#icon"><img srcset="/assets/img/a.svg 1x, /assets/img/a.svg 2x"><img src="https://example.com/assets/img/a.svg"><script src="/assets/js/missing.js"><\/script>');
    update(root);
    const first = fs.readFileSync(page, "utf8");
    assert.match(first, /\/assets\/css\/a\.css\?v=[a-f0-9]{10}/);
    assert.match(first, /\/assets\/img\/a\.svg\?v=[a-f0-9]{10}#icon/);
    assert.match(fs.readFileSync(path.join(root, "assets/css/a.css"), "utf8"), /a\.svg\?v=[a-f0-9]{10}/);
    assert.ok(first.includes('src="https://example.com/assets/img/a.svg"'));
    assert.ok(first.includes('src="/assets/js/missing.js"'));
    assert.deepEqual(update(root, { write: false }), []);
    fs.writeFileSync(path.join(root, "assets/img/a.svg"), "<svg><g/></svg>");
    assert.ok(update(root, { write: false }).length > 0);
    assert.equal(fs.readFileSync(page, "utf8"), first, "check mode does not write");
    update(root);
    assert.notEqual(fs.readFileSync(page, "utf8"), first);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

async function live(twitch, status = 200, tiktok = "") {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => String(url).includes("decapi.me")
    ? new Response(twitch, { status })
    : new Response(tiktok, { status: 200 });
  try {
    return await (await onRequestGet()).json();
  } finally {
    globalThis.fetch = original;
  }
}

test("live badge turns on for a Twitch uptime duration", async () => {
  for (const text of ["37 minutes, 32 seconds", "1 second", "1 hour, 2 minutes, 3 seconds\n", "2 Days, 0 Hours, 4 Minutes, 1 Second"]) {
    const r = await live(text);
    assert.equal(r.twitch, true, text);
    assert.equal(r.live, true, text);
  }
});

test("live badge stays off for offline, error and unexpected replies", async () => {
  for (const text of ["", "zerofilterdad is offline", "error", "An error has occurred", "Too many requests", "<html>Unavailable</html>", "5 minutes and an error", "null"]) {
    const r = await live(text);
    assert.equal(r.twitch, false, text);
    assert.equal(r.live, false, text);
  }
  assert.equal((await live("5 minutes", 503)).twitch, false);
});

test("TikTok can still turn on the live badge", async () => {
  const html = '<script id="SIGI_STATE">{"liveRoom":{"status":2}}<\/script>';
  const r = await live("service error", 200, html);
  assert.equal(r.twitch, false);
  assert.equal(r.tiktok, true);
  assert.equal(r.live, true);
});
