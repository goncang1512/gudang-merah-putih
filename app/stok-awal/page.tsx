import Layout from '../../components/Layout';
import {ActionForm, Submit} from '../../components/Form';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import type * as transactionService from '../../lib/services/transaction';

// KF-STK-05: stok awal disimpan sebagai transaksi STOK_AWAL (nomor SA-...)
export default async function Page() {
  await requireUser('ADMIN');
  const {items, initial} = await apiGet<Api<typeof transactionService.initialStatus>>('/api/stock/initial');
  const done = new Map(initial.map(d => [d.itemId, d]));
  const pending = items.filter(i => !done.has(i.id));

  return <Layout title="Stok Awal"><div className="content"><div className="page-head"><div><h1>Stok Awal</h1><p>Inisialisasi jumlah barang saat sistem mulai digunakan.</p></div></div>
    <div className="card"><div className="notice" style={{marginBottom: 16}}>Stok awal dicatat sebagai transaksi tersendiri agar tampil di kartu stok. Setelah tersimpan, perubahan dilakukan lewat pengajuan koreksi atau pembatalan.</div>
      <ActionForm action="POST /api/stock/initial"><div className="table-wrap"><table className="table"><thead><tr><th>Kode</th><th>Barang</th><th>Stok Saat Ini</th><th>Stok Awal</th><th>Satuan</th></tr></thead><tbody>
        {items.map(x => { const d = done.get(x.id); return <tr key={x.id}><td>{x.code}</td><td>{x.name}</td><td>{x.stock}</td>
          <td>{d ? <span>{d.qty} <small style={{color: 'var(--muted)'}}>({d.transaction.number})</small></span> : <><input type="hidden" name="itemId" value={x.id}/><input className="input" style={{width: 120}} name="qty" type="number" min={0} step={1} placeholder="0"/></>}</td><td>{x.unit}</td></tr>; })}
        {!items.length && <tr><td colSpan={5} className="empty">Belum ada barang aktif. Tambahkan barang terlebih dahulu.</td></tr>}
      </tbody></table></div>
      {pending.length > 0 && <div style={{textAlign: 'right'}}><Submit>Simpan Stok Awal</Submit></div>}</ActionForm></div></div></Layout>;
}
