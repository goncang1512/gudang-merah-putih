import Link from 'next/link';
import Layout from '../../components/Layout';
import Pager, {PAGE_SIZE, pageOf} from '../../components/Pager';
import {FormModal} from '../../components/Form';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import {rupiah} from '../../lib/utils';
import type * as itemService from '../../lib/services/item';
import type * as categoryService from '../../lib/services/category';
import type {Item} from '../../generated/prisma/client';

type Params = {q?: string; kategori?: string; page?: string};

function ItemFields({item, categories}: {item?: Item; categories: {id: number; name: string}[]}) {
  return <div className="form-grid">
    {item && <input type="hidden" name="id" value={item.id}/>}
    <div className="field"><label>Kode Barang</label><input className="input" name="code" defaultValue={item?.code} maxLength={20} placeholder="ATK-001" required/></div>
    <div className="field"><label>Nama Barang</label><input className="input" name="name" defaultValue={item?.name} maxLength={100} required/></div>
    <div className="field"><label>Kategori</label><select className="select" name="categoryId" defaultValue={item?.categoryId ?? ''} required><option value="" disabled>Pilih kategori</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
    <div className="field"><label>Satuan</label><input className="input" name="unit" defaultValue={item?.unit} maxLength={20} placeholder="pcs, dus, kg" required/></div>
    <div className="field"><label>Harga Beli (Rp)</label><input className="input" name="purchasePrice" type="number" min={0} step={1} defaultValue={item?.purchasePrice} required/></div>
    <div className="field"><label>Harga Jual (Rp)</label><input className="input" name="sellingPrice" type="number" min={0} step={1} defaultValue={item?.sellingPrice} required/></div>
    <div className="field"><label>Stok Minimum</label><input className="input" name="minStock" type="number" min={0} step={1} defaultValue={item?.minStock ?? 0} required/></div>
    <div className="field"><label>Status</label><select className="select" name="status" defaultValue={item?.status ?? 'AKTIF'}><option value="AKTIF">Aktif</option><option value="NONAKTIF">Nonaktif</option></select></div>
  </div>;
}

export default async function Page({searchParams}: {searchParams: Promise<Params>}) {
  const me = await requireUser();
  const params = await searchParams;
  const page = pageOf(params.page);
  const isAdmin = me.role === 'ADMIN';
  // Admin menerima purchasePrice; untuk Petugas field itu tidak dikirim API dan memang tidak ditampilkan.
  const [{rows: items, total}, categories] = await Promise.all([
    apiGet<Api<typeof itemService.list>>('/api/items', {q: params.q, kategori: params.kategori, page}),
    apiGet<Api<typeof categoryService.list>>('/api/categories'),
  ]);
  const title = isAdmin ? 'Barang & Harga' : 'Daftar Barang & Stok';

  return <Layout title={title}><div className="content"><div className="page-head"><div><h1>{title}</h1><p>{isAdmin ? 'Kelola master barang, harga, satuan, dan batas stok minimum.' : 'Lihat daftar barang dan sisa stok terbaru.'}</p></div>
    {isAdmin && <FormModal label="+ Tambah Barang" title="Tambah Barang" action="POST /api/items"><ItemFields categories={categories}/></FormModal>}</div>
    <div className="card table-card"><form className="search-row" style={{padding: '16px 16px 0'}}>
      <input className="input search" name="q" defaultValue={params.q} placeholder="Cari kode atau nama barang..."/>
      <select className="select" name="kategori" defaultValue={params.kategori ?? ''}><option value="">Semua Kategori</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <button className="btn btn-secondary">Cari</button>
    </form><div className="table-wrap"><table className="table"><thead><tr><th>Kode</th><th>Barang</th><th>Kategori</th>{isAdmin && <th>Harga Beli</th>}<th>Harga Jual</th><th>Stok</th><th>Min. Stok</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
      {items.map(x => {
        const s = x.stock, low = s <= x.minStock; // KF-STK-04
        return <tr key={x.id}><td>{x.code}</td><td><strong>{x.name}</strong><br/><small>{x.unit}</small></td><td>{x.category.name}</td>{isAdmin && <td>{rupiah(x.purchasePrice)}</td>}<td>{rupiah(x.sellingPrice)}</td><td>{s}</td><td>{x.minStock}</td>
          <td>{x.status === 'NONAKTIF' ? <span className="badge badge-gray">NONAKTIF</span> : <span className={`badge ${low ? 'badge-yellow' : 'badge-green'}`}>{low ? 'MENIPIS' : 'AMAN'}</span>}</td>
          <td style={{display: 'flex', gap: 6}}><Link className="btn btn-secondary" href={`/barang/${x.id}`}>Kartu Stok</Link>
            {isAdmin && <FormModal label="Edit" btnClass="btn btn-secondary" title={`Edit ${x.name}`} action={`PATCH /api/items/${x.id}`}><ItemFields item={x} categories={categories}/></FormModal>}
            {isAdmin && !x._count.details && <FormModal label="Hapus" btnClass="btn btn-danger" title="Hapus Barang" action={`DELETE /api/items/${x.id}`}submitLabel="Ya, Hapus" submitClass="btn btn-danger"><input type="hidden" name="id" value={x.id}/><p style={{margin: 0}}>Hapus <strong>{x.code} - {x.name}</strong>? Tindakan ini tidak bisa dikembalikan.</p></FormModal>}
          </td></tr>;
      })}
      {!items.length && <tr><td colSpan={9} className="empty">Tidak ada barang.</td></tr>}
    </tbody></table></div><Pager page={page} total={total} params={params}/></div></div></Layout>;
}
