import { NextResponse } from "next/server";
import { z } from "zod";
import { isLoggedIn } from "@/lib/auth";
import { deleteQuote, getEvents, getQuote, saveQuote, UNITS, updateQuote } from "@/lib/quotes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const unauthorized = () => NextResponse.json({ error: "Not logged in" }, { status: 401 });
const missing = () => NextResponse.json({ error: "Quote not found" }, { status: 404 });

const nullableText = z.string().trim().nullable().transform((v) => (v ? v : null));

const SaveBody = z.object({
  fields: z.object({
    client_name: z.string().trim().min(1, "Client name is required"),
    client_phone: nullableText,
    event_type: z.string().trim().min(1, "Event type is required"),
    event_date: nullableText,
    venue: nullableText,
    guests: z.coerce.number().int().min(0),
    notes: nullableText,
    terms: nullableText,
    tax_percent: z.coerce.number().min(0).max(28),
    discount: z.coerce.number().min(0),
  }),
  items: z.array(
    z.object({
      section: z.string().trim().default("Menu"),
      name: z.string(),
      description: z.string().nullable().optional(),
      unit: z.enum(UNITS),
      qty: z.coerce.number().min(0),
      price: z.coerce.number().min(0),
    }),
  ).max(300),
});

export async function GET(_req: Request, { params }: Ctx) {
  if (!(await isLoggedIn())) return unauthorized();
  const { id } = await params;
  const q = await getQuote(id);
  if (!q) return missing();
  return NextResponse.json({ quote: q, events: await getEvents(id) });
}

export async function PUT(req: Request, { params }: Ctx) {
  if (!(await isLoggedIn())) return unauthorized();
  const { id } = await params;
  const parsed = SaveBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  const q = await saveQuote(id, parsed.data.fields, parsed.data.items);
  if (!q) return missing();
  return NextResponse.json({ quote: q, events: await getEvents(id) });
}

export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isLoggedIn())) return unauthorized();
  const { id } = await params;
  const body = z.object({ status: z.enum(["draft", "sent"]) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  const q = await updateQuote(id, { status: body.data.status }, "You");
  if (!q) return missing();
  return NextResponse.json({ quote: q, events: await getEvents(id) });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!(await isLoggedIn())) return unauthorized();
  const { id } = await params;
  return (await deleteQuote(id)) ? NextResponse.json({ ok: true }) : missing();
}
