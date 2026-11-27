import { randomBytes } from "node:crypto";
import { db } from "./db";

export * from "./calc";
import { computeTotals, DEFAULT_TERMS, STATUSES, UNITS, type Item, type ItemInput, type Quote, type QuoteEvent, type QuoteFields, type Status, type Unit } from "./calc";

export function newId(): string {
  // 10 url-safe chars, unguessable enough for a share link
  return randomBytes(8).toString("base64url").slice(0, 10);
}

export function appUrl(): string {
  const explicit = process.env.APP_URL?.replace(/\/$/, "");
  if (explicit) return explicit;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const links = (id: string) => ({
  edit_url: `${appUrl()}/dashboard/quotes/${id}`,
  client_url: `${appUrl()}/q/${id}`,
});

// ---------- row mapping (postgres returns numeric as string) ----------

type Row = Record<string, unknown>;
const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const str = (v: unknown) => (v === null || v === undefined ? null : String(v));
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : str(v));

function mapItem(r: Row): Item {
  return {
    id: num(r.id),
    section: String(r.section),
    name: String(r.name),
    description: str(r.description),
    unit: r.unit as Unit,
    qty: num(r.qty),
    price: num(r.price),
    position: num(r.position),
  };
}

function mapQuote(r: Row, items: Item[]): Quote {
  const q = {
    id: String(r.id),
    client_name: String(r.client_name),
    client_phone: str(r.client_phone),
    event_type: String(r.event_type),
    event_date: str(r.event_date),
    venue: str(r.venue),
    guests: num(r.guests),
    status: r.status as Status,
    notes: str(r.notes),
    terms: str(r.terms),
    tax_percent: num(r.tax_percent),
    discount: num(r.discount),
    created_via: String(r.created_via),
    responded_by: str(r.responded_by),
    responded_at: iso(r.responded_at),
    created_at: iso(r.created_at)!,
    updated_at: iso(r.updated_at)!,
    items,
  };
  return { ...q, totals: computeTotals(items, q.guests, q.tax_percent, q.discount) };
}

function cleanItem(i: ItemInput, position: number) {
  return {
    section: (i.section || "Menu").trim(),
    name: i.name.trim(),
    description: i.description?.trim() || null,
    unit: (UNITS as readonly string[]).includes(i.unit ?? "") ? (i.unit as Unit) : "per_plate",
    qty: Number.isFinite(i.qty) ? Number(i.qty) : 1,
    price: Number.isFinite(i.price) ? Number(i.price) : 0,
    position,
  };
}

// ---------- queries ----------

export async function getQuote(id: string): Promise<Quote | null> {
  const sql = await db();
  const [row] = await sql`select * from quotes where id = ${id}`;
  if (!row) return null;
  const items = await sql`select * from quote_items where quote_id = ${id} order by position, id`;
  return mapQuote(row, items.map(mapItem));
}

export async function listQuotes(opts: { status?: Status; search?: string } = {}): Promise<Quote[]> {
  const sql = await db();
  const like = opts.search ? `%${opts.search}%` : null;
  const rows = await sql`
    select * from quotes
    where (${opts.status ?? null}::text is null or status = ${opts.status ?? null})
      and (${like}::text is null or client_name ilike ${like} or event_type ilike ${like} or coalesce(venue,'') ilike ${like})
    order by updated_at desc
    limit 200`;
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id as string);
  const items = await sql`select * from quote_items where quote_id = any(${ids}) order by position, id`;
  const byQuote = new Map<string, Item[]>();
  for (const it of items) {
    const list = byQuote.get(it.quote_id as string) ?? [];
    list.push(mapItem(it));
    byQuote.set(it.quote_id as string, list);
  }
  return rows.map((r) => mapQuote(r, byQuote.get(r.id as string) ?? []));
}

export async function getEvents(id: string): Promise<QuoteEvent[]> {
  const sql = await db();
  const rows = await sql`select actor, action, created_at from quote_events where quote_id = ${id} order by created_at desc, id desc limit 50`;
  return rows.map((r) => ({ actor: String(r.actor), action: String(r.action), created_at: iso(r.created_at)! }));
}

async function logEvent(id: string, actor: string, action: string) {
  const sql = await db();
  await sql`insert into quote_events (quote_id, actor, action) values (${id}, ${actor}, ${action})`;
}

export async function createQuote(
  input: Partial<QuoteFields> & { client_name: string; event_type: string; items?: ItemInput[] },
  createdVia: "claude" | "app",
): Promise<Quote> {
  const sql = await db();
  const id = newId();
  await sql.begin(async (tx) => {
    await tx`
      insert into quotes (id, client_name, client_phone, event_type, event_date, venue, guests, notes, terms, tax_percent, discount, created_via)
      values (${id}, ${input.client_name.trim()}, ${input.client_phone ?? null}, ${input.event_type.trim()},
              ${input.event_date ?? null}, ${input.venue ?? null}, ${Math.max(0, Math.round(input.guests ?? 0))},
              ${input.notes ?? null}, ${input.terms ?? DEFAULT_TERMS}, ${input.tax_percent ?? 5}, ${input.discount ?? 0}, ${createdVia})`;
    const items = (input.items ?? []).filter((i) => i.name?.trim()).map((i, idx) => ({ quote_id: id, ...cleanItem(i, idx) }));
    if (items.length) await tx`insert into quote_items ${tx(items)}`;
  });
  await logEvent(id, createdVia === "claude" ? "Claude" : "You", "created this quote");
  return (await getQuote(id))!;
}

const FIELD_KEYS = [
  "client_name", "client_phone", "event_type", "event_date", "venue",
  "guests", "notes", "terms", "tax_percent", "discount",
] as const satisfies readonly (keyof QuoteFields)[];

export async function updateQuote(
  id: string,
  patch: Partial<QuoteFields> & { status?: Status },
  actor: string,
): Promise<Quote | null> {
  const sql = await db();
  const fields: Record<string, unknown> = {};
  for (const k of FIELD_KEYS) if (patch[k] !== undefined) fields[k] = patch[k];
  if (patch.status && (STATUSES as readonly string[]).includes(patch.status)) fields.status = patch.status;
  if (fields.guests !== undefined) fields.guests = Math.max(0, Math.round(Number(fields.guests)));
  if (Object.keys(fields).length === 0) return getQuote(id);
  const res = await sql`update quotes set ${sql(fields)}, updated_at = now() where id = ${id}`;
  if (res.count === 0) return null;
  await logEvent(id, actor, `updated ${Object.keys(fields).join(", ").replaceAll("_", " ")}`);
  return getQuote(id);
}

/** Used by the in-app editor: replaces fields and the full item list in one transaction. */
export async function saveQuote(id: string, fields: QuoteFields, items: ItemInput[]): Promise<Quote | null> {
  const sql = await db();
  let found = true;
  await sql.begin(async (tx) => {
    const res = await tx`
      update quotes set
        client_name = ${fields.client_name}, client_phone = ${fields.client_phone}, event_type = ${fields.event_type},
        event_date = ${fields.event_date}, venue = ${fields.venue}, guests = ${Math.max(0, Math.round(fields.guests))},
        notes = ${fields.notes}, terms = ${fields.terms}, tax_percent = ${fields.tax_percent}, discount = ${fields.discount},
        updated_at = now()
      where id = ${id}`;
    if (res.count === 0) { found = false; return; }
    await tx`delete from quote_items where quote_id = ${id}`;
    const rows = items.filter((i) => i.name?.trim()).map((i, idx) => ({ quote_id: id, ...cleanItem(i, idx) }));
    if (rows.length) await tx`insert into quote_items ${tx(rows)}`;
  });
  if (!found) return null;
  await logEvent(id, "You", "edited the quote in the app");
  return getQuote(id);
}

export async function addItems(id: string, items: ItemInput[], actor: string): Promise<Quote | null> {
  const sql = await db();
  const [row] = await sql`select coalesce(max(position), -1) as maxpos, (select count(*) from quotes where id = ${id}) as n from quote_items where quote_id = ${id}`;
  if (num(row.n) === 0) return null;
  const start = num(row.maxpos) + 1;
  const rows = items.filter((i) => i.name?.trim()).map((i, idx) => ({ quote_id: id, ...cleanItem(i, start + idx) }));
  if (rows.length) await sql`insert into quote_items ${sql(rows)}`;
  await sql`update quotes set updated_at = now() where id = ${id}`;
  await logEvent(id, actor, `added ${rows.map((r) => r.name).join(", ")}`);
  return getQuote(id);
}

export async function updateItem(
  id: string,
  itemId: number,
  patch: Partial<ItemInput>,
  actor: string,
): Promise<Quote | null> {
  const sql = await db();
  const fields: Record<string, unknown> = {};
  for (const k of ["section", "name", "description", "unit", "qty", "price"] as const) {
    if (patch[k] !== undefined) fields[k] = patch[k];
  }
  if (fields.unit !== undefined && !(UNITS as readonly string[]).includes(String(fields.unit))) delete fields.unit;
  if (Object.keys(fields).length) {
    const res = await sql`update quote_items set ${sql(fields)} where id = ${itemId} and quote_id = ${id}`;
    if (res.count === 0) return null;
    await sql`update quotes set updated_at = now() where id = ${id}`;
    await logEvent(id, actor, `changed item #${itemId}`);
  }
  return getQuote(id);
}

export async function removeItem(id: string, itemId: number, actor: string): Promise<Quote | null> {
  const sql = await db();
  const [gone] = await sql`delete from quote_items where id = ${itemId} and quote_id = ${id} returning name`;
  if (!gone) return null;
  await sql`update quotes set updated_at = now() where id = ${id}`;
  await logEvent(id, actor, `removed ${gone.name}`);
  return getQuote(id);
}

export async function deleteQuote(id: string): Promise<boolean> {
  const sql = await db();
  const res = await sql`delete from quotes where id = ${id}`;
  return res.count > 0;
}

/** Client-side response from the public share link. */
export async function respondToQuote(id: string, decision: "accepted" | "declined", name: string): Promise<boolean> {
  const sql = await db();
  const res = await sql`
    update quotes set status = ${decision}, responded_by = ${name.trim().slice(0, 120)}, responded_at = now(), updated_at = now()
    where id = ${id} and status in ('draft', 'sent')`;
  if (res.count === 0) return false;
  await logEvent(id, name.trim() || "Client", decision === "accepted" ? "accepted the quote" : "declined the quote");
  return true;
}

export async function markViewed(id: string) {
  const sql = await db();
  // Only log the first view so the activity feed stays readable.
  const [seen] = await sql`select 1 from quote_events where quote_id = ${id} and action = 'opened the client link' limit 1`;
  if (!seen) await logEvent(id, "Client", "opened the client link");
}

