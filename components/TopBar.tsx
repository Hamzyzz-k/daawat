import Link from "next/link";
import { redirect } from "next/navigation";
import { endSession } from "@/lib/auth";

async function logout() {
  "use server";
  await endSession();
  redirect("/login");
}

export default function TopBar() {
  return (
    <header className="topbar no-print">
      <div className="wrap">
        <Link href="/" className="logo" aria-label="Daawat home">Daawat<span>.</span></Link>
        <nav className="nav">
          <Link href="/dashboard" className="btn ghost">Quotes</Link>
          <Link href="/dashboard/connect" className="btn ghost">Connect Claude</Link>
          <form action={logout}><button className="btn ghost" type="submit">Log out</button></form>
        </nav>
      </div>
    </header>
  );
}
