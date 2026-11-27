import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import {
  addItems, createQuote, getQuote, inr, links, listQuotes, removeItem, STATUSES, UNITS, updateItem, updateQuote,
  type Quote,
} from "@/lib/quotes";
import { mcpKeyOk } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// ---------- schemas ----------

const item = z.object({
  section: z.string().describe('Menu section, e.g. "Welcome Drinks", "Starters", "Main Course", "Desserts", "Services"'),
  name: z.string().min(1).describe("Dish or service name"),
  description: z.string().optional().describe("One short line the client will read"),
  unit: z.enum(UNITS).default("per_plate").describe(
    "per_plate = price is per guest and is multiplied by the guest count automatically. " +
      "per_unit = price × qty (e.g. 2 live counters). fixed = flat price (e.g. decoration).",
  ),
  qty: z.number().min(0).default(1).describe("Only used for per_unit items"),
  price: z.number().min(0).describe("Price in INR (per guest for per_plate items)"),
});

const eventFields = {
  client_name: z.string().min(1).describe("Client or family name"),
  client_phone: z.string().optional(),
  event_type: z.string().min(1).describe('e.g. "Wedding reception", "Corporate lunch", "Birthday"'),
  event_date: z.string().optional().describe("YYYY-MM-DD"),
  venue: z.string().optional(),
  guests: z.number().int().min(0).describe("Expected number of guests"),
  notes: z.string().optional().describe("Notes shown to the client, e.g. dietary arrangements"),
  terms: z.string().optional().describe("Payment / booking terms. Omit to use the caterer's default terms."),
  tax_percent: z.number().min(0).max(28).optional().describe("GST percent, default 5"),
  discount: z.number().min(0).optional().describe("Flat discount in INR"),
};

// ---------- helpers ----------

function summary(q: Quote) {
  const l = links(q.id);
  const lines = [
    `Quote ${q.id} — ${q.client_name}, ${q.event_type}${q.event_date ? ` on ${q.event_date}` : ""} (${q.guests} guests) — status: ${q.status}`,
    `Total ${inr(q.totals.total)} (${inr(q.totals.per_guest)} per guest incl. tax). Subtotal ${inr(q.totals.subtotal)}, discount ${inr(q.totals.discount)}, GST ${q.tax_percent}% ${inr(q.totals.tax)}.`,
    "Items:",
    ...q.items.map((i) => `  [#${i.id}] ${i.section} · ${i.name} — ${inr(i.price)} ${i.unit === "per_plate" ? "/plate" : i.unit === "per_unit" ? `× ${i.qty}` : "flat"}`),
    `Edit in Daawat: ${l.edit_url}`,
    `Client link (share with the client to accept): ${l.client_url}`,
  ];
  return lines.join("\n");
}

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const notFound = (id: string) => ({ ...text(`No quote found with id "${id}". Use list_quotes to find it.`), isError: true });

function fail(e: unknown) {
  console.error("[mcp]", e);
  return { ...text(`Daawat could not complete that: ${e instanceof Error ? e.message : String(e)}`), isError: true };
}

// ---------- server ----------

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "create_quote",
      {
        title: "Create catering quote",
        description:
          "Create a catering quote (proposal) in Daawat for an event. Plan the full menu first, then send every dish and service as items. " +
          "Daawat saves it, calculates totals and GST, lets the caterer edit it, and gives a share link the client can accept. " +
          "Returns the quote id, totals, edit link and client link — always show both links to the user.",
        inputSchema: z.object({ ...eventFields, items: z.array(item).min(1).max(150).describe("All menu items and services") }),
      },
      async (args) => {
        try {
          return text(summary(await createQuote(args, "claude")));
        } catch (e) { return fail(e); }
      },
    );

    server.registerTool(
      "list_quotes",
      {
        title: "List quotes",
        description: "List recent quotes in Daawat, newest first. Filter by status or search by client / event / venue.",
        inputSchema: z.object({
          status: z.enum(STATUSES).optional(),
          search: z.string().optional(),
        }),
        annotations: { readOnlyHint: true },
      },
      async ({ status, search }) => {
        try {
          const qs = await listQuotes({ status, search });
          if (!qs.length) return text("No quotes found.");
          return text(
            qs.map((q) => `${q.id} · ${q.client_name} · ${q.event_type} · ${q.event_date ?? "no date"} · ${q.guests} guests · ${inr(q.totals.total)} · ${q.status}`).join("\n"),
          );
        } catch (e) { return fail(e); }
      },
    );

    server.registerTool(
      "get_quote",
      {
        title: "Get quote",
        description: "Get the full current version of a quote, including edits the caterer made in the app and whether the client accepted.",
        inputSchema: z.object({ quote_id: z.string() }),
        annotations: { readOnlyHint: true },
      },
      async ({ quote_id }) => {
        try {
          const q = await getQuote(quote_id);
          return q ? text(summary(q)) : notFound(quote_id);
        } catch (e) { return fail(e); }
      },
    );

    server.registerTool(
      "update_quote",
      {
        title: "Update quote details",
        description: "Change event details on a quote (guest count, date, venue, discount, GST, notes, terms) or mark it as sent. Totals recalculate automatically.",
        inputSchema: z.object({
          quote_id: z.string(),
          ...Object.fromEntries(Object.entries(eventFields).map(([k, v]) => [k, v.optional()])),
          status: z.enum(["draft", "sent"]).optional().describe("Mark as sent once shared with the client"),
        }),
      },
      async ({ quote_id, ...patch }) => {
        try {
          const q = await updateQuote(quote_id, patch, "Claude");
          return q ? text(summary(q)) : notFound(quote_id);
        } catch (e) { return fail(e); }
      },
    );

    server.registerTool(
      "add_items",
      {
        title: "Add menu items",
        description: "Add dishes or services to an existing quote.",
        inputSchema: z.object({ quote_id: z.string(), items: z.array(item).min(1).max(150) }),
      },
      async ({ quote_id, items }) => {
        try {
          const q = await addItems(quote_id, items, "Claude");
          return q ? text(summary(q)) : notFound(quote_id);
        } catch (e) { return fail(e); }
      },
    );

    server.registerTool(
      "update_item",
      {
        title: "Update a menu item",
        description: "Change one item on a quote. Get item ids (#123) from get_quote.",
        inputSchema: z.object({
          quote_id: z.string(),
          item_id: z.number().int(),
          section: z.string().optional(),
          name: z.string().optional(),
          description: z.string().optional(),
          unit: z.enum(UNITS).optional(),
          qty: z.number().min(0).optional(),
          price: z.number().min(0).optional(),
        }),
      },
      async ({ quote_id, item_id, ...patch }) => {
        try {
          const q = await updateItem(quote_id, item_id, patch, "Claude");
          return q ? text(summary(q)) : notFound(quote_id);
        } catch (e) { return fail(e); }
      },
    );

    server.registerTool(
      "remove_item",
      {
        title: "Remove a menu item",
        description: "Remove one item from a quote. Get item ids (#123) from get_quote.",
        inputSchema: z.object({ quote_id: z.string(), item_id: z.number().int() }),
        annotations: { destructiveHint: true },
      },
      async ({ quote_id, item_id }) => {
        try {
          const q = await removeItem(quote_id, item_id, "Claude");
          return q ? text(summary(q)) : notFound(quote_id);
        } catch (e) { return fail(e); }
      },
    );
  },
  {
    serverInfo: { name: "daawat", version: "0.1.0" },
    instructions:
      "Daawat stores catering quotes for a caterer. You (the model) plan menus, quantities and pricing; Daawat saves the quote, " +
      "does the maths, and gives the caterer an editor and the client a link to accept. Prices are in INR.",
  },
);

// Reject requests without the connector key before they reach any tool.
async function guarded(req: Request) {
  if (!mcpKeyOk(req)) {
    return new Response(JSON.stringify({ error: "Missing or wrong key. Copy the connector URL from your Daawat dashboard." }), {
      status: 401, headers: { "Content-Type": "application/json" },
    });
  }
  return handler(req);
}

export { guarded as GET, guarded as POST, guarded as DELETE };
