import Layout from '../../components/Layout';
import Pager, {pageOf} from '../../components/Pager';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import {roleLabel, waktu} from '../../lib/utils';
import type * as activityService from '../../lib/services/activityLog';

type Params = {user?: string; jenis?: string; tanggal?: string; page?: string};

// KF-LOG-01..03: hanya Admin, tanpa aksi ubah/hapus (dijaga juga oleh trigger database)
export default async function Page({searchParams}: {searchParams: Promise<Params>}) {
  await requireUser('ADMIN');
  const params = await searchParams;
  const page = pageOf(params.page);
  const {rows, total, users, types} = await apiGet<Api<typeof activityService.list>>('/api/activity-logs', {...params, page});
  return <Layout title="Riwayat Aktivitas"><div className="content"><div className="page-head"><div><h1>Riwayat Aktivitas</h1><p>Audit trail aktivitas penting pengguna.</p></div></div>
    <div className="card table-card"><form className="search-row" style={{padding: '16px 16px 0'}}>
      <select className="select" name="user" defaultValue={params.user ?? ''}><option value="">Semua Pengguna</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
      <select className="select" name="jenis" defaultValue={params.jenis ?? ''}><option value="">Semua Jenis Aktivitas</option>{types.map(t => <option key={t}>{t}</option>)}</select>
      <input className="input" type="date" name="tanggal" defaultValue={params.tanggal}/>
      <button className="btn btn-secondary">Saring</button>
    </form><div className="table-wrap"><table className="table"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Peran</th><th>Aktivitas</th><th>Keterangan</th><th>Nilai Lama</th><th>Nilai Baru</th></tr></thead><tbody>
      {rows.map(a => <tr key={a.id}><td>{waktu(a.createdAt)}</td><td>{a.user.name}</td><td><span className="badge badge-blue">{roleLabel[a.user.role]}</span></td><td>{a.type}</td><td style={{whiteSpace: 'normal'}}>{a.detail}</td><td style={{whiteSpace: 'normal'}}>{a.oldValue ?? '-'}</td><td style={{whiteSpace: 'normal'}}>{a.newValue ?? '-'}</td></tr>)}
      {!rows.length && <tr><td colSpan={7} className="empty">Tidak ada aktivitas.</td></tr>}
    </tbody></table></div><Pager page={page} total={total} params={params}/></div></div></Layout>;
}
