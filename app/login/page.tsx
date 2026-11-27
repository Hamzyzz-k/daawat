import Link from "next/link";
import { redirect } from "next/navigation";
import { checkCredentials, isLoggedIn, startSession } from "@/lib/auth";
import { Mandala } from "@/components/Motion";

async function login(formData: FormData) {
  "use server";
  const u = String(formData.get("username") ?? "");
  const p = String(formData.get("password") ?? "");
  if (!checkCredentials(u, p)) redirect("/login?error=1");
  await startSession();
  redirect("/dashboard");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isLoggedIn()) redirect("/dashboard");
  const { error } = await searchParams;
  return (
    <main className="login-wrap">
      <Mandala size={720} style={{ left: "50%", top: "50%", marginLeft: -360, marginTop: -360 }} />
      <div className="blob" style={{ width: 380, height: 380, background: "rgba(184,19,47,.3)", top: "10%", left: "8%" }} />
      <div className="login-card-wrap rise" style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <Link href="/" className="logo" style={{ fontSize: "2.2rem" }}>Daawat<span>.</span></Link>
          <p className="muted small" style={{ margin: "4px 0 0" }}>Catering quotes, planned by your Claude</p>
        </div>
        <form action={login} className="card stack login-card">
          <h2>Caterer login</h2>
          {error && <div className="banner bad small">Wrong username or password.</div>}
          <div>
            <label htmlFor="username">Username</label>
            <input id="username" name="username" autoComplete="username" required />
          </div>
          <div>
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button className="btn primary lg" type="submit" style={{ width: "100%" }}>Log in</button>
        </form>
      </div>
    </main>
  );
}
