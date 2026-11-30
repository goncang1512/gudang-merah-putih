import PasswordInput from '../../components/PasswordInput';
import {requireUser} from '../../lib/auth';
import {ActionForm, Submit} from '../../components/Form';

// KF-USR-05: halaman wajib setelah login dengan password sementara
export default async function Page() {
  const user = await requireUser(undefined, {allowPasswordChange: true});
  return <main className="login-box" style={{minHeight: '100vh'}}><div className="login-card"><div className="login-logo">GM</div><h2>Ganti password</h2>
    <p style={{color: 'var(--muted)', fontSize: 13}}>{user.mustChangePassword ? 'Anda login dengan password sementara. Buat password baru sebelum memakai sistem.' : 'Ganti password akun Anda.'}</p>
    <ActionForm action="PATCH /api/auth/password" className="login-form">
      <div className="field"><label htmlFor="old">Password saat ini</label><PasswordInput id="old" name="oldPassword" autoComplete="current-password" required/></div>
      <div className="field"><label htmlFor="new">Password baru</label><PasswordInput id="new" name="newPassword" minLength={8} autoComplete="new-password" required/><small style={{color: 'var(--muted)'}}>Minimal 8 karakter, berisi huruf dan angka.</small></div>
      <div className="field"><label htmlFor="confirm">Konfirmasi password baru</label><PasswordInput id="confirm" name="confirmPassword" autoComplete="new-password" required/></div>
      <Submit>Simpan Password</Submit>
    </ActionForm></div></main>;
}
