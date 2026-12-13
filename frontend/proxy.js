const APP_ORIGIN = "https://aethrixai.vercel.app";
const PROXY_PATH = "/__clerk";
const PROXY_URL = `${APP_ORIGIN}${PROXY_PATH}`;
const CLERK_FAPI = "https://frontend-api.clerk.dev";

export default async function proxy(request) {
  const incomingUrl = new URL(request.url);

  if (incomingUrl.origin !== APP_ORIGIN) {
    return new Response("Not found", { status: 404 });
  }

  if (
    incomingUrl.pathname !== PROXY_PATH &&
    !incomingUrl.pathname.startsWith(`${PROXY_PATH}/`)
  ) {
    return new Response("Not found", { status: 404 });
  }

  const secretKey = process.env.CLERK_SECRET_KEY;

  if (!secretKey?.startsWith("sk_live_")) {
    return new Response("Authentication service unavailable", {
      status: 503,
    });
  }

  const clientIp = request.headers
    .get("x-vercel-forwarded-for")
    ?.split(",")[0]
    ?.trim();

  if (!clientIp) {
    return new Response("Unable to verify client request", {
      status: 400,
    });
  }

  // Only forward requests to Clerk's fixed Frontend API.
  const target = new URL(CLERK_FAPI);

  target.pathname =
    incomingUrl.pathname.slice(PROXY_PATH.length) || "/";

  target.search = incomingUrl.search;

  const headers = new Headers(request.headers);

  for (const name of [
    "host",
    "connection",
    "content-length",
    "transfer-encoding",
    "accept-encoding",
    "upgrade",
  ]) {
    headers.delete(name);
  }

  headers.set("Clerk-Proxy-Url", PROXY_URL);
  headers.set("Clerk-Secret-Key", secretKey);
  headers.set("X-Forwarded-For", clientIp);

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method)
        ? undefined
        : await request.arrayBuffer(),
      redirect: "manual",
      cache: "no-store",
    });

    const responseHeaders = new Headers(upstream.headers);

    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("transfer-encoding");
    responseHeaders.delete("connection");
    responseHeaders.delete("clerk-secret-key");

    responseHeaders.set("Cache-Control", "private, no-store");

    const location = responseHeaders.get("location");

    if (location) {
      const redirectUrl = new URL(location, target);

      if (redirectUrl.origin === CLERK_FAPI) {
        responseHeaders.set(
          "Location",
          `${PROXY_URL}${redirectUrl.pathname}` +
            `${redirectUrl.search}${redirectUrl.hash}`
        );
      }
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return new Response("Authentication service unavailable", {
      status: 502,
    });
  }
}
