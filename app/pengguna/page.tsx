import PasswordInput from '../../components/PasswordInput';
import Layout from '../../components/Layout';
import {FormModal} from '../../components/Form';
import {requireUser} from '../../lib/auth';
import {apiGet, type Api} from '../../lib/http';
import type * as userService from '../../lib/services/user';
import {roleLabel, statusBadge, waktu} from '../../lib/utils';

const RoleSelect = ({value = 'PETUGAS_GUDANG'}: {value?: string}) => <div className="field"><label>Peran</label><select className="select" name="role" defaultValue={value}><option value="PETUGAS_GUDANG">Petugas Gudang</option><option value="ADMIN">Admin</option></select></div>;

// KF-USR-01..04
export default async function Page() {
  const me = await requireUser('ADMIN');
  const users = await apiGet<Api<typeof userService.list>>('/api/users');
  return <Layout title="Pengguna"><div className="content"><div className="page-head"><div><h1>Manajemen Pengguna</h1><p>Kelola akun dan peran pengguna sistem.</p></div>
    <FormModal label="+ Tambah Pengguna" title="Tambah Pengguna" action="POST /api/users"><div className="form-grid">
      <div className="field"><label>Nama</label><input className="input" name="name" maxLength={100} required/></div>
      <div className="field"><label>Username</label><input className="input" name="username" maxLength={50} pattern="[a-zA-Z0-9._]+" title="Huruf, angka, titik, garis bawah" required/></div>
      <RoleSelect/>
      <div className="field"><label>Password Awal</label><PasswordInput name="password" minLength={8} autoComplete="new-password" required/><small style={{color: 'var(--muted)'}}>Minimal 8 karakter, huruf dan angka.</small></div>
    </div></FormModal></div>
    <div className="card table-card"><div className="table-wrap"><table className="table"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Status</th><th>Login Terakhir</th><th>Aksi</th></tr></thead><tbody>
      {users.map(u => <tr key={u.id}><td>{u.name}{u.id === me.id && <small style={{color: 'var(--muted)'}}> (Anda)</small>}</td><td>{u.username}</td><td><span className="badge badge-blue">{roleLabel[u.role]}</span></td>
        <td><span className={`badge ${statusBadge(u.status)}`}>{u.status}</span>{u.lockedUntil && u.lockedUntil > new Date() && <span className="badge badge-red" style={{marginLeft: 4}}>TERKUNCI</span>}{u.mustChangePassword && <span className="badge badge-yellow" style={{marginLeft: 4}}>WAJIB GANTI PASSWORD</span>}</td>
        <td>{u.lastLogin ? waktu(u.lastLogin) : '-'}</td>
        <td style={{display: 'flex', gap: 6}}>
          <FormModal label="Edit" btnClass="btn btn-secondary" title={`Edit ${u.username}`} action={`PATCH /api/users/${u.id}`}><input type="hidden" name="id" value={u.id}/><div className="form-grid">
            <div className="field"><label>Nama</label><input className="input" name="name" defaultValue={u.name} maxLength={100} required/></div>
            <RoleSelect value={u.role}/>
            <div className="field"><label>Status</label><select className="select" name="status" defaultValue={u.status}><option value="AKTIF">Aktif</option><option value="NONAKTIF">Nonaktif (tidak bisa login)</option></select></div>
          </div></FormModal>
          {u.id !== me.id && <FormModal label="Reset Password" btnClass="btn btn-secondary" title="Reset Password" action={`POST /api/users/${u.id}/reset-password`} submitLabel="Ya, Reset">
            <input type="hidden" name="id" value={u.id}/><p style={{margin: 0}}>Buat password sementara untuk <strong>{u.username}</strong>? Password sementara akan ditampilkan setelah ini, dan pengguna wajib menggantinya saat login.</p>
          </FormModal>}
        </td></tr>)}
    </tbody></table></div></div></div></Layout>;
}
