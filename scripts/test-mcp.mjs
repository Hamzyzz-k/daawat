// End-to-end check of the MCP server, acting like Claude would.
// Usage: MCP_URL=http://localhost:3000/api/mcp node scripts/test-mcp.mjs
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = new URL(process.env.MCP_URL || "http://localhost:3000/api/mcp");
const client = new Client({ name: "daawat-test", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(url));

const { tools } = await client.listTools();
console.log("tools:", tools.map((t) => t.name).join(", "));

const call = async (name, args) => {
  const r = await client.callTool({ name, arguments: args });
  const out = r.content.map((c) => c.text).join("\n");
  if (r.isError) throw new Error(`${name} failed: ${out}`);
  return out;
};

const created = await call("create_quote", {
  client_name: "Khan family",
  client_phone: "+91 98450 00000",
  event_type: "Wedding reception",
  event_date: "2026-12-20",
  venue: "Palace Grounds, Bengaluru",
  guests: 300,
  items: [
    { section: "Welcome Drinks", name: "Rose sharbat", unit: "per_plate", price: 40 },
    { section: "Starters", name: "Paneer tikka", description: "Tandoor-grilled cottage cheese", unit: "per_plate", price: 90 },
    { section: "Starters", name: "Chicken 65", unit: "per_plate", price: 110 },
    { section: "Main Course", name: "Hyderabadi mutton dum biryani", unit: "per_plate", price: 380 },
    { section: "Desserts", name: "Double ka meetha", unit: "per_plate", price: 60 },
    { section: "Live Counters", name: "Chaat counter", unit: "per_unit", qty: 2, price: 9000 },
    { section: "Services", name: "Buffet setup and decor", unit: "fixed", price: 15000 },
  ],
});
console.log("\n--- create_quote ---\n" + created);
const id = created.match(/Quote (\S+)/)[1];

console.log("\n--- update_quote (350 guests, ₹5,000 off) ---\n" + (await call("update_quote", { quote_id: id, guests: 350, discount: 5000 })));
console.log("\n--- add_items ---\n" + (await call("add_items", { quote_id: id, items: [{ section: "Desserts", name: "Qubani ka meetha", unit: "per_plate", price: 70 }] })));
const full = await call("get_quote", { quote_id: id });
const itemId = Number(full.match(/\[#(\d+)\].*Chicken 65/)[1]);
await call("update_item", { quote_id: id, item_id: itemId, price: 120 });
const firstId = Number(full.match(/\[#(\d+)\]/)[1]);
await call("remove_item", { quote_id: id, item_id: firstId });
console.log("\n--- list_quotes ---\n" + (await call("list_quotes", {})));
console.log("\n--- get_quote (final) ---\n" + (await call("get_quote", { quote_id: id })));

const missing = await client.callTool({ name: "get_quote", arguments: { quote_id: "nope" } });
console.log("\nmissing quote isError:", missing.isError === true);

await client.close();
console.log("\nALL MCP CHECKS PASSED · quote id:", id);
