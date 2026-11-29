import { withTx } from "../db";
import { itemRepository as items, type ItemFilter } from "../repositories/item";
import { categoryRepository as categories } from "../repositories/category";
import {
  activityLogRepository as logs,
  type LogEntry,
} from "../repositories/activityLog";
import { withStock } from "./stock";
import { HttpError, UserError } from "../form";
import { PAGE_SIZE, rupiah } from "../utils";
import type { SessionUser } from "./auth";
import type { Status } from "../../generated/prisma/client";

// ItemService (SAD §7.2, §9.2). KF-MST-02..05.
export type ItemInput = {
  code: string;
  name: string;
  categoryId: number;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  minStock: number;
  status: Status;
};

// Petugas hanya melihat barang aktif (SAD §6.2)
export async function list(
  me: SessionUser,
  f: Omit<ItemFilter, "onlyActive">,
  page: number,
) {
  const filter = { ...f, onlyActive: me.role !== "ADMIN" };
  const [rows, total] = await Promise.all([
    items.list(filter, (page - 1) * PAGE_SIZE, PAGE_SIZE),
    items.count(filter),
  ]);
  return { rows: await withStock(rows), total };
}

async function validate(data: ItemInput, id?: number) {
  if (await items.findByCode(data.code, id))
    throw new UserError("Kode barang sudah dipakai."); // KF-MST-03
  if (!(await categories.findById(data.categoryId)))
    throw new UserError("Kategori tidak ditemukan.");
}

export async function create(me: SessionUser, data: ItemInput) {
  await validate(data);
  await withTx(async (tx) => {
    await items.create(data, tx);
    await logs.create(
      {
        userId: me.id,
        type: "Tambah Barang",
        detail: `${data.code} - ${data.name}`,
      },
      tx,
    );
  });
}

export async function update(me: SessionUser, id: number, data: ItemInput) {
  const old = await items.findById(id);
  if (!old) throw new HttpError(404, "Barang tidak ditemukan.");
  await validate(data, id);
  const entries: LogEntry[] = [];
  const detail = `${data.code} - ${data.name}`;
  // KF-MST-04: setiap perubahan harga dicatat dengan nilai lama & baru
  if (
    old.purchasePrice !== data.purchasePrice ||
    old.sellingPrice !== data.sellingPrice
  )
    entries.push({
      userId: me.id,
      type: "Ubah Harga",
      detail,
      oldValue: `Beli ${rupiah(old.purchasePrice)}, Jual ${rupiah(old.sellingPrice)}`,
      newValue: `Beli ${rupiah(data.purchasePrice)}, Jual ${rupiah(data.sellingPrice)}`,
    });
  const changed = (
    ["code", "name", "categoryId", "unit", "minStock", "status"] as const
  ).filter((k) => old[k] !== data[k]);
  if (changed.length)
    entries.push({
      userId: me.id,
      type: "Ubah Barang",
      detail,
      oldValue: changed.map((k) => `${k}: ${old[k]}`).join(", "),
      newValue: changed.map((k) => `${k}: ${data[k]}`).join(", "),
    });
  await withTx(async (tx) => {
    await items.update(id, data, tx);
    for (const e of entries) await logs.create(e, tx);
  });
}

export async function remove(me: SessionUser, id: number) {
  const item = await items.findWithUsage(id);
  if (!item) throw new HttpError(404, "Barang tidak ditemukan.");
  // KF-MST-05: barang yang punya riwayat transaksi hanya boleh dinonaktifkan
  if (item._count.details)
    throw new UserError(
      `${item.name} sudah dipakai dalam transaksi sehingga tidak bisa dihapus. Nonaktifkan lewat tombol Edit.`,
    );
  await withTx(async (tx) => {
    await items.delete(id, tx);
    await logs.create(
      {
        userId: me.id,
        type: "Hapus Barang",
        detail: `${item.code} - ${item.name}`,
      },
      tx,
    );
  });
}
