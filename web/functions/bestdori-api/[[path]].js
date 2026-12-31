/** @type {import('@cloudflare/workers-types').PagesFunction} */
export async function onRequest(context) {
  const pathParts = context.params.path;
  const path = Array.isArray(pathParts) ? pathParts.join("/") : String(pathParts ?? "");

  if (!path || path.includes("..") || !/^(tracker|charts|songs|events|cards)\//i.test(path)) {
    return new Response("Bad request", { status: 400 });
  }

  const reqUrl = new URL(context.request.url);
  const upstream = `https://bestdori.com/api/${path}${reqUrl.search || ""}`;
  const res = await fetch(upstream, {
    headers: { "User-Agent": "BangDream-Museum/1.0" },
  });

  if (!res.ok) {
    return new Response("Not found", { status: res.status });
  }

  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("Content-Type") || "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=60",
      "X-Bestdori-Proxy": "1",
    },
  });
}
