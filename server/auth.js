import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "kd_seller_session";
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

export function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createSession(username, secret) {
  const payload = Buffer.from(JSON.stringify({
    sub: username,
    exp: Date.now() + SESSION_DURATION_MS
  })).toString("base64url");

  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySession(req, secret) {
  if (!secret) return null;

  const cookieHeader = req.headers?.cookie || "";
  const entry = cookieHeader.split(";").map(part => part.trim())
    .find(part => part.startsWith(`${COOKIE_NAME}=`));

  if (!entry) return null;

  const token = entry.slice(COOKIE_NAME.length + 1);
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");

  if (!safeEqual(signature, expected)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.sub || !Number.isFinite(data.exp) || data.exp <= Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function isHttpsRequest(req) {
  const forwardedProto = req?.headers?.["x-forwarded-proto"];
  if (typeof forwardedProto === "string") {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  }
  return Boolean(req?.socket?.encrypted);
}

export function sessionCookie(value, maxAge = 43200, isSecure = true) {
  const secureFlag = isSecure ? "; Secure" : "";
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly${secureFlag}; SameSite=Strict; Max-Age=${maxAge}`;
}
