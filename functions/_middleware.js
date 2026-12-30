// Files used only while working on the site are not part of the public pages.
// Every other request continues as before.
import { onRequest as notFound } from "./README.md.js";

function isWorkFile(pathname) {
  let p = pathname;
  for (let i = 0; i < 3; i++) {
    try {
      const d = decodeURIComponent(p);
      if (d === p) break;
      p = d;
    } catch (e) {
      break;
    }
  }
  p = p.replace(/\\/g, "/").replace(/\/{2,}/g, "/").toLowerCase();
  return p === "/scripts" || p.startsWith("/scripts/") || p === "/tests" || p.startsWith("/tests/");
}

export async function onRequest(context) {
  if (isWorkFile(new URL(context.request.url).pathname)) return notFound(context);
  return context.next();
}
