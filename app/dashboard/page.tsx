import Link from "next/link";
import { redirect } from "next/navigation";
import { requireLogin } from "@/lib/auth";
import { createQuote, inr, listQuotes, STATUSES, type Status } from "@/lib/quotes";
import TopBar from "@/components/TopBar";
import AutoRefresh from "@/components/AutoRefresh";
import { CountUp } from "@/components/Motion";
import QuoteRow from "@/components/QuoteRow";

export const dynamic = "force-dynamic";

async function newBlankQuote() {
  "use server";
  await requireLogin();
  const q = await createQuote({ client_name: "New client", event_type: "Event", guests: 100, items: [] }, "app");
  redirect(`/dashboard/quotes/${q.id}`);
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireLogin();
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as Status) : undefined;
  const quotes = await listQuotes({ status, search: sp.q || undefined });
  const all = status || sp.q ? await listQuotes() : quotes;
  const pipeline = all.filter((q) => q.status === "sent" || q.status === "draft").reduce((s, q) => s + q.totals.total, 0);
  const won = all.filter((q) => q.status === "accepted").reduce((s, q) => s + q.totals.total, 0);

  return (
    <>
      <TopBar />
      <AutoRefresh seconds={8} />
      <main className="wrap stack" style={{ padding: "28px 20px 60px" }}>
        <div className="row between">
          <h1 className="rise">Quotes</h1>
          <form action={newBlankQuote}><button className="btn primary" type="submit">+ Blank quote</button></form>
        </div>

        <div className="grid2">
          <div className="card stat-card rise" style={{ ["--d" as string]: 0 }}><div className="muted small">Quotes</div><div className="val"><CountUp value={all.length} /></div></div>
          <div className="card stat-card rise" style={{ ["--d" as string]: 100 }}><div className="muted small">Open pipeline</div><div className="val gold"><CountUp value={pipeline} format="inr" /></div></div>
          <div className="card stat-card rise" style={{ ["--d" as string]: 200 }}><div className="muted small">Accepted</div><div className="val" style={{ color: "var(--ok)" }}><CountUp value={won} format="inr" /></div></div>
        </div>

        <form className="row" method="get">
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search client, event or venue" style={{ maxWidth: 320 }} />
          <select name="status" defaultValue={status ?? ""} style={{ maxWidth: 160 }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn" type="submit">Filter</button>
        </form>

        <div className="card rise" style={{ padding: 0, overflowX: "auto", ["--d" as string]: 250 }}>
          {quotes.length === 0 ? (
            <div className="empty muted">
              No quotes yet. Ask Claude to <i>“make a Daawat quote for…”</i>, and it will show up here.
            </div>
          ) : (
            <table>
              <thead>
                <tr><th>Client</th><th>Event</th><th>Date</th><th className="right">Guests</th><th className="right">Total</th><th>Status</th><th>Source</th></tr>
              </thead>
              <tbody>
                {quotes.map((q, i) => (
                  <QuoteRow key={q.id} href={`/dashboard/quotes/${q.id}`} delay={300 + i * 60}>
                    <td><Link href={`/dashboard/quotes/${q.id}`} style={{ fontWeight: 500, color: "var(--ink)" }}>{q.client_name}</Link></td>
                    <td>{q.event_type}</td>
                    <td className="muted">{q.event_date ?? "—"}</td>
                    <td className="right">{q.guests}</td>
                    <td className="right gold num" style={{ fontWeight: 500 }}>{inr(q.totals.total)}</td>
                    <td><span className={`badge ${q.status}`}>{q.status}</span></td>
                    <td>{q.created_via === "claude" ? <span className="badge claude">Claude</span> : <span className="muted small">Manual</span>}</td>
                  </QuoteRow>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </>
  );
}
