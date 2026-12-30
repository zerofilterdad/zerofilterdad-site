// Adds a content-based ?v= to local /assets addresses.
// Run after changing files in assets/:  node scripts/version-assets.mjs
// Check without changing anything:     node scripts/version-assets.mjs --check
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skipDirs = new Set([".git", "node_modules", "zsm", "_zfs", "functions"]);

function walk(root, dir = "") {
  const out = [];
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = dir ? dir + "/" + e.name : e.name;
    if (e.isDirectory()) {
      if (!skipDirs.has(e.name)) out.push(...walk(root, rel));
    } else if (e.isFile()) out.push(rel);
  }
  return out;
}

export function update(root = defaultRoot, { write = true } = {}) {
  const changed = [];
  const files = walk(root);
  function versioned(from, url) {
    const m = /^([^?#]+)(?:\?v=([^#&]*))?(#.*)?$/.exec(url);
    if (!m) return url;
    const [, base, , hash = ""] = m;
    const rel = base.startsWith("/")
      ? base.slice(1)
      : path.posix.normalize(path.posix.join(path.posix.dirname(from), base));
    if (!rel.startsWith("assets/") || rel.split("/").includes("..")) return url;
    const full = path.join(root, rel);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return url;
    const v = createHash("sha256").update(fs.readFileSync(full)).digest("hex").slice(0, 10);
    return base + "?v=" + v + hash;
  }
  function process(rel, transform) {
    const full = path.join(root, rel);
    const before = fs.readFileSync(full, "utf8");
    const after = transform(before);
    if (after !== before) {
      changed.push(rel);
      if (write) fs.writeFileSync(full, after);
    }
  }
  // Nested assets first, so the HTML gets the hash of the final CSS and JS files.
  for (const rel of files.filter((f) => f.startsWith("assets/css/") && f.endsWith(".css"))) {
    process(rel, (s) => s.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (all, q, url) => {
      if (/^(data:|https?:|\/\/)/i.test(url)) return all;
      const next = versioned(rel, url);
      return next === url ? all : "url(" + q + next + q + ")";
    }));
  }
  for (const rel of files.filter((f) => f.startsWith("assets/js/") && f.endsWith(".js"))) {
    process(rel, (s) => s.replace(/(["'])(\/?assets\/[^"'?#]+\.[A-Za-z0-9]+(?:\?v=[^"'#&]*)?(?:#[^"']*)?)\1/g,
      (all, q, url) => q + versioned(rel, url.startsWith("/") ? url : "/" + url).replace(/^\/assets\//, url.startsWith("/") ? "/assets/" : "assets/") + q));
  }
  for (const rel of files.filter((f) => f.endsWith(".html") && !f.startsWith("assets/"))) {
    process(rel, (s) => s.replace(/(^|["'(\s,])(\/assets\/[^\s"'()<>#,]+(?:\?v=[^\s"'()<>#&]*)?(?:#[^\s"'()<>]*)?)/g,
      (all, pre, url) => pre + versioned(rel, url)));
  }
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const changed = update(defaultRoot, { write: !check });
  if (check && changed.length) {
    console.error("Asset versions need updating. Run: node scripts/version-assets.mjs\n" + changed.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(changed.length ? "Updated " + changed.length + " file(s)." : "Asset versions are up to date.");
  }
}
