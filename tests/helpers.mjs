// Shared helpers for the audit tests. No dependencies.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const read = (p) => readFileSync(ROOT + p, "utf8");

// Load a Pages Function without needing a package.json.
export const loadFunction = (p) =>
  import("data:text/javascript," + encodeURIComponent(read(p)));

// Run a browser script against a stub page. Every element accepts any call.
export function stubElement() {
  const el = {
    style: { setProperty() {}, removeProperty() {} },
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, setAttribute() {}, removeAttribute() {},
    getAttribute: () => null, querySelector: () => stubElement(),
    querySelectorAll: () => [], appendChild() {}, contains: () => false,
    focus() {}, textContent: "", value: "", hidden: false,
  };
  return el;
}

export function runBrowser(p, extra = {}) {
  const window = { matchMedia: () => ({ matches: true }), addEventListener() {} };
  const document = {
    cookie: "", readyState: "loading", documentElement: stubElement(), head: stubElement(),
    getElementById: () => stubElement(), querySelector: () => stubElement(),
    querySelectorAll: () => [], createElement: () => stubElement(), addEventListener() {},
  };
  const context = {
    window, document, navigator: { userAgent: "test" }, location: { reload() {} },
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    setTimeout, clearTimeout, setInterval, clearInterval, ...extra,
  };
  if (extra.cookie) document.cookie = extra.cookie;
  vm.createContext(context);
  vm.runInContext(read(p), context);
  return context;
}
