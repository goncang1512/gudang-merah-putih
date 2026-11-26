'use client';
import {useState} from 'react';
import {ActionForm, Modal, Submit, Toast} from './Form';
import {jenisLabel, pengajuanLabel, statusBadge, tgl, waktu} from '../lib/utils';
import type {Result} from '../lib/form';
import type {TrxRow} from './TransactionPage';

// Detail transaksi + Ajukan Koreksi/Pembatalan (KF-KOR-02) + Batalkan langsung oleh Admin (KF-KOR-04)
export default function TransactionDetail({trx, me}: {trx: TrxRow; me: {id: number; role: string}}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'view' | 'request' | 'cancel'>('view');
  const [reqType, setReqType] = useState<'KOREKSI_JUMLAH' | 'PEMBATALAN'>('KOREKSI_JUMLAH');
  const [done, setDone] = useState<Result>(null);
  const pending = trx.requests.some(r => r.status === 'MENUNGGU');
  const canRequest = trx.status === 'AKTIF' && trx.createdById === me.id && !pending;
  const canCancel = trx.status === 'AKTIF' && me.role === 'ADMIN';
  const itemName = (id: number) => trx.details.find(d => d.itemId === id)?.item.name;
  const close = () => { setOpen(false); setMode('view'); };
  const success = (r: Result) => { setDone(r); close(); };

  return <>
    <button className="btn btn-secondary" onClick={() => { setDone(null); setOpen(true); }}>Detail</button>
    {done && !open && <Toast state={done} onClose={() => setDone(null)}/>}
    {open && <Modal title={`${jenisLabel[trx.type]} ${trx.number}`} onClose={close}>
      <div className="modal-body" style={{display: 'grid', gap: 14, fontSize: 13}}>
        <div className="form-grid">
          <div><small>Tanggal</small><div><strong>{tgl(trx.date)}</strong></div></div>
          <div><small>{trx.type === 'MASUK' ? 'Pemasok' : 'Tujuan / Penerima'}</small><div><strong>{trx.party ?? '-'}</strong></div></div>
          <div><small>Dicatat oleh</small><div>{trx.createdBy.name}, {waktu(trx.createdAt)}</div></div>
          <div><small>Status</small><div><span className={`badge ${statusBadge(trx.status)}`}>{trx.status}</span></div></div>
          {trx.note && <div className="field full"><small>Keterangan</small><div>{trx.note}</div></div>}
        </div>
        {trx.replaces && <div className="notice">Transaksi pengganti hasil koreksi dari {trx.replaces.number}.</div>}
        {trx.status === 'DIBATALKAN' && <div className="notice error">Dibatalkan oleh {trx.cancelledBy?.name} pada {trx.cancelledAt && waktu(trx.cancelledAt)}. Alasan: {trx.cancelReason}{trx.replacedBy && `. Diganti ${trx.replacedBy.number}.`}</div>}
        <table className="table" style={{minWidth: 0}}><thead><tr><th>Kode</th><th>Barang</th><th>Jumlah</th></tr></thead><tbody>
          {trx.details.map(d => <tr key={d.id}><td>{d.item.code}</td><td>{d.item.name}</td><td>{d.qty} {d.item.unit}</td></tr>)}
        </tbody></table>
        {trx.requests.length > 0 && <div><strong>Riwayat Pengajuan</strong>{trx.requests.map(r => <div key={r.id} style={{borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 8}}>
          <span className="badge badge-blue">{pengajuanLabel[r.type]}</span> <span className={`badge ${statusBadge(r.status)}`}>{r.status}</span> oleh {r.requestedBy.name}, {waktu(r.requestedAt)}
          <div style={{color: 'var(--muted)'}}>Alasan: {r.reason}</div>
          {r.details.length > 0 && <div style={{color: 'var(--muted)'}}>Jumlah benar: {r.details.map(d => `${itemName(d.itemId)} = ${d.qty}`).join(', ')}</div>}
          {r.decidedBy && <div style={{color: 'var(--muted)'}}>Diputuskan {r.decidedBy.name}, {r.decidedAt && waktu(r.decidedAt)}</div>}
        </div>)}</div>}

        {mode === 'request' && <ActionForm action="POST /api/corrections" onSuccess={success}>
          <input type="hidden" name="transactionId" value={trx.id}/>
          <div className="field"><label>Jenis Pengajuan</label><select className="select" name="type" value={reqType} onChange={e => setReqType(e.target.value as typeof reqType)}><option value="KOREKSI_JUMLAH">Koreksi Jumlah</option><option value="PEMBATALAN">Pembatalan</option></select></div>
          {reqType === 'KOREKSI_JUMLAH' && trx.details.map(d => <div className="field" key={d.id}><label>Jumlah benar untuk {d.item.name} (tercatat {d.qty})</label><input type="hidden" name="itemId" value={d.itemId}/><input className="input" name="qty" type="number" min={1} step={1} defaultValue={d.qty} required/></div>)}
          <div className="field"><label>Alasan</label><textarea className="textarea" name="reason" rows={3} maxLength={500} required/></div>
          <div style={{display: 'flex', gap: 8, justifyContent: 'flex-end'}}><button type="button" className="btn btn-secondary" onClick={() => setMode('view')}>Batal</button><Submit>Kirim Pengajuan</Submit></div>
        </ActionForm>}

        {mode === 'cancel' && <ActionForm action={`PATCH /api/transactions/${trx.id}`} onSuccess={success}>
          <input type="hidden" name="transactionId" value={trx.id}/>
          <div className="notice error">Transaksi akan ditandai DIBATALKAN dan tidak dihitung lagi dalam stok. Tindakan ini tidak bisa dikembalikan.</div>
          <div className="field"><label>Alasan pembatalan</label><textarea className="textarea" name="reason" rows={3} maxLength={500} required/></div>
          <div style={{display: 'flex', gap: 8, justifyContent: 'flex-end'}}><button type="button" className="btn btn-secondary" onClick={() => setMode('view')}>Batal</button><Submit className="btn btn-danger">Ya, Batalkan Transaksi</Submit></div>
        </ActionForm>}
      </div>
      {mode === 'view' && <div className="modal-foot">
        {pending && <span style={{marginRight: 'auto', fontSize: 12, color: 'var(--muted)'}}>Ada pengajuan yang menunggu keputusan Admin.</span>}
        {canRequest && <button className="btn btn-secondary" onClick={() => setMode('request')}>Ajukan Koreksi / Pembatalan</button>}
        {canCancel && <button className="btn btn-danger" onClick={() => setMode('cancel')}>Batalkan Transaksi</button>}
        <button className="btn btn-secondary" onClick={close}>Tutup</button>
      </div>}
    </Modal>}
  </>;
}
