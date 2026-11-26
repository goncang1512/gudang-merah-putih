// Self-check aturan stok terhadap database sungguhan. Semua perubahan di-rollback.
// Jalankan setelah migrate + seed: pnpm db:check
import assert from 'node:assert/strict';
import {db, type Tx} from '../lib/db';
import {stockOf} from '../lib/services/stock';
import {cancelTransaction, createTransaction} from '../lib/services/transaction';
import {applyCorrection} from '../lib/services/correction';

const ROLLBACK = new Error('rollback');
async function scenario(tx: Tx) {
  // Di aplikasi tiap aksi punya $transaction sendiri; di sini kasus gagal diisolasi dengan savepoint.
  const rejects = async (fn: () => Promise<unknown>, re: RegExp) => {
    await tx.$executeRaw`SAVEPOINT s`;
    await assert.rejects(fn(), e => re.test((e as Error).message));
    await tx.$executeRaw`ROLLBACK TO SAVEPOINT s`;
  };
  const admin = await tx.user.findFirstOrThrow({where: {role: 'ADMIN'}});
  const item = await tx.item.create({data: {code: 'CHK-001', name: 'Barang Uji', categoryId: (await tx.category.findFirstOrThrow()).id, unit: 'pcs', purchasePrice: 1000, sellingPrice: 1500}});
  const s = async () => (await stockOf(tx, [item.id])).get(item.id) ?? 0;
  const base = {date: new Date('2026-09-26'), createdById: admin.id};

  await createTransaction(tx, {...base, type: 'STOK_AWAL', lines: [{itemId: item.id, qty: 100}]});
  const bm = await createTransaction(tx, {...base, type: 'MASUK', party: 'Pemasok', lines: [{itemId: item.id, qty: 50}]});
  const bk = await createTransaction(tx, {...base, type: 'KELUAR', party: 'Cabang', lines: [{itemId: item.id, qty: 30}]});
  assert.equal(await s(), 120, 'SAD §8.4: 100 + 50 - 30 = 120');
  assert.match(bm.number, /^BM-20260926-\d{3}$/, 'KF-BM-04 format nomor');

  await rejects(() => createTransaction(tx, {...base, type: 'KELUAR', party: 'X', lines: [{itemId: item.id, qty: 121}]}), /Stok tidak cukup/); // KF-BK-03
  await rejects(() => createTransaction(tx, {...base, type: 'MASUK', party: 'X', lines: [{itemId: item.id, qty: 0}]}), /lebih dari 0/); // KF-BM-03

  await createTransaction(tx, {...base, type: 'KELUAR', party: 'Y', lines: [{itemId: item.id, qty: 100}]}); // sisa 20
  await rejects(() => cancelTransaction(tx, bm.id, 'uji', admin.id), /Stok tidak cukup/); // KF-KOR-06: 20 - 50 < 0

  const req = await tx.correctionRequest.create({data: {transactionId: bk.id, type: 'KOREKSI_JUMLAH', reason: 'uji', requestedById: admin.id, details: {create: [{itemId: item.id, qty: 10}]}}});
  const {old, replacement} = await applyCorrection(tx, req.id, admin.id);
  assert.equal((await tx.transaction.findUniqueOrThrow({where: {id: old.id}})).status, 'DIBATALKAN', 'SAD §9.6: transaksi lama dibatalkan');
  assert.equal(replacement?.replacesId, bk.id, 'transaksi pengganti menunjuk transaksi lama');
  assert.equal(await s(), 40, 'koreksi keluar 30 -> 10 menambah stok 20');

  await rejects(() => tx.transaction.delete({where: {id: bm.id}}), /tidak diizinkan/); // KF-KOR-01: trigger menolak hard delete
}

db.$transaction(async tx => { await scenario(tx); throw ROLLBACK; }, {timeout: 30_000})
  .catch(e => { if (e !== ROLLBACK) throw e; console.log('OK: semua aturan stok lolos (perubahan di-rollback).'); })
  .finally(() => db.$disconnect());
