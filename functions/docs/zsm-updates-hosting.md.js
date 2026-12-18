// Internal repo notes must not be served publicly. Returns the site's normal
// 404 page with a 404 status. The file itself stays in the repo.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  url.pathname = "/404.html";
  url.search = "";
  let res = await context.env.ASSETS.fetch(new Request(url.toString(), { method: "GET" }));
  if (res.status >= 300 && res.status < 400 && res.headers.get("Location")) {
    res = await context.env.ASSETS.fetch(new Request(new URL(res.headers.get("Location"), url).toString(), { method: "GET" }));
  }
  const headers = new Headers(res.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.delete("Location");
  const body = context.request.method === "HEAD" ? null : res.body;
  return new Response(body, { status: 404, headers });
}
