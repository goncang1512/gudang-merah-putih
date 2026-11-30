import Link from 'next/link';
import Layout from '../../components/Layout';
import PrintButton from '../../components/PrintButton';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import {rupiah, tgl, ymd} from '../../lib/utils';
import type * as reportService from '../../lib/services/report';
import type * as categoryService from '../../lib/services/category';

type Params = {jenis?: string; dari?: string; sampai?: string; kategori?: string; kondisi?: string};
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

// SRS §4.3: laporan stok, barang masuk, barang keluar, nilai persediaan (Admin); kartu stok ada di /barang/[id]
export default async function Page({searchParams}: {searchParams: Promise<Params>}) {
  const me = await requireUser();
  const p = await searchParams;
  const isAdmin = me.role === 'ADMIN';
  const reports = [['stok', 'Laporan Stok Barang'], ['masuk', 'Laporan Barang Masuk'], ['keluar', 'Laporan Barang Keluar'], ...(isAdmin ? [['nilai', 'Laporan Nilai Persediaan']] : [])];
  const jenis = reports.find(([k]) => k === p.jenis)?.[0] ?? 'stok';
  const today = ymd(new Date());
  const sampai = isDate(p.sampai) ? p.sampai! : today;
  const dari = isDate(p.dari) ? p.dari! : sampai.slice(0, 8) + '01';
  const categories = await apiGet<Api<typeof categoryService.list>>('/api/categories');

  let body;
  if (jenis === 'masuk' || jenis === 'keluar') {
    const {transactions: trx, totals} = await apiGet<Api<typeof reportService.movement>>(`/api/reports/${jenis}`, {dari, sampai, kategori: p.kategori});
    body = <>
      <div className="card table-card" style={{marginBottom: 16}}><div className="section-title" style={{padding: '18px 18px 0'}}><h3>Total per Barang</h3></div><div className="table-wrap"><table className="table"><thead><tr><th>Kode</th><th>Barang</th><th>Total Jumlah</th></tr></thead><tbody>
        {totals.map(r => <tr key={r.code}><td>{r.code}</td><td>{r.name}</td><td>{r.qty} {r.unit}</td></tr>)}
        {!totals.length &&<tr><td colSpan={3} className="empty">Tidak ada transaksi pada periode ini.</td></tr>}
      </tbody></table></div></div>
      <div className="card table-card"><div className="section-title" style={{padding: '18px 18px 0'}}><h3>Daftar Transaksi ({trx.length})</h3></div><div className="table-wrap"><table className="table"><thead><tr><th>Tanggal</th><th>No. Transaksi</th><th>{jenis === 'masuk' ? 'Pemasok' : 'Tujuan'}</th><th>Barang</th><th>Dicatat Oleh</th></tr></thead><tbody>
        {trx.map(t => <tr key={t.id}><td>{tgl(t.date)}</td><td>{t.number}</td><td>{t.party}</td><td style={{whiteSpace: 'normal'}}>{t.details.map(d => `${d.item.name} (${d.qty} ${d.item.unit})`).join(', ')}</td><td>{t.createdBy.name}</td></tr>)}
      </tbody></table></div></div></>;
  } else {
    const rows = await apiGet<Api<typeof reportService.stock>>(`/api/reports/${jenis}`, {sampai, kategori: p.kategori, kondisi: p.kondisi});
    const nilai = jenis === 'nilai';
    body = <div className="card table-card"><div className="table-wrap"><table className="table"><thead><tr><th>Kode</th><th>Barang</th><th>Kategori</th><th>Satuan</th><th>Sisa Stok</th>{nilai ? <><th>Harga Beli</th><th>Nilai</th></> : <><th>Min. Stok</th><th>Kondisi</th></>}</tr></thead><tbody>
      {rows.map(i => <tr key={i.id}><td>{i.code}</td><td><Link href={`/barang/${i.id}`} style={{color: 'inherit'}}>{i.name}</Link></td><td>{i.category.name}</td><td>{i.unit}</td><td>{i.stock}</td>
        {nilai ? <><td>{rupiah(i.purchasePrice)}</td><td>{rupiah(i.stock * i.purchasePrice)}</td></> : <><td>{i.minStock}</td><td><span className={`badge ${i.stock <= i.minStock ? 'badge-yellow' : 'badge-green'}`}>{i.stock <= i.minStock ? 'MENIPIS' : 'AMAN'}</span></td></>}</tr>)}
      {nilai && <tr><td colSpan={6}><strong>Total Nilai Persediaan</strong></td><td><strong>{rupiah(rows.reduce((a, i) => a + i.stock * i.purchasePrice, 0))}</strong></td></tr>}
      {!rows.length && <tr><td colSpan={7} className="empty">Tidak ada data.</td></tr>}
    </tbody></table></div></div>;
  }

  const title = reports.find(([k]) => k === jenis)![1];
  const range = jenis === 'masuk' || jenis === 'keluar';
  return <Layout title="Laporan"><div className="content"><div className="page-head"><div><h1>{title}</h1><p>{range ? `Periode ${tgl(new Date(dari))} s.d. ${tgl(new Date(sampai))}` : `Posisi stok per ${tgl(new Date(sampai))}`}</p></div><PrintButton/></div>
    <form className="search-row card no-print" style={{padding: 16}}>
      <select className="select" name="jenis" defaultValue={jenis}>{reports.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <label style={{fontSize: 12}}>Dari <input className="input" type="date" name="dari" defaultValue={dari}/></label>
      <label style={{fontSize: 12}}>Sampai <input className="input" type="date" name="sampai" defaultValue={sampai} max={today}/></label>
      <select className="select" name="kategori" defaultValue={p.kategori ?? ''}><option value="">Semua Kategori</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select className="select" name="kondisi" defaultValue={p.kondisi ?? ''}><option value="">Semua Kondisi</option><option value="menipis">Stok Menipis</option><option value="aman">Aman</option></select>
      <button className="btn btn-primary">Tampilkan</button>
    </form>{body}</div></Layout>;
}
