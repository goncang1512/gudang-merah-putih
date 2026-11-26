import Layout from './Layout';
import Pager, {PAGE_SIZE, pageOf} from './Pager';
import TransactionForm from './TransactionForm';
import TransactionDetail from './TransactionDetail';
import {requireUser} from '../lib/auth';
import {apiGet, type Api} from '../lib/http';
import {statusBadge, tgl, ymd} from '../lib/utils';
import type * as transactionService from '../lib/services/transaction';
import type * as stockService from '../lib/services/stock';

export type Params = {dari?: string; sampai?: string; barang?: string; q?: string; status?: string; page?: string; baru?: string};
export type {TrxRow} from '../lib/repositories/transaction';

// KF-BM-07 / KF-BK-07: daftar transaksi dengan saring tanggal, barang, tujuan/pemasok, status
export default async function TransactionPage({type, searchParams}: {type: 'MASUK' | 'KELUAR'; searchParams: Promise<Params>}) {
  const me = await requireUser();
  const params = await searchParams;
  const page = pageOf(params.page);
  const label = type === 'MASUK' ? 'Barang Masuk' : 'Barang Keluar';
  const partyLabel = type === 'MASUK' ? 'Pemasok' : 'Tujuan / Penerima';

  const {baru: _ui, ...filter} = params;
  const [{rows, total}, items] = await Promise.all([
    apiGet<Api<typeof transactionService.list>>('/api/transactions', {...filter, type, page}),
    apiGet<Api<typeof stockService.current>>('/api/stock'),
  ]);
  const options = items;

  return <Layout title={label}><div className="content"><div className="page-head"><div><h1>{label}</h1><p>{type === 'MASUK' ? 'Catat penerimaan, restok, atau pembelian barang.' : 'Catat distribusi atau pengeluaran barang dari gudang.'}</p></div>
    <TransactionForm type={type} items={options} today={ymd(new Date())} defaultOpen={params.baru === '1'}/></div>
    <div className="card table-card"><form className="search-row" style={{padding: '16px 16px 0'}}>
      <input className="input search" name="q" defaultValue={params.q} placeholder={`Cari no. transaksi, ${partyLabel.toLowerCase()}, keterangan...`}/>
      <label style={{fontSize: 12}}>Dari <input className="input" type="date" name="dari" defaultValue={params.dari}/></label>
      <label style={{fontSize: 12}}>Sampai <input className="input" type="date" name="sampai" defaultValue={params.sampai}/></label>
      <select className="select" name="barang" defaultValue={params.barang ?? ''}><option value="">Semua Barang</option>{items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
      <select className="select" name="status" defaultValue={params.status ?? ''}><option value="">Semua Status</option><option value="AKTIF">Aktif</option><option value="DIBATALKAN">Dibatalkan</option></select>
      <button className="btn btn-secondary">Saring</button>
    </form><div className="table-wrap"><table className="table"><thead><tr><th>No. Transaksi</th><th>Tanggal</th><th>{partyLabel}</th><th>Dicatat Oleh</th><th>Item</th><th>Total Qty</th><th>Status</th><th>Pengajuan</th><th>Aksi</th></tr></thead><tbody>
      {rows.map(t => { const req = t.requests[0]; return <tr key={t.id}><td><strong>{t.number}</strong></td><td>{tgl(t.date)}</td><td>{t.party}</td><td>{t.createdBy.name}</td><td>{t.details.length}</td><td>{t.details.reduce((a, d) => a + d.qty, 0)}</td>
        <td><span className={`badge ${statusBadge(t.status)}`}>{t.status}</span></td>
        <td>{req ? <span className={`badge ${statusBadge(req.status)}`}>{req.status}</span> : '-'}</td>
        <td><TransactionDetail trx={t} me={{id: me.id, role: me.role}}/></td></tr>; })}
      {!rows.length && <tr><td colSpan={9} className="empty">Belum ada transaksi.</td></tr>}
    </tbody></table></div><Pager page={page} total={total} params={params}/></div></div></Layout>;
}
