import { route } from "../../../../lib/api";
import * as reports from "../../../../lib/services/report";
import { HttpError, optDate, optInt, UserError } from "../../../../lib/form";
import { ymd } from "../../../../lib/utils";

// GET /api/reports/:type (SAD 11.2)
//   dashboard                                   ringkasan dasbor
//   stok | nilai   ?sampai=&kategori=&kondisi=  posisi stok per tanggal (nilai: khusus Admin)
//   masuk | keluar ?dari=&sampai=&kategori=     transaksi per periode
export const GET = route({}, async ({ me, params, query }) => {
  const categoryId = optInt(query.get("kategori"));
  const to = optDate(query.get("sampai")) ?? new Date(ymd(new Date()));
  const kondisi = query.get("kondisi") || undefined;
  switch (params.type) {
    case "dashboard":
      return reports.dashboard(me);
    case "nilai":
      if (me.role !== "ADMIN")
        throw new HttpError(
          403,
          "Akses ditolak: laporan nilai persediaan khusus Admin.",
        );
      return reports.stock(to, categoryId, kondisi);
    case "stok": {
      const rows = await reports.stock(to, categoryId, kondisi);
      return me.role === "ADMIN"
        ? rows
        : rows.map(({ purchasePrice: _hidden, ...x }) => x);
    }
    case "masuk":
    case "keluar": {
      const from = optDate(query.get("dari"));
      if (!from) throw new UserError("Tanggal awal (dari) wajib diisi.");
      return reports.movement(
        params.type === "masuk" ? "MASUK" : "KELUAR",
        from,
        to,
        categoryId,
      );
    }
  }
  throw new HttpError(404, "Jenis laporan tidak dikenal.");
});
