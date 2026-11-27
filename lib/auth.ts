import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "daawat_session";

const isProd = () => process.env.NODE_ENV === "production" && !!process.env.VERCEL;

// Dev defaults are public (they're in this repo), so a deployed app must never fall back to them.
function env(name: string, devDefault: string) {
  const v = process.env[name];
  if (v) return v;
  if (isProd()) throw new Error(`${name} is not set`);
  return devDefault;
}

const user = () => env("ADMIN_USER", "volopay");
const pass = () => env("ADMIN_PASSWORD", "daawat-demo");

// The cookie holds an HMAC of the credentials, so changing the password logs everyone out.
function token() {
  return createHmac("sha256", env("SESSION_SECRET", "dev-secret-change-me")).update(`${user()}:${pass()}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkCredentials(u: string, p: string) {
  return safeEqual(u, user()) && safeEqual(p, pass());
}

export async function isLoggedIn() {
  const c = (await cookies()).get(COOKIE)?.value;
  return !!c && safeEqual(c, token());
}

export async function requireLogin() {
  if (!(await isLoggedIn())) redirect("/login");
}

export async function startSession() {
  (await cookies()).set(COOKIE, token(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The MCP endpoint is guarded by a secret key in the connector URL (?key=…). Required when deployed. */
export function mcpKeyOk(req: Request) {
  const expected = process.env.MCP_TOKEN;
  if (!expected) return !isProd();
  const got = new URL(req.url).searchParams.get("key") ?? "";
  return safeEqual(got, expected);
}

/** Full connector URL including the key. Only show this to a logged-in caterer. */
export function mcpConnectorUrl(base: string) {
  const key = process.env.MCP_TOKEN;
  return `${base}/api/mcp${key ? `?key=${encodeURIComponent(key)}` : ""}`;
}
