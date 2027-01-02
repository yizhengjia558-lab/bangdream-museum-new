export async function onRequest(context) {
  const reqUrl = new URL(context.request.url);
  const rawPath = reqUrl.pathname.replace(/^\/assets\/?/, "");
  if (!rawPath || rawPath.includes("..")) {
    return new Response("Bad request", { status: 400 });
  }

  const upstream = `https://yizhengjia558-lab.github.io/bangdream-museum-new/assets/${rawPath}`;
  const res = await fetch(upstream, {
    headers: { "User-Agent": "BangDream-Museum-EdgeOne/1.0" },
  });

  if (!res.ok) {
    return new Response("Not found", { status: res.status });
  }

  const contentType = res.headers.get("Content-Type") ?? "";
  if (contentType.includes("text/html")) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": contentType || "application/octet-stream",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=2592000, immutable",
    },
  });
}
