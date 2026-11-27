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

type Account = { user: string; pass: string };

/** The owner's login, plus an optional reviewer login (REVIEWER_USER / REVIEWER_PASSWORD) that can be removed on its own. */
function accounts(): Account[] {
  const list: Account[] = [{ user: env("ADMIN_USER", "volopay"), pass: env("ADMIN_PASSWORD", "daawat-demo") }];
  const ru = process.env.REVIEWER_USER, rp = process.env.REVIEWER_PASSWORD;
  if (ru && rp) list.push({ user: ru, pass: rp });
  return list;
}

// The cookie holds an HMAC of one account's credentials, so changing that password logs it out everywhere.
function token(a: Account) {
  return createHmac("sha256", env("SESSION_SECRET", "dev-secret-change-me")).update(`${a.user}:${a.pass}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Returns the matching account, or null. Checks every account so timing doesn't reveal which usernames exist. */
export function checkCredentials(u: string, p: string): Account | null {
  let found: Account | null = null;
  for (const a of accounts()) if (safeEqual(u, a.user) && safeEqual(p, a.pass)) found = a;
  return found;
}

export async function isLoggedIn() {
  const c = (await cookies()).get(COOKIE)?.value;
  return !!c && accounts().some((a) => safeEqual(c, token(a)));
}

export async function requireLogin() {
  if (!(await isLoggedIn())) redirect("/login");
}

export async function startSession(account: Account) {
  (await cookies()).set(COOKIE, token(account), {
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
