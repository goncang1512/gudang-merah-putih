import Layout from '../../components/Layout';
import Pager, {pageOf} from '../../components/Pager';
import {FormModal} from '../../components/Form';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import {pengajuanLabel, reqCode, statusBadge, waktu} from '../../lib/utils';
import type * as correctionService from '../../lib/services/correction';

type Params = {status?: string; page?: string};
const STATUSES = ['MENUNGGU', 'DISETUJUI', 'DITOLAK'] as const;

// KF-KOR-03: Admin melihat & memutuskan semua pengajuan; Petugas melihat pengajuannya sendiri.
export default async function Page({searchParams}: {searchParams: Promise<Params>}) {
  const me = await requireUser();
  const params = await searchParams;
  const page = pageOf(params.page);
  const isAdmin = me.role === 'ADMIN';
  const status = STATUSES.find(s => s === params.status);
  const {rows, total} = await apiGet<Api<typeof correctionService.list>>('/api/corrections', {status, page});

  return <Layout title="Pengajuan"><div className="content"><div className="page-head"><div><h1>{isAdmin ? 'Pengajuan Koreksi & Pembatalan' : 'Pengajuan Saya'}</h1><p>{isAdmin ? 'Periksa dan putuskan pengajuan perubahan transaksi.' : 'Status pengajuan koreksi dan pembatalan yang Anda kirim. Ajukan dari tombol Detail di halaman transaksi.'}</p></div></div>
    <div className="card table-card"><form className="search-row" style={{padding: '16px 16px 0'}}><select className="select" name="status" defaultValue={status ?? ''}><option value="">Semua Status</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select><button className="btn btn-secondary">Saring</button></form>
      <div className="table-wrap"><table className="table"><thead><tr><th>ID</th><th>Jenis</th><th>Transaksi</th><th>Pengaju</th><th>Waktu</th><th>Alasan</th><th>Perubahan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
        {rows.map(x => {
          const changes = x.details.map(d => `${d.item.name}: ${x.transaction.details.find(o => o.itemId === d.itemId)?.qty ?? '?'} → ${d.qty}`).join(', ');
          return <tr key={x.id}><td>{reqCode(x.id)}</td><td><span className="badge badge-blue">{pengajuanLabel[x.type]}</span></td><td>{x.transaction.number}</td><td>{x.requestedBy.name}</td><td>{waktu(x.requestedAt)}</td>
            <td style={{whiteSpace: 'normal', minWidth: 180}}>{x.reason}</td><td style={{whiteSpace: 'normal'}}>{changes || (x.type === 'PEMBATALAN' ? 'Batalkan transaksi' : '-')}</td>
            <td><span className={`badge ${statusBadge(x.status)}`}>{x.status}</span>{x.decidedBy && <small style={{display: 'block', color: 'var(--muted)', marginTop: 4}}>{x.decidedBy.name}, {x.decidedAt && waktu(x.decidedAt)}</small>}</td>
            <td>{isAdmin && x.status === 'MENUNGGU' && <div style={{display: 'flex', gap: 5}}>
              <FormModal label="Setujui" btnClass="btn btn-success" title={`Setujui ${reqCode(x.id)}`} action={`PATCH /api/corrections/${x.id}`} submitLabel="Ya, Setujui" submitClass="btn btn-success">
                <input type="hidden" name="id" value={x.id}/><input type="hidden" name="decision" value="DISETUJUI"/>
                <p style={{margin: 0}}>{x.type === 'PEMBATALAN' ? <>Transaksi <strong>{x.transaction.number}</strong> akan dibatalkan dan tidak dihitung lagi dalam stok.</> : <>Transaksi <strong>{x.transaction.number}</strong> akan dibatalkan dan diganti transaksi baru dengan jumlah: {changes}.</>}</p>
                <div className="notice">Alasan pengaju: {x.reason}</div>
              </FormModal>
              <FormModal label="Tolak" btnClass="btn btn-danger" title={`Tolak ${reqCode(x.id)}`} action={`PATCH /api/corrections/${x.id}`} submitLabel="Ya, Tolak" submitClass="btn btn-danger">
                <input type="hidden" name="id" value={x.id}/><input type="hidden" name="decision" value="DITOLAK"/><p style={{margin: 0}}>Tolak pengajuan untuk transaksi <strong>{x.transaction.number}</strong>? Transaksi tidak berubah.</p>
              </FormModal></div>}</td></tr>;
        })}
        {!rows.length && <tr><td colSpan={9} className="empty">Tidak ada pengajuan.</td></tr>}
      </tbody></table></div><Pager page={page} total={total} params={params}/></div></div></Layout>;
}
