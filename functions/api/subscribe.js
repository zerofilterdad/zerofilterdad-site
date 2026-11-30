// Cloudflare Pages Function: POST /api/subscribe
// Validates the address, then calls the shared signup Worker server to server
// with site=zerofilterdad. Secrets stay in Pages env (Preview first).
// Never logs the body, the address, or the secret.

const EMAIL_RE = /^[a-z0-9._%+\-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const MAX_BODY = 2048;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

async function hashIp(ip) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(ip || "unknown")));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function clientIp(request) {
  const forwarded = String(request.headers.get("x-forwarded-for") || "")
    .split(",")[0]
    .trim();
  return request.headers.get("cf-connecting-ip") || forwarded || "unknown";
}

async function readJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY) {
    const err = new Error("too_large");
    err.code = "too_large";
    throw err;
  }
  const text = await request.text();
  if (text.length > MAX_BODY) {
    const err = new Error("too_large");
    err.code = "too_large";
    throw err;
  }
  if (!text) return {};
  const type = String(request.headers.get("content-type") || "");
  if (type.includes("application/json")) {
    const data = JSON.parse(text);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
    return {};
  }
  if (type.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams(text);
    const out = {};
    for (const [key, value] of params.entries()) out[key] = value;
    return out;
  }
  return {};
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: "POST, OPTIONS",
        "Cache-Control": "no-store",
      },
    });
  }

  if (request.method !== "POST") {
    return json(405, { ok: false, error: "method_not_allowed" });
  }

  const workerUrl = env.ZFD_SIGNUP_WORKER_URL;
  const secret = env.ZFD_SIGNUP_WORKER_SECRET;
  if (!workerUrl || !secret) {
    return json(500, { ok: false, error: "unavailable" });
  }

  let data;
  try {
    data = await readJson(request);
  } catch (err) {
    if (err && err.code === "too_large") {
      return json(413, { ok: false, error: "rejected" });
    }
    return json(400, { ok: false, error: "rejected" });
  }

  const honeypot = String(data.website || "").trim();
  if (honeypot) {
    return json(400, { ok: false, error: "rejected" });
  }

  const email = String(data.email || "").trim();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return json(400, { ok: false, error: "invalid_email" });
  }

  const endpoint = String(workerUrl).replace(/\/+$/, "") + "/subscribe";
  let upstream;
  try {
    upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + secret,
      },
      body: JSON.stringify({
        email,
        website: "",
        site: "zerofilterdad",
        ip_hash: await hashIp(clientIp(request)),
      }),
    });
  } catch {
    return json(502, { ok: false, error: "unavailable" });
  }

  let body;
  try {
    body = await upstream.json();
  } catch {
    return json(502, { ok: false, error: "unavailable" });
  }
  if (!body || typeof body !== "object") {
    return json(502, { ok: false, error: "unavailable" });
  }
  const error = typeof body.error === "string" ? body.error : "unavailable";
  if (upstream.ok && body.ok === true) {
    return json(200, { ok: true });
  }
  if (upstream.status === 400 && (error === "invalid_email" || error === "rejected")) {
    return json(400, { ok: false, error });
  }
  if (upstream.status === 429) {
    return json(429, { ok: false, error: "rate_limited" });
  }
  return json(502, { ok: false, error: "unavailable" });
}
