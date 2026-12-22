import { getEnv } from "@/Lib/Config/Env";

export function verifyOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const expectedOrigin = new URL(getEnv().APP_URL).origin;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ||
    (host?.startsWith("localhost") || host?.startsWith("127.0.0.1") ? "http" : "https");
  const requestOrigin = host ? `${proto}://${host}` : null;

  const isAllowed = (candidate: string) =>
    candidate === expectedOrigin ||
    (requestOrigin !== null &&
      candidate === requestOrigin &&
      (candidate.startsWith("http://localhost:") ||
        candidate.startsWith("http://127.0.0.1:") ||
        candidate === expectedOrigin));

  const originHeader = request.headers.get("origin");
  if (originHeader) {
    return isAllowed(originHeader);
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    try {
      return isAllowed(new URL(refererHeader).origin);
    } catch {
      return false;
    }
  }

  return false;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  return "unknown";
}
