import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

// Reuse one pool per server instance (Next dev hot-reloads modules, serverless reuses warm instances).
const g = globalThis as unknown as { __sql?: Sql; __schema?: Promise<void> };

function client(): Sql {
  if (!g.__sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const local = /localhost|127\.0\.0\.1/.test(url);
    g.__sql = postgres(url, {
      ssl: local ? false : "require",
      max: 5,
      idle_timeout: 20,
      prepare: false, // required for Supabase / pgbouncer transaction pooling
    });
  }
  return g.__sql;
}

const SCHEMA = `
create table if not exists quotes (
  id            text primary key,
  client_name   text not null,
  client_phone  text,
  event_type    text not null,
  event_date    text,
  venue         text,
  guests        integer not null default 0,
  status        text not null default 'draft',
  notes         text,
  terms         text,
  tax_percent   numeric(5,2)  not null default 5,
  discount      numeric(12,2) not null default 0,
  created_via   text not null default 'claude',
  responded_by  text,
  responded_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists quote_items (
  id          serial primary key,
  quote_id    text not null references quotes(id) on delete cascade,
  section     text not null default 'Menu',
  name        text not null,
  description text,
  unit        text not null default 'per_plate',
  qty         numeric(12,2) not null default 1,
  price       numeric(12,2) not null default 0,
  position    integer not null default 0
);
create index if not exists quote_items_quote_idx on quote_items (quote_id, position);

create table if not exists quote_events (
  id         serial primary key,
  quote_id   text not null references quotes(id) on delete cascade,
  actor      text not null,
  action     text not null,
  created_at timestamptz not null default now()
);
create index if not exists quote_events_quote_idx on quote_events (quote_id, created_at);
`;

/** Returns a ready-to-use client, creating tables on first use. */
export async function db(): Promise<Sql> {
  const sql = client();
  if (!g.__schema) {
    g.__schema = sql.unsafe(SCHEMA).then(() => undefined);
    g.__schema.catch(() => (g.__schema = undefined)); // retry on next call if it failed
  }
  await g.__schema;
  return sql;
}
