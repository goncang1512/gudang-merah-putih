import Link from 'next/link';
import {notFound} from 'next/navigation';
import Layout from '../../../components/Layout';
import PrintButton from '../../../components/PrintButton';
import {requireUser} from '../../../lib/auth';
import {apiGet, type Api} from '../../../lib/http';
import {jenisLabel, tgl, waktu} from '../../../lib/utils';
import type * as stockService from '../../../lib/services/stock';

// KF-STK-03: kartu stok per barang dengan sisa stok setelah tiap transaksi (GET /api/stock/:id, 404 -> notFound)
export default async function Page({params}: {params: Promise<{id: string}>}) {
  await requireUser();
  const {item, rows: card, balance} = await apiGet<Api<typeof stockService.card>>(`/api/stock/${encodeURIComponent((await params).id)}`);
  const rows = card;
  return <Layout title="Kartu Stok"><div className="content"><div className="page-head"><div><h1>Kartu Stok: {item.name}</h1><p>{item.code} · {item.category.name} · Satuan {item.unit} · Stok minimum {item.minStock}</p></div><div className="no-print" style={{display: 'flex', gap: 8}}><Link className="btn btn-secondary" href="/barang">← Kembali</Link><PrintButton/></div></div>
    <div className="grid grid-3" style={{marginBottom: 16}}><div className="card stat"><div><div className="label">Sisa Stok</div><div className="value">{balance} {item.unit}</div></div></div><div className="card stat"><div><div className="label">Total Transaksi</div><div className="value">{rows.length}</div></div></div><div className="card stat"><div><div className="label">Status</div><div className="value" style={{fontSize: 18}}>{balance <= item.minStock ? 'Stok menipis' : 'Aman'}</div></div></div></div>
    <div className="card table-card"><div className="table-wrap"><table className="table"><thead><tr><th>Tanggal</th><th>No. Transaksi</th><th>Jenis</th><th>Pihak Terkait</th><th>Masuk</th><th>Keluar</th><th>Sisa Stok</th><th>Dicatat</th></tr></thead><tbody>
      {card.map(({r, t, active, out, balance}) => <tr key={r.id} className={active ? '' : 'row-cancelled'} title={active ? '' : `Dibatalkan: ${t.cancelReason ?? ''}`}>
        <td>{tgl(t.date)}</td><td>{t.number}</td><td>{jenisLabel[t.type]}{!active && ' (dibatalkan)'}</td><td>{t.party ?? '-'}</td><td>{out ? '' : r.qty}</td><td>{out ? r.qty : ''}</td><td><strong>{active ? balance : '-'}</strong></td><td>{t.createdBy.name}, {waktu(t.createdAt)}</td></tr>)}
      {!rows.length && <tr><td colSpan={8} className="empty">Belum ada transaksi untuk barang ini.</td></tr>}
    </tbody></table></div></div></div></Layout>;
}
