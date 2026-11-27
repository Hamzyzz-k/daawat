// Pure types and maths shared by server code and client components (no Node imports here).

export const UNITS = ["per_plate", "per_unit", "fixed"] as const;
export type Unit = (typeof UNITS)[number];
export const STATUSES = ["draft", "sent", "accepted", "declined"] as const;
export type Status = (typeof STATUSES)[number];

export type ItemInput = {
  section?: string;
  name: string;
  description?: string | null;
  unit?: Unit;
  qty?: number;
  price: number;
};

export type Item = Required<Omit<ItemInput, "description">> & {
  id: number;
  description: string | null;
  position: number;
};

export type QuoteFields = {
  client_name: string;
  client_phone: string | null;
  event_type: string;
  event_date: string | null;
  venue: string | null;
  guests: number;
  notes: string | null;
  terms: string | null;
  tax_percent: number;
  discount: number;
};

export type Quote = QuoteFields & {
  id: string;
  status: Status;
  created_via: string;
  responded_by: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
  items: Item[];
  totals: Totals;
};

export type Totals = {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  per_guest: number;
};

export type QuoteEvent = { actor: string; action: string; created_at: string };

export const DEFAULT_TERMS =
  "50% advance to confirm the booking, balance on the event day. Final guest count to be confirmed 3 days before the event. Prices include service staff and standard serving equipment.";

const round = (n: number) => Math.round(n * 100) / 100;

/** per_plate lines scale with guest count; per_unit lines use qty; fixed lines are a flat price. */
export function lineTotal(item: Pick<Item, "unit" | "qty" | "price">, guests: number): number {
  if (item.unit === "per_plate") return round(item.price * guests);
  if (item.unit === "per_unit") return round(item.price * item.qty);
  return round(item.price);
}

export function computeTotals(
  items: Pick<Item, "unit" | "qty" | "price">[],
  guests: number,
  taxPercent: number,
  discount: number,
): Totals {
  const subtotal = round(items.reduce((s, i) => s + lineTotal(i, guests), 0));
  const d = Math.min(Math.max(discount, 0), subtotal);
  const tax = round(((subtotal - d) * taxPercent) / 100);
  const total = round(subtotal - d + tax);
  return { subtotal, discount: d, tax, total, per_guest: guests > 0 ? round(total / guests) : 0 };
}

export const inr = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
