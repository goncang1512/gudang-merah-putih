import PasswordInput from '../../components/PasswordInput';
import Layout from '../../components/Layout';
import {ActionForm, Submit} from '../../components/Form';
import {requireUser} from '../../lib/auth';

export default async function Page() {
  const me = await requireUser();
  return <Layout title="Pengaturan"><div className="content"><div className="page-head"><div><h1>Pengaturan Akun</h1><p>Kelola informasi akun dan password.</p></div></div><div className="grid grid-2">
    <div className="card"><div className="section-title"><h3>Profil</h3></div><ActionForm action="PATCH /api/auth/me"><div className="form-grid"><div className="field"><label htmlFor="name">Nama</label><input id="name" className="input" name="name" defaultValue={me.name} maxLength={100} required/></div><div className="field"><label>Username</label><input className="input" defaultValue={me.username} disabled/></div></div><div><Submit>Simpan Profil</Submit></div></ActionForm></div>
    <div className="card"><div className="section-title"><h3>Ganti Password</h3></div><ActionForm action="PATCH /api/auth/password"><div className="form-grid"><div className="field full"><label htmlFor="old">Password Lama</label><PasswordInput id="old" name="oldPassword" required/></div><div className="field full"><label htmlFor="new">Password Baru</label><PasswordInput id="new" name="newPassword" minLength={8} required/><small style={{color: 'var(--muted)'}}>Minimal 8 karakter, berisi huruf dan angka.</small></div><div className="field full"><label htmlFor="confirm">Konfirmasi Password</label><PasswordInput id="confirm" name="confirmPassword" required/></div></div><div><Submit>Simpan Password</Submit></div></ActionForm></div>
  </div></div></Layout>;
}
