import Link from "next/link";
import { redirect } from "next/navigation";
import "../landing.css";
import { checkCredentials, isLoggedIn, startSession } from "@/lib/auth";
import { LandingAir } from "@/components/Landing";

async function login(formData: FormData) {
  "use server";
  const u = String(formData.get("username") ?? "");
  const p = String(formData.get("password") ?? "");
  const account = checkCredentials(u, p);
  if (!account) redirect("/login?error=1");
  await startSession(account);
  redirect("/dashboard");
}

/** The Daawat mark: a serving cloche drawn in gold, steam rising, the wordmark set letter by letter. */
function AnimatedMark() {
  return (
    <Link href="/" className="ld-mark" aria-label="Daawat home">
      <svg viewBox="0 0 120 92" aria-hidden>
        <path className="steam" d="M48 18c-4-5 4-8 0-13" />
        <path className="steam" d="M60 16c-4-5 4-8 0-13" />
        <path className="steam" d="M72 18c-4-5 4-8 0-13" />
        <path className="knob" d="M55 30a5 5 0 0 1 10 0" />
        <path className="dome" d="M16 72a44 42 0 0 1 88 0" />
        <path className="shine" d="M32 58a30 30 0 0 1 14-16" />
        <path className="base" d="M8 72h104M22 80h76" />
      </svg>
      <span className="ld-word" aria-hidden>
        {"Daawat".split("").map((c, i) => <span key={i} style={{ ["--i" as string]: i }}>{c}</span>)}
        <b>.</b>
      </span>
      <span className="tag">Catering quotes, planned by your Claude</span>
    </Link>
  );
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isLoggedIn()) redirect("/dashboard");
  const { error } = await searchParams;
  return (
    <div className="ld">
      <LandingAir />
      <main className="ld-login">
        <div className="ld-login-inner">
          <AnimatedMark />
          <form action={login} className="ld-card ld-form ld-rise" style={{ ["--d" as string]: 1500 }}>
            <h1>Caterer login</h1>
            {error && <p className="ld-error" role="alert">That username and password don’t match.</p>}
            <div className="ld-field">
              <label htmlFor="username">Username</label>
              <input id="username" name="username" autoComplete="username" required />
            </div>
            <div className="ld-field">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <button className="ld-btn" type="submit">Log in</button>
          </form>
          <Link href="/" className="ld-back ld-link">Back to the home page</Link>
        </div>
      </main>
    </div>
  );
}
