import { idParam, route } from "../../../../lib/api";
import * as items from "../../../../lib/services/item";
import { itemInput } from "../../../../lib/form";

// PATCH /api/items/:id (SAD §11.2) dan DELETE (hanya barang tanpa riwayat transaksi), khusus Admin
export const PATCH = route({ role: "ADMIN" }, async ({ me, body, params }) => {
  await items.update(me, idParam(params), itemInput(body));
  return "Barang berhasil diubah.";
});

export const DELETE = route({ role: "ADMIN" }, async ({ me, params }) => {
  await items.remove(me, idParam(params));
  return "Barang berhasil dihapus.";
});
