"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { computeTotals, inr, lineTotal, UNITS, type Quote, type QuoteEvent, type QuoteFields, type Unit } from "@/lib/calc";
import CopyButton from "./CopyButton";

type DraftItem = { key: string; section: string; name: string; description: string; unit: Unit; qty: number; price: number };

const UNIT_LABEL: Record<Unit, string> = { per_plate: "per plate", per_unit: "per unit", fixed: "fixed" };

let keySeq = 0;
const k = () => `k${++keySeq}`;

function toDraft(q: Quote) {
  const fields: QuoteFields = {
    client_name: q.client_name, client_phone: q.client_phone, event_type: q.event_type, event_date: q.event_date,
    venue: q.venue, guests: q.guests, notes: q.notes, terms: q.terms, tax_percent: q.tax_percent, discount: q.discount,
  };
  const items: DraftItem[] = q.items.map((i) => ({
    key: k(), section: i.section, name: i.name, description: i.description ?? "", unit: i.unit, qty: i.qty, price: i.price,
  }));
  return { fields, items };
}

export default function QuoteEditor({ initialQuote, initialEvents, clientUrl }: {
  initialQuote: Quote; initialEvents: QuoteEvent[]; clientUrl: string;
}) {
  const router = useRouter();
  const [quote, setQuote] = useState(initialQuote);
  const [events, setEvents] = useState(initialEvents);
  const [fields, setFields] = useState(() => toDraft(initialQuote).fields);
  const [items, setItems] = useState(() => toDraft(initialQuote).items);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [remoteChange, setRemoteChange] = useState(false);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 1800); };

  function load(q: Quote, ev: QuoteEvent[]) {
    const d = toDraft(q);
    setQuote(q); setEvents(ev); setFields(d.fields); setItems(d.items); setDirty(false); setRemoteChange(false);
  }

  // Poll for changes made elsewhere (Claude via MCP, or the client accepting).
  useEffect(() => {
    const t = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const r = await fetch(`/api/quotes/${quote.id}`, { cache: "no-store" });
      if (!r.ok) return;
      const data = (await r.json()) as { quote: Quote; events: QuoteEvent[] };
      if (data.quote.updated_at === quote.updated_at) return;
      if (dirtyRef.current) setRemoteChange(true);
      else { load(data.quote, data.events); flash("Updated with the latest changes"); }
    }, 5000);
    return () => clearInterval(t);
  }, [quote.id, quote.updated_at]);

  const totals = useMemo(
    () => computeTotals(items, Number(fields.guests) || 0, Number(fields.tax_percent) || 0, Number(fields.discount) || 0),
    [items, fields.guests, fields.tax_percent, fields.discount],
  );

  const sections = useMemo(() => {
    const order: string[] = [];
    for (const i of items) if (!order.includes(i.section)) order.push(i.section);
    return order;
  }, [items]);

  const setField = <K extends keyof QuoteFields>(key: K, value: QuoteFields[K]) => {
    setFields((f) => ({ ...f, [key]: value })); setDirty(true);
  };
  const setItem = (key: string, patch: Partial<DraftItem>) => {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i))); setDirty(true);
  };
  const removeItem = (key: string) => { setItems((l) => l.filter((i) => i.key !== key)); setDirty(true); };
  const addItem = (section: string) => {
    setItems((l) => {
      // insert after the last item of that section so sections stay grouped
      const idx = l.map((i) => i.section).lastIndexOf(section);
      const next: DraftItem = { key: k(), section, name: "", description: "", unit: "per_plate", qty: 1, price: 0 };
      const copy = [...l];
      copy.splice(idx === -1 ? copy.length : idx + 1, 0, next);
      return copy;
    });
    setDirty(true);
  };
  const addSection = () => {
    const name = prompt("Section name (e.g. Desserts, Live Counters, Services)");
    if (name?.trim()) addItem(name.trim());
  };

  async function save() {
    setSaving(true);
    try {
      const r = await fetch(`/api/quotes/${quote.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields, items: items.map(({ key: _k, ...i }) => i) }),
      });
      const data = await r.json();
      if (!r.ok) { flash(data.error ?? "Could not save"); return; }
      load(data.quote, data.events);
      flash("Saved");
    } finally { setSaving(false); }
  }

  async function setStatus(status: "draft" | "sent") {
    const r = await fetch(`/api/quotes/${quote.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    if (r.ok) { const d = await r.json(); setQuote(d.quote); setEvents(d.events); flash(status === "sent" ? "Marked as sent" : "Back to draft"); }
  }

  async function remove() {
    if (!confirm("Delete this quote? This cannot be undone.")) return;
    const r = await fetch(`/api/quotes/${quote.id}`, { method: "DELETE" });
    if (r.ok) router.push("/dashboard");
  }

  async function reloadRemote() {
    const r = await fetch(`/api/quotes/${quote.id}`, { cache: "no-store" });
    if (r.ok) { const d = await r.json(); load(d.quote, d.events); }
  }

  const responded = quote.status === "accepted" || quote.status === "declined";
  const whatsapp = `https://wa.me/${(fields.client_phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hello ${fields.client_name}, here is your catering quote for the ${fields.event_type}: ${clientUrl}`,
  )}`;

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <Link href="/dashboard" className="small">← All quotes</Link>
          <h1 style={{ marginTop: 6 }} className="rise">{fields.client_name || "Untitled"} · {fields.event_type}</h1>
          <div className="row small">
            <span className={`badge ${quote.status}`}>{quote.status}</span>
            {quote.created_via === "claude" && <span className="badge claude">Created by Claude</span>}
            {responded && quote.responded_by && (
              <span className="muted">{quote.status} by {quote.responded_by}</span>
            )}
          </div>
        </div>
        <div className="row">
          <a className="btn" href={clientUrl} target="_blank" rel="noreferrer">Client view ↗</a>
          <CopyButton text={clientUrl} label="Copy client link" />
          <button className="btn primary" onClick={save} disabled={!dirty || saving}>{saving ? "Saving…" : dirty ? "Save changes" : "Saved"}</button>
        </div>
      </div>

      {remoteChange && (
        <div className="banner warn">
          This quote was changed elsewhere (by Claude or the client) while you were editing.{" "}
          <button className="btn" onClick={reloadRemote}>Load latest (discard my edits)</button>
        </div>
      )}

      <div className="editor-layout">
        <div className="stack">
          <section className="card rise" style={{ ["--d" as string]: 80 }}>
            <h3>Event</h3>
            <div className="grid2">
              <div><label>Client name</label><input value={fields.client_name} onChange={(e) => setField("client_name", e.target.value)} /></div>
              <div><label>Client phone</label><input value={fields.client_phone ?? ""} onChange={(e) => setField("client_phone", e.target.value)} placeholder="+91…" /></div>
              <div><label>Event type</label><input value={fields.event_type} onChange={(e) => setField("event_type", e.target.value)} /></div>
              <div><label>Date</label><input type="date" value={fields.event_date ?? ""} onChange={(e) => setField("event_date", e.target.value)} /></div>
              <div><label>Venue</label><input value={fields.venue ?? ""} onChange={(e) => setField("venue", e.target.value)} /></div>
              <div><label>Guests</label><input type="number" min={0} value={fields.guests} onChange={(e) => setField("guests", Number(e.target.value))} /></div>
            </div>
          </section>

          <section className="card rise" style={{ overflowX: "auto", ["--d" as string]: 160 }}>
            <div className="row between"><h3>Menu & services</h3><button className="btn" onClick={addSection}>+ Section</button></div>
            {items.length === 0 && <p className="muted">No items yet. Add a section, or ask Claude to add the menu.</p>}
            <table className="items">
              <tbody>
                {sections.map((sec) => (
                  <SectionRows key={sec} section={sec} items={items.filter((i) => i.section === sec)} guests={Number(fields.guests) || 0}
                    onChange={setItem} onRemove={removeItem} onAdd={() => addItem(sec)} />
                ))}
              </tbody>
            </table>
          </section>

          <section className="card grid2 rise" style={{ ["--d" as string]: 240 }}>
            <div><label>Notes for the client</label><textarea value={fields.notes ?? ""} onChange={(e) => setField("notes", e.target.value)} /></div>
            <div><label>Terms</label><textarea value={fields.terms ?? ""} onChange={(e) => setField("terms", e.target.value)} /></div>
          </section>
        </div>

        <aside className="stack sticky">
          <section className="card totals rise" style={{ ["--d" as string]: 120 }}>
            <h3>Totals</h3>
            <div><span className="muted">Subtotal</span><span>{inr(totals.subtotal)}</span></div>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <span className="muted">Discount ₹</span>
              <input type="number" min={0} value={fields.discount} onChange={(e) => setField("discount", Number(e.target.value))} style={{ width: 110 }} />
            </div>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <span className="muted">GST %</span>
              <input type="number" min={0} max={28} value={fields.tax_percent} onChange={(e) => setField("tax_percent", Number(e.target.value))} style={{ width: 110 }} />
            </div>
            <div><span className="muted">GST</span><span>{inr(totals.tax)}</span></div>
            <div className="grand"><span>Total</span><span key={totals.total} className="pulse">{inr(totals.total)}</span></div>
            <div className="small muted"><span>Per guest</span><span>{inr(totals.per_guest)}</span></div>
          </section>

          <section className="card stack">
            {quote.status === "draft" && <button className="btn" onClick={() => setStatus("sent")}>Mark as sent</button>}
            {quote.status === "sent" && <button className="btn" onClick={() => setStatus("draft")}>Move back to draft</button>}
            {fields.client_phone && <a className="btn" href={whatsapp} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
            <button className="btn danger" onClick={remove}>Delete quote</button>
          </section>

          <section className="card">
            <h3>Activity</h3>
            <ul className="feed">
              {events.map((e, i) => (
                <li key={i}><b>{e.actor}</b> {e.action}<div className="muted small">{new Date(e.created_at).toLocaleString("en-IN")}</div></li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function SectionRows({ section, items, guests, onChange, onRemove, onAdd }: {
  section: string; items: DraftItem[]; guests: number;
  onChange: (key: string, p: Partial<DraftItem>) => void; onRemove: (key: string) => void; onAdd: () => void;
}) {
  return (
    <>
      <tr className="section-head">
        <td colSpan={5}>
          <input
            value={section}
            onChange={(e) => items.forEach((i) => onChange(i.key, { section: e.target.value }))}
            style={{ fontFamily: "var(--font-serif)", fontSize: "1.15rem", fontWeight: 500, color: "var(--gold)", background: "transparent", border: "none", padding: 0, boxShadow: "none" }}
            aria-label="Section name"
          />
        </td>
        <td className="right"><button className="btn ghost small" onClick={onAdd}>+ Item</button></td>
      </tr>
      {items.map((i) => (
        <tr key={i.key}>
          <td style={{ minWidth: 200 }}>
            <input value={i.name} placeholder="Dish or service" onChange={(e) => onChange(i.key, { name: e.target.value })} />
            <input value={i.description} placeholder="Short description (optional)" className="small" style={{ marginTop: 4, border: "none", padding: "2px 8px", color: "var(--muted)", background: "transparent" }}
              onChange={(e) => onChange(i.key, { description: e.target.value })} />
          </td>
          <td style={{ width: 140, minWidth: 130 }}>
            <select value={i.unit} onChange={(e) => onChange(i.key, { unit: e.target.value as Unit })}>
              {UNITS.map((u) => <option key={u} value={u}>{UNIT_LABEL[u]}</option>)}
            </select>
          </td>
          <td style={{ width: 70, minWidth: 60 }}>
            {i.unit === "per_unit"
              ? <input type="number" min={0} value={i.qty} onChange={(e) => onChange(i.key, { qty: Number(e.target.value) })} aria-label="Quantity" />
              : <span className="muted small">{i.unit === "per_plate" ? `× ${guests}` : "—"}</span>}
          </td>
          <td style={{ width: 110, minWidth: 100 }}>
            <input type="number" min={0} value={i.price} onChange={(e) => onChange(i.key, { price: Number(e.target.value) })} aria-label="Price" />
          </td>
          <td className="right num" style={{ width: 110, fontWeight: 500, color: "var(--ink)" }}>{inr(lineTotal(i, guests))}</td>
          <td className="right" style={{ width: 40 }}>
            <button className="btn ghost danger" onClick={() => onRemove(i.key)} aria-label="Remove item">✕</button>
          </td>
        </tr>
      ))}
    </>
  );
}
