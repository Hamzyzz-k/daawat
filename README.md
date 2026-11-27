# Daawat

Catering quotes, planned by your Claude, run by Daawat.

A caterer describes an event to their own Claude ("wedding reception, 300 guests, Hyderabadi menu, about ₹900 a plate"). Claude plans the menu and pricing and sends it to Daawat over MCP. Daawat saves the quote, calculates totals and GST, lets the caterer edit it, and gives the client a link to accept.

**There is no AI inside Daawat.** No OpenAI, Anthropic or other AI keys. The customer's own Claude plan does the thinking; Daawat only pays for hosting and a database.

![Client view](docs/client-view.png)

## How it fits together

```
Caterer ──► Claude (customer's plan) ──MCP──► Daawat /api/mcp ──► Postgres
                                                  │
                    Caterer edits in /dashboard ◄─┤
                    Client accepts at /q/:id   ◄──┘
```

| Part | Where |
|---|---|
| MCP server (7 tools) | `app/api/mcp/route.ts` |
| Quote logic, totals, DB queries | `lib/quotes.ts`, `lib/calc.ts` |
| Schema (auto-created on first request) | `lib/db.ts` |
| Caterer dashboard + editor | `app/dashboard`, `components/QuoteEditor.tsx` |
| Client proposal + accept | `app/q/[id]/page.tsx` |

### MCP tools

| Tool | What it does |
|---|---|
| `create_quote` | Create a quote with event details and all menu items |
| `list_quotes` | List / search quotes, filter by status |
| `get_quote` | Current version, including caterer edits and client response |
| `update_quote` | Guests, date, venue, discount, GST, notes, terms, mark as sent |
| `add_items` | Add dishes or services |
| `update_item` | Change one item |
| `remove_item` | Remove one item |

Pricing units: `per_plate` (× guest count, so changing guests reprices the whole quote), `per_unit` (× qty), `fixed`.

## Run locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL to any Postgres
npm run dev                  # http://localhost:3000
npm run test:mcp             # exercises every MCP tool against the running app
                             # (deployed: MCP_URL="https://<app>/api/mcp?key=<MCP_TOKEN>" npm run test:mcp)
```

## Deploy (Vercel + Neon, both free)

1. Create a Postgres database on [neon.tech](https://neon.tech) and copy the connection string.
2. Push this repo to GitHub and import it on [vercel.com](https://vercel.com).
3. Add environment variables in Vercel: `DATABASE_URL`, `ADMIN_USER`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `MCP_TOKEN` (a long random string), `BUSINESS_NAME`, `BUSINESS_PHONE`, and `APP_URL` (your Vercel URL, without a trailing slash). The deployed app refuses to start a session if the login variables are missing, and rejects MCP calls without `MCP_TOKEN`.
4. Deploy. Tables are created automatically on the first request.

## Connect to Claude

1. Log in to the Daawat dashboard and open **Connect Claude**. Copy your private connector URL (`https://<your-app>.vercel.app/api/mcp?key=…`).
2. In Claude: **Settings → Connectors → Add custom connector**. Name: `Daawat`, URL: the one you copied.
3. In a new chat, turn Daawat on in the tools menu and ask:

> Make a Daawat quote for the Khan family's wedding reception on 20 December at Palace Grounds, Bengaluru. 300 guests, Hyderabadi menu with 2 veg and 2 non-veg starters, biryani, 2 desserts and a live chaat counter. Around ₹900 a plate.

## Known limits (v1)

- Single caterer workspace. The MCP endpoint is protected by a secret key in the connector URL; the next step is OAuth per caterer so each business only sees its own quotes.
- No login rate limiting yet (the password is long and random), and logging out doesn't revoke an existing session cookie; changing `ADMIN_PASSWORD` or `SESSION_SECRET` does.
- No payments yet; accepting a quote records the client's name and time.
