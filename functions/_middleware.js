// Files used only while working on the site are not part of the public pages.
// Every other request continues as before.
import { onRequest as notFound } from "./README.md.js";

const WORK_DIRS = ["scripts", "tests", "audit", "docs", "functions"];
const PUBLIC_MARKDOWN = new Set(["/license.md"]);

function decodePath(pathname) {
  let p = pathname;
  for (let i = 0; i < 3; i++) {
    let d;
    try {
      d = decodeURIComponent(p);
    } catch (e) {
      d = p.replace(/%([0-7][0-9a-f])/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    }
    if (d === p) break;
    p = d;
  }
  const parts = [];
  for (const part of p.replace(/\\/g, "/").toLowerCase().split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts;
}

function isWorkFile(pathname) {
  const parts = decodePath(pathname);
  if (!parts.length) return false;
  const p = "/" + parts.join("/");
  const top = parts[0];
  const name = parts[parts.length - 1];

  if (WORK_DIRS.includes(top)) return true;
  if (/\.(md|markdown|mdx)$/.test(name)) return !PUBLIC_MARKDOWN.has(p);
  if (parts.length === 1 && /^\.(gitignore|gitattributes|gitmodules|editorconfig|npmrc|nvmrc|node-version|dev\.vars.*)$/.test(top)) return true;
  if (/^(package(-lock)?\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|pnpm-workspace\.yaml|bun\.lockb?|tsconfig(.*)?\.json|jsconfig(.*)?\.json|wrangler(\..+)?\.(toml|json|jsonc)|netlify\.toml|vercel\.json|dockerfile|docker-compose\.(ya?ml)|compose\.(ya?ml)|makefile)$/.test(name)) return true;
  if (/\.(config\.(js|mjs|cjs|ts|mts|cts|json)|toml|ya?ml)$/.test(name)) return true;
  if (parts.length === 1 && (top === "_headers" || top === "_redirects" || top === "_worker.js")) return true;
  return false;
}

export async function onRequest(context) {
  if (isWorkFile(new URL(context.request.url).pathname)) return notFound(context);
  return context.next();
}
