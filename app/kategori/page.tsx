import Layout from '../../components/Layout';
import {FormModal} from '../../components/Form';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import type * as categoryService from '../../lib/services/category';

const Fields = ({id, name = ''}: {id?: number; name?: string}) => <>{id && <input type="hidden" name="id" value={id}/>}<div className="field"><label>Nama Kategori</label><input className="input" name="name" defaultValue={name} maxLength={50} placeholder="Contoh: Sembako" required/></div></>;

export default async function Page() {
  await requireUser('ADMIN');
  const categories = await apiGet<Api<typeof categoryService.list>>('/api/categories');
  return <Layout title="Kategori"><div className="content"><div className="page-head"><div><h1>Kategori</h1><p>Kelola kategori master barang.</p></div><FormModal label="+ Tambah Kategori" title="Tambah Kategori" action="POST /api/categories"><Fields/></FormModal></div>
    <div className="card table-card"><table className="table"><thead><tr><th>#</th><th>Nama Kategori</th><th>Jumlah Barang</th><th>Aksi</th></tr></thead><tbody>
      {categories.map((c, i) => <tr key={c.id}><td>{i + 1}</td><td><strong>{c.name}</strong></td><td>{c._count.items}</td><td style={{display: 'flex', gap: 6}}>
        <FormModal label="Edit" btnClass="btn btn-secondary" title="Edit Kategori" action={`PATCH /api/categories/${c.id}`}><Fields id={c.id} name={c.name}/></FormModal>
        <FormModal label="Hapus" btnClass="btn btn-danger" title="Hapus Kategori" action={`DELETE /api/categories/${c.id}`}submitLabel="Ya, Hapus" submitClass="btn btn-danger"><input type="hidden" name="id" value={c.id}/><p style={{margin: 0}}>Hapus kategori <strong>{c.name}</strong>? Kategori yang masih dipakai barang tidak bisa dihapus.</p></FormModal>
      </td></tr>)}
      {!categories.length && <tr><td colSpan={4} className="empty">Belum ada kategori.</td></tr>}
    </tbody></table></div></div></Layout>;
}
