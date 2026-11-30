import { itemRepository as items } from "../repositories/item";
import { transactionRepository as trxs } from "../repositories/transaction";
import { correctionRepository as corrections } from "../repositories/correction";
import { activityLogRepository as logs } from "../repositories/activityLog";
import { withStock } from "./stock";
import { ymd } from "../utils";
import type { SessionUser } from "./auth";

// ReportService (SAD §7.2, §9.5). SRS §4.3.

// KF-STK-06: jumlah jenis barang, transaksi masuk & keluar hari ini, barang stok menipis
export async function dashboard(me: SessionUser) {
  const isAdmin = me.role === "ADMIN";
  const today = new Date(ymd(new Date()));
  const week = Array.from(
    { length: 7 },
    (_, i) => new Date(+today - (6 - i) * 86_400_000),
  );
  const [active, todayCount, perDay, recent, activities, pending] =
    await Promise.all([
      items.listActive(),
      trxs.countByTypeOn(today),
      trxs.countPerDaySince(week[0]),
      trxs.recent(5, isAdmin ? undefined : me.id),
      isAdmin ? logs.list({}, 0, 5) : [],
      corrections.count({
        status: "MENUNGGU",
        requestedById: isAdmin ? undefined : me.id,
      }),
    ]);
  const low = (
    await withStock(
      active.map(({ id, code, name, unit, minStock }) => ({
        id,
        code,
        name,
        unit,
        minStock,
      })),
    )
  )
    .filter((i) => i.stock <= i.minStock)
    .sort((a, b) => a.stock - b.stock);
  const count = (t: string) =>
    todayCount.find((r) => r.type === t)?._count ?? 0;
  const byDay = new Map(perDay.map((r) => [ymd(r.date), r._count]));
  return {
    today,
    activeItems: active.length,
    todayIn: count("MASUK"),
    todayOut: count("KELUAR"),
    pending,
    recent,
    activities,
    low,
    week: week.map((date) => ({ date, count: byDay.get(ymd(date)) ?? 0 })),
  };
}

// Laporan stok / nilai persediaan per tanggal
export async function stock(
  until: Date,
  categoryId?: number,
  kondisi?: string,
) {
  const rows = await withStock(await items.listActive(categoryId), until);
  return rows.filter(
    (i) => !kondisi || (kondisi === "menipis") === i.stock <= i.minStock,
  );
}

// Laporan barang masuk / keluar per periode
export async function movement(
  type: "MASUK" | "KELUAR",
  from: Date,
  to: Date,
  categoryId?: number,
) {
  const transactions = await trxs.forReport(type, from, to, categoryId);
  const perItem = new Map<
    number,
    { code: string; name: string; unit: string; qty: number }
  >();
  for (const t of transactions)
    for (const d of t.details) {
      if (categoryId && d.item.categoryId !== categoryId) continue;
      const row = perItem.get(d.itemId) ?? {
        code: d.item.code,
        name: d.item.name,
        unit: d.item.unit,
        qty: 0,
      };
      row.qty += d.qty;
      perItem.set(d.itemId, row);
    }
  return {
    transactions,
    totals: [...perItem.values()].sort((a, b) => a.name.localeCompare(b.name)),
  };
}
