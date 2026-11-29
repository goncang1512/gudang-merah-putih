import { route } from "../../../lib/api";
import * as items from "../../../lib/services/item";
import { itemInput, optInt } from "../../../lib/form";

// GET /api/items?q=&kategori=&page= (semua pengguna). Harga beli hanya dikirim ke Admin.
export const GET = route({}, async ({ me, query, page }) => {
  const data = await items.list(
    me,
    {
      q: query.get("q") || undefined,
      categoryId: optInt(query.get("kategori")),
    },
    page,
  );
  return me.role === "ADMIN"
    ? data
    : { ...data, rows: data.rows.map(({ purchasePrice: _hidden, ...x }) => x) };
});

// POST /api/items, khusus Admin (SAD §9.2)
export const POST = route({ role: "ADMIN" }, async ({ me, body }) => {
  await items.create(me, itemInput(body));
  return "Barang berhasil ditambahkan.";
});
