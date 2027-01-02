
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const tools = createRequire(import.meta.url)("../assets/js/creator-tools.js");

test("creator tools count X text and format hashtags", () => {
  assert.equal(tools.xLength("abc"), 3);
  assert.equal(tools.xLength("👨‍👩‍👧"), 2);
  assert.equal(tools.xLength("https://zerofilterdad.com/tools/"), 23);
  const out = tools.formatText(" Live  now ", "", "gaming, dad life, #Gaming", "block");
  assert.equal(out.post, "Live now\n\n#gaming #dadLife");
});

test("creator tools respect upload budget and daylight saving time", () => {
  for (const platform of ["twitch", "youtube", "both"]) {
    for (const upload of [0.5, 1, 2, 4, 8, 12, 30]) {
      const r = tools.recommend(platform, upload, 60, 1080);
      if (!r.error) assert.ok(r.total <= r.budget);
    }
  }
  assert.equal(tools.resolveTime(tools.parseWall("2027-03-14", "02:30"), "America/Chicago").length, 0);
  assert.equal(tools.resolveTime(tools.parseWall("2027-11-07", "01:30"), "America/Chicago").length, 2);
});

test("creator tool pages reuse the site header, footer and consent setup", () => {
  const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
  const base = read("cookies.html");
  const part = (s, tag) => s.match(new RegExp("<" + tag + "\\b[\\s\\S]*?</" + tag + ">"))[0];
  const sitemap = read("sitemap.xml");
  for (const slug of ["", "text-counter/", "safe-zone-checker/", "obs-settings/", "time-zone-converter/"]) {
    const s = read("tools/" + slug + "index.html");
    assert.equal(part(s, "header"), part(base, "header"));
    assert.equal(part(s, "footer"), part(base, "footer"));
    assert.equal(s.slice(0, s.indexOf("<title>")), base.slice(0, base.indexOf("<title>")));
    assert.ok(sitemap.includes("<loc>https://zerofilterdad.com/tools/" + slug + "</loc>"));
  }
});
