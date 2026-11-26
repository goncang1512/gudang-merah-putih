// Data awal (SRS §2.5 asumsi 3). Jalankan: pnpm db:seed. Aman dijalankan ulang (skip jika sudah ada user).
import { db } from "../lib/db";
import { hashPassword } from "../lib/services/auth";
import { createTransaction } from "../lib/services/transaction";

async function main() {
  if (await db.user.count())
    return console.log("Database sudah berisi data, seed dilewati.");

  const users = [
    {
      name: "Andi Pratama",
      username: "admin",
      role: "ADMIN",
      password: "Admin12345",
    },
    {
      name: "Budi Santoso",
      username: "budi",
      role: "PETUGAS_GUDANG",
      password: "Petugas123",
    },
    {
      name: "Citra Lestari",
      username: "citra",
      role: "PETUGAS_GUDANG",
      password: "Petugas123",
    },
  ] as const;
  const ids: number[] = []; // berurutan agar admin = id 1
  for (const { password, ...u } of users)
    ids.push(
      (
        await db.user.create({
          data: { ...u, passwordHash: await hashPassword(password) },
        })
      ).id,
    );
  const admin = { id: ids[0] };

  const cat = Object.fromEntries(
    await Promise.all(
      ["Elektronik", "ATK", "Peralatan Gudang", "Kebersihan"].map(
        async (name) => [
          name,
          (await db.category.create({ data: { name } })).id,
        ],
      ),
    ),
  );
  const items = [
    [
      "ELK-001",
      "Laptop Lenovo",
      "Elektronik",
      "Unit",
      7800000,
      8500000,
      10,
      24,
    ],
    [
      "ELK-002",
      "Monitor 24 Inch",
      "Elektronik",
      "Unit",
      1850000,
      2100000,
      10,
      8,
    ],
    ["ATK-001", "Kertas A4 80gsm", "ATK", "Rim", 48000, 55000, 30, 75],
    ["ATK-002", "Pulpen Hitam", "ATK", "Pcs", 2500, 3500, 50, 120],
    [
      "PGD-001",
      "Hand Pallet",
      "Peralatan Gudang",
      "Unit",
      2900000,
      3250000,
      3,
      4,
    ],
    [
      "KBR-001",
      "Cairan Pembersih",
      "Kebersihan",
      "Botol",
      35000,
      42000,
      20,
      18,
    ],
  ] as const;
  const created = await Promise.all(
    items.map(([code, name, c, unit, purchasePrice, sellingPrice, minStock]) =>
      db.item.create({
        data: {
          code,
          name,
          categoryId: cat[c],
          unit,
          purchasePrice,
          sellingPrice,
          minStock,
        },
      }),
    ),
  );

  await db.$transaction((tx) =>
    createTransaction(tx, {
      type: "STOK_AWAL",
      date: new Date(
        new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }),
      ),
      note: "Inisialisasi stok awal (seed)",
      createdById: admin.id,
      lines: created.map((it, i) => ({ itemId: it.id, qty: items[i][7] })),
    }),
  );
  console.log("Seed selesai. Login: admin / Admin12345, budi / Petugas123");
}

main().finally(() => db.$disconnect());
