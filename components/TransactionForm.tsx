'use client';
import {useState} from 'react';
import {ActionForm, Modal, Submit, Toast} from './Form';
import type {Result} from '../lib/form';

type Option = {id: number; code: string; name: string; unit: string; stock: number};
type Row = {key: number; itemId: string; qty: string};

// KF-BM-02/06, KF-BK-02/03: banyak barang per transaksi, ringkasan + konfirmasi sebelum disimpan.
export default function TransactionForm({type, items, today, defaultOpen}: {type: 'MASUK' | 'KELUAR'; items: Option[]; today: string; defaultOpen: boolean}) {
  const label = type === 'MASUK' ? 'Barang Masuk' : 'Barang Keluar';
  const partyLabel = type === 'MASUK' ? 'Nama Pemasok' : 'Tujuan / Nama Penerima';
  const [open, setOpen] = useState(defaultOpen);
  const [done, setDone] = useState<Result>(null);
  const [confirm, setConfirm] = useState(false);
  const [head, setHead] = useState({date: today, party: '', note: ''});
  const [rows, setRows] = useState<Row[]>([{key: 0, itemId: '', qty: ''}]);

  const byId = new Map(items.map(i => [String(i.id), i]));
  const need = new Map<string, number>(); // total per barang (baris ganda dijumlahkan)
  rows.forEach(r => r.itemId && need.set(r.itemId, (need.get(r.itemId) ?? 0) + (Number(r.qty) || 0)));
  const rowError = (r: Row) => {
    if (!r.itemId) return 'Pilih barang';
    if (!/^\d+$/.test(r.qty) || Number(r.qty) <= 0) return 'Jumlah harus lebih dari 0';
    if (type === 'KELUAR' && need.get(r.itemId)! > byId.get(r.itemId)!.stock) return `Melebihi sisa stok (${byId.get(r.itemId)!.stock})`;
    return null;
  };
  const valid = head.date && head.party.trim() && rows.every(r => !rowError(r));
  const set = (key: number, patch: Partial<Row>) => setRows(rs => rs.map(r => r.key === key ? {...r, ...patch} : r));
  const reset = () => { setHead({date: today, party: '', note: ''}); setRows([{key: Date.now(), itemId: '', qty: ''}]); setConfirm(false); };

  return <>
    <button className="btn btn-primary" onClick={() => { setDone(null); setOpen(true); }}>+ Catat {label}</button>
    {done && !open && <Toast state={done} onClose={() => setDone(null)}/>}
    {open && <Modal title={confirm ? `Konfirmasi ${label}` : `Catat ${label}`} onClose={() => setOpen(false)}>
      <ActionForm action={type === 'MASUK' ? 'POST /api/transactions/inbound' : 'POST /api/transactions/outbound'} onSuccess={r => { setDone(r); setOpen(false); reset(); }}>
        <input type="hidden" name="type" value={type}/>
        <div className="modal-body" style={{display: confirm ? 'none' : 'grid', gap: 15}}>
          <div className="form-grid">
            <div className="field"><label>Tanggal</label><input className="input" type="date" name="date" value={head.date} max={today} onChange={e => setHead({...head, date: e.target.value})} required/></div>
            <div className="field"><label>{partyLabel}</label><input className="input" name="party" value={head.party} maxLength={100} onChange={e => setHead({...head, party: e.target.value})} required/></div>
            <div className="field full"><label>Keterangan (no. nota / surat jalan, opsional)</label><input className="input" name="note" value={head.note} maxLength={500} onChange={e => setHead({...head, note: e.target.value})}/></div>
          </div>
          <table className="table" style={{minWidth: 0}}><thead><tr><th>Barang</th><th style={{width: 160}}>Jumlah / Satuan</th>{type === 'KELUAR' && <th>Sisa Stok</th>}<th/></tr></thead><tbody>
            {rows.map(r => { const err = (r.itemId || r.qty) && rowError(r); const it = byId.get(r.itemId); return <tr key={r.key}>
              <td style={{whiteSpace: 'normal'}}><select className="select" style={{width: '100%'}} name="itemId" value={r.itemId} onChange={e => set(r.key, {itemId: e.target.value})} required><option value="">Pilih barang</option>{items.map(i => <option key={i.id} value={i.id}>{i.code} - {i.name}</option>)}</select>
                {err && <small style={{color: 'var(--red)', display: 'block', marginTop: 4}}>{err}</small>}</td>
              <td><div style={{display: 'flex', alignItems: 'center', gap: 6}}><input className="input" style={{width: 100}} type="number" name="qty" min={1} step={1} value={r.qty} onChange={e => set(r.key, {qty: e.target.value})} aria-label={`Jumlah${it ? ` (${it.unit})` : ''}`} required/><span style={{fontSize: 12, color: 'var(--muted)', minWidth: 40}}>{it?.unit ?? ''}</span></div></td>
              {type === 'KELUAR' && <td>{it ? `${it.stock} ${it.unit}` : '-'}</td>}
              <td>{rows.length > 1 && <button type="button" className="btn btn-danger" aria-label="Hapus baris" onClick={() => setRows(rs => rs.filter(x => x.key !== r.key))}>×</button>}</td></tr>; })}
          </tbody></table>
          <div><button type="button" className="btn btn-secondary" onClick={() => setRows(rs => [...rs, {key: Date.now(), itemId: '', qty: ''}])}>+ Tambah Barang</button></div>
          {type === 'KELUAR' && <div className="notice">Jumlah barang keluar tidak boleh melebihi sisa stok. Stok diperiksa ulang oleh server saat disimpan.</div>}
        </div>
        {confirm && <div className="modal-body" style={{display: 'grid', gap: 10}}>
          <div><strong>Tanggal:</strong> {head.date.split('-').reverse().join('-')} · <strong>{partyLabel}:</strong> {head.party}{head.note && <> · <strong>Keterangan:</strong> {head.note}</>}</div>
          <table className="table" style={{minWidth: 0}}><thead><tr><th>Barang</th><th>Jumlah</th></tr></thead><tbody>
            {[...need].map(([id, qty]) => <tr key={id}><td>{byId.get(id)?.name}</td><td>{qty} {byId.get(id)?.unit}</td></tr>)}
          </tbody></table>
          <div className="notice">Pastikan data sudah benar. Transaksi yang tersimpan hanya bisa diubah lewat pengajuan koreksi.</div>
        </div>}
        <div className="modal-foot">
          {confirm ? <><button type="button" className="btn btn-secondary" onClick={() => setConfirm(false)}>Kembali</button><Submit>Konfirmasi & Simpan</Submit></>
            : <><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Batal</button><button type="button" className="btn btn-primary" disabled={!valid} onClick={() => setConfirm(true)}>Simpan</button></>}
        </div>
      </ActionForm>
    </Modal>}
  </>;
}
