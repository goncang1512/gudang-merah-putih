import Link from 'next/link';
import Layout from '../../components/Layout';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import {jenisLabel, statusBadge, tgl, waktu} from '../../lib/utils';
import type * as reportService from '../../lib/services/report';

// KF-STK-06: jumlah jenis barang, transaksi masuk & keluar hari ini, barang stok menipis
export default async function Dashboard({searchParams}: {searchParams: Promise<{akses?: string}>}) {
  const me = await requireUser();
  const {akses} = await searchParams;
  const isAdmin = me.role === 'ADMIN';
  const {today, activeItems, todayIn, todayOut, week, recent, activities, pending, low} = await apiGet<Api<typeof reportService.dashboard>>('/api/reports/dashboard');
  const max = Math.max(1, ...week.map(w => w.count));

  return <Layout title="Dashboard"><div className="content">
    {akses === 'ditolak' && <div className="notice error" style={{marginBottom: 16}}>Akses ditolak: halaman tersebut khusus Admin.</div>}
    <div className="page-head"><div><h1>Dashboard</h1><p>Ringkasan kondisi gudang per {tgl(today)}.</p></div></div>
    {/* SRS §5.1.3: tombol aksi yang sering dipakai dibuat besar di dasbor */}
    <div style={{display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap'}}><Link className="btn btn-primary btn-lg" href="/barang-masuk?baru=1">↓ Catat Barang Masuk</Link><Link className="btn btn-primary btn-lg" href="/barang-keluar?baru=1">↑ Catat Barang Keluar</Link></div>
    <div className="grid grid-4">{([['Jenis Barang Aktif', activeItems, '▦'], ['Barang Masuk Hari Ini', todayIn, '↓'], ['Barang Keluar Hari Ini', todayOut, '↑'], ['Stok Menipis', low.length, '!']] as const).map(([label, value, icon]) =>
      <div className="card stat" key={label}><div><div className="label">{label}</div><div className="value">{value}</div></div><div className="stat-icon">{icon}</div></div>)}</div>
    <div className="grid grid-2" style={{marginTop: 16}}>
      <div className="card"><div className="section-title"><h3>Transaksi 7 Hari Terakhir</h3><Link href="/laporan?jenis=masuk">Lihat laporan →</Link></div><div className="chart">{week.map(({date: d, count: n}) => { return <div className="bar" style={{height: `${(n / max) * 100}%`}} key={+d} title={`${tgl(d)}: ${n} transaksi`}><span>{tgl(d).slice(0, 2)}</span></div>; })}</div></div>
      <div className="card"><div className="section-title"><h3>Stok Menipis</h3><Link href="/laporan?jenis=stok&kondisi=menipis">Lihat semua →</Link></div><div className="stock-list">
        {low.slice(0, 6).map(x => <div className="stock-item" key={x.id}><div><strong>{x.name}</strong><small>{x.code} · {x.stock} {x.unit} tersisa (min. {x.minStock})</small><div className="progress"><i style={{width: `${x.minStock ? Math.min(Math.max(x.stock, 0) / x.minStock * 100, 100) : 0}%`}}/></div></div><span className="badge badge-yellow">Menipis</span></div>)}
        {!low.length && <div className="empty">Semua stok aman.</div>}</div></div>
    </div>
    <div className="grid grid-2" style={{marginTop: 16}}>
      <div className="card table-card"><div className="section-title" style={{padding: '18px 18px 0'}}><h3>{isAdmin ? 'Transaksi Terbaru' : 'Transaksi Saya Terbaru'}</h3></div><div className="table-wrap"><table className="table"><thead><tr><th>No.</th><th>Jenis</th><th>Tanggal</th><th>Status</th></tr></thead><tbody>
        {recent.map(t => <tr key={t.id}><td><strong>{t.number}</strong></td><td>{jenisLabel[t.type]}</td><td>{tgl(t.date)}</td><td><span className={`badge ${statusBadge(t.status)}`}>{t.status}</span></td></tr>)}
        {!recent.length && <tr><td colSpan={4} className="empty">Belum ada transaksi.</td></tr>}</tbody></table></div></div>
      {isAdmin ? <div className="card table-card"><div className="section-title" style={{padding: '18px 18px 0'}}><h3>Aktivitas Terbaru</h3><Link href="/aktivitas">Lihat semua →</Link></div><div className="table-wrap"><table className="table"><thead><tr><th>Pengguna</th><th>Aktivitas</th><th>Waktu</th></tr></thead><tbody>
        {activities.map(a => <tr key={a.id}><td>{a.user.name}</td><td>{a.type}<br/><small style={{color: '#98a2b3'}}>{a.detail}</small></td><td>{waktu(a.createdAt)}</td></tr>)}</tbody></table></div></div>
        : <div className="card"><div className="section-title"><h3>Pengajuan Saya</h3><Link href="/pengajuan">Buka →</Link></div><div className="notice">{pending} pengajuan masih menunggu keputusan Admin.</div></div>}
    </div>
    {isAdmin && <div className="card" style={{marginTop: 16}}><div className="section-title"><h3>Pengajuan Menunggu Approval</h3><Link href="/pengajuan?status=MENUNGGU">Buka pengajuan →</Link></div><div className="notice">{pending} pengajuan membutuhkan pemeriksaan Admin.</div></div>}
  </div></Layout>;
}
