import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getQuote, inr, lineTotal, markViewed, respondToQuote } from "@/lib/quotes";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

const business = () => ({
  name: process.env.BUSINESS_NAME || "Sultan's Caterers",
  phone: process.env.BUSINESS_PHONE || "",
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const q = await getQuote(id);
  return { title: q ? `${business().name} · Quote for ${q.client_name}` : "Quote not found", robots: { index: false } };
}

// Separate actions per button: relying on the submitter's name/value is fragile.
async function respond(decision: "accepted" | "declined", formData: FormData) {
  const id = String(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim() || "Client";
  await respondToQuote(id, decision, name);
  redirect(`/q/${id}`);
}

async function accept(formData: FormData) {
  "use server";
  await respond("accepted", formData);
}

async function decline(formData: FormData) {
  "use server";
  await respond("declined", formData);
}

export default async function ClientQuote({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = await getQuote(id);
  if (!q) notFound();
  await markViewed(id);
  const b = business();

  const sections: string[] = [];
  for (const i of q.items) if (!sections.includes(i.section)) sections.push(i.section);
  const date = q.event_date
    ? new Date(q.event_date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : null;
  const open = q.status === "draft" || q.status === "sent";

  return (
    <main className="wrap narrow proposal">
      <div className="paper stack">
        <div className="head row between">
          <div>
            <div className="biz">{b.name}</div>
            {b.phone && <div className="muted small">{b.phone}</div>}
          </div>
          <div className="right small muted">Quote #{q.id}<br />{new Date(q.updated_at).toLocaleDateString("en-IN")}</div>
        </div>

        {q.status === "accepted" && <div className="banner ok">✓ Accepted by {q.responded_by}. {b.name} will be in touch to confirm the booking.</div>}
        {q.status === "declined" && <div className="banner bad">This quote was declined by {q.responded_by}.</div>}

        <div style={{ textAlign: "center" }}>
          <div className="ornament">✦ ✦ ✦</div>
          <h1 className="serif" style={{ fontSize: "clamp(1.7rem, 4vw, 2.3rem)" }}>{q.event_type} for {q.client_name}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {[date, q.venue, `${q.guests} guests`].filter(Boolean).join(" · ")}
          </p>
        </div>

        {sections.map((sec) => (
          <div className="menu-section" key={sec}>
            <h3>{sec}</h3>
            {q.items.filter((i) => i.section === sec).map((i) => (
              <div className="menu-item" key={i.id}>
                <div>
                  <div style={{ fontWeight: 600 }}>{i.name}</div>
                  {i.description && <div className="muted small">{i.description}</div>}
                </div>
                <div className="right small" style={{ whiteSpace: "nowrap" }}>
                  <div style={{ fontWeight: 600 }}>{inr(lineTotal(i, q.guests))}</div>
                  <div className="muted">
                    {i.unit === "per_plate" ? `${inr(i.price)} × ${q.guests}` : i.unit === "per_unit" ? `${inr(i.price)} × ${i.qty}` : "flat"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}

        <div className="row" style={{ justifyContent: "flex-end" }}>
          <div className="totals">
            <div><span className="muted">Subtotal</span><span>{inr(q.totals.subtotal)}</span></div>
            {q.totals.discount > 0 && <div><span className="muted">Discount</span><span>− {inr(q.totals.discount)}</span></div>}
            <div><span className="muted">GST ({q.tax_percent}%)</span><span>{inr(q.totals.tax)}</span></div>
            <div className="grand"><span>Total</span><span>{inr(q.totals.total)}</span></div>
            <div className="small muted"><span>Per guest</span><span>{inr(q.totals.per_guest)}</span></div>
          </div>
        </div>

        {q.notes && <div><h3>Notes</h3><p style={{ whiteSpace: "pre-wrap" }}>{q.notes}</p></div>}
        {q.terms && <div><h3>Terms</h3><p className="small muted" style={{ whiteSpace: "pre-wrap" }}>{q.terms}</p></div>}

        {open && (
          <form action={accept} className="card stack no-print accept-box">
            <input type="hidden" name="id" value={q.id} />
            <div>
              <label htmlFor="name">Your name</label>
              <input id="name" name="name" required placeholder="Name of the person confirming" />
            </div>
            <div className="row">
              <button className="btn primary" type="submit">Accept quote</button>
              <button className="btn" type="submit" formAction={decline} formNoValidate>Decline</button>
            </div>
          </form>
        )}

        <div className="row no-print" style={{ justifyContent: "center" }}>
          <PrintButton />
        </div>
      </div>
      <p className="muted small no-print" style={{ textAlign: "center", marginTop: 22 }}>Sent with <span className="logo" style={{ fontSize: "1rem" }}>Daawat<span>.</span></span></p>
    </main>
  );
}
