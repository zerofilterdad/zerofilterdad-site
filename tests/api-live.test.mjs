import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { loadFunction } from "./helpers.mjs";

const { onRequestGet } = await loadFunction("functions/api/live.js");
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
function fake(twitch, tiktok = "<html></html>") {
  globalThis.fetch = async (u) => new Response(String(u).includes("decapi") ? twitch : tiktok);
}
const status = async () => (await onRequestGet()).json();

test("offline text means offline", async () => {
  fake("zerofilterdad is offline");
  assert.equal((await status()).live, false);
});
test("an uptime means Twitch is live", async () => {
  fake("2 hours, 5 minutes");
  assert.equal((await status()).twitch, true);
});
test("TikTok room status 2 means live", async () => {
  fake("zerofilterdad is offline", '<script id="SIGI_STATE" type="application/json">{"LiveRoom":{"liveRoom":{"status":2}}}</script>');
  assert.equal((await status()).tiktok, true);
});
test("network failure means offline", async () => {
  globalThis.fetch = async () => { throw new Error("down"); };
  assert.equal((await status()).live, false);
});
test("BUG-1: an error message from the uptime service is not 'live'", async () => {
  fake("[Error from Twitch API] 500: Internal Server Error");
  assert.equal((await status()).twitch, false);
});
