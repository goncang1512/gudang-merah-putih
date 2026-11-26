'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Dashboard, Box, ArrowDown, ArrowUp, Chart, Users, Settings, Logout, Clipboard} from './Icons';
import type {Role} from '../generated/prisma/browser';

const logout = async (e: React.FormEvent) => { // POST /api/auth/logout
  e.preventDefault();
  await fetch('/api/auth/logout', {method: 'POST'}).catch(() => null);
  window.location.href = '/login';
};

// Menu per peran hanya untuk UX (KF-AUT-02); otorisasi tetap di server (KNF-10).
const admin = [['/dashboard', 'Dashboard', Dashboard], ['/kategori', 'Kategori', Box], ['/barang', 'Barang & Harga', Box], ['/stok-awal', 'Stok Awal', Clipboard], ['/barang-masuk', 'Barang Masuk', ArrowDown], ['/barang-keluar', 'Barang Keluar', ArrowUp], ['/pengajuan', 'Pengajuan', Clipboard], ['/laporan', 'Laporan', Chart], ['/pengguna', 'Pengguna', Users], ['/aktivitas', 'Riwayat Aktivitas', Clipboard]] as const;
const petugas = [['/dashboard', 'Dashboard', Dashboard], ['/barang', 'Daftar Barang & Stok', Box], ['/barang-masuk', 'Barang Masuk', ArrowDown], ['/barang-keluar', 'Barang Keluar', ArrowUp], ['/pengajuan', 'Pengajuan Saya', Clipboard], ['/laporan', 'Laporan', Chart]] as const;

export default function Sidebar({role}: {role: Role}) {
  const path = usePathname();
  const links = role === 'ADMIN' ? admin : petugas;
  const active = (href: string) => path === href || path.startsWith(href + '/') ? 'active' : '';
  return <aside className="sidebar"><div className="brand"><h1>GUDANG MERAH PUTIH</h1><p>Warehouse Management System</p></div><nav className="nav"><div className="nav-label">Menu Utama</div>{links.map(([href, label, I]) => <Link className={active(href)} href={href} key={href}><I/>{label}</Link>)}<div className="nav-label">Akun</div><Link className={active('/pengaturan')} href="/pengaturan"><Settings/>Pengaturan</Link></nav><div className="sidebar-footer"><form onSubmit={logout}><button className="btn" style={{width: '100%', background: 'transparent', color: '#c8ced8', justifyContent: 'flex-start'}}><Logout/>Keluar</button></form></div></aside>;
}
