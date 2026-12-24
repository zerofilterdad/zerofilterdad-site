import { onRequestGet as __api_live_js_onRequestGet } from "/home/box/web65/zerofilterdad-site/functions/api/live.js"
import { onRequestGet as __api_products_js_onRequestGet } from "/home/box/web65/zerofilterdad-site/functions/api/products.js"
import { onRequest as __api_subscribe_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/api/subscribe.js"
import { onRequest as __docs_zsm_updates_hosting_md_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/docs/zsm-updates-hosting.md.js"
import { onRequest as ___gitignore_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/.gitignore.js"
import { onRequest as __AGENTS_md_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/AGENTS.md.js"
import { onRequest as __CLAUDE_md_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/CLAUDE.md.js"
import { onRequest as __google50007e5d0d65f3c8_html_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/google50007e5d0d65f3c8.html.js"
import { onRequest as __googleaf3dc006757963cb_html_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/googleaf3dc006757963cb.html.js"
import { onRequest as __README_md_js_onRequest } from "/home/box/web65/zerofilterdad-site/functions/README.md.js"

export const routes = [
    {
      routePath: "/api/live",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_live_js_onRequestGet],
    },
  {
      routePath: "/api/products",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_products_js_onRequestGet],
    },
  {
      routePath: "/api/subscribe",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api_subscribe_js_onRequest],
    },
  {
      routePath: "/docs/zsm-updates-hosting.md",
      mountPath: "/docs",
      method: "",
      middlewares: [],
      modules: [__docs_zsm_updates_hosting_md_js_onRequest],
    },
  {
      routePath: "/.gitignore",
      mountPath: "/",
      method: "",
      middlewares: [],
      modules: [___gitignore_js_onRequest],
    },
  {
      routePath: "/AGENTS.md",
      mountPath: "/",
      method: "",
      middlewares: [],
      modules: [__AGENTS_md_js_onRequest],
    },
  {
      routePath: "/CLAUDE.md",
      mountPath: "/",
      method: "",
      middlewares: [],
      modules: [__CLAUDE_md_js_onRequest],
    },
  {
      routePath: "/google50007e5d0d65f3c8.html",
      mountPath: "/",
      method: "",
      middlewares: [],
      modules: [__google50007e5d0d65f3c8_html_js_onRequest],
    },
  {
      routePath: "/googleaf3dc006757963cb.html",
      mountPath: "/",
      method: "",
      middlewares: [],
      modules: [__googleaf3dc006757963cb_html_js_onRequest],
    },
  {
      routePath: "/README.md",
      mountPath: "/",
      method: "",
      middlewares: [],
      modules: [__README_md_js_onRequest],
    },
  ]