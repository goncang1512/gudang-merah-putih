'use client';
import {Menu} from './Icons';
import {useState} from 'react';
import Sidebar from './Sidebar';
import {initials, roleLabel} from '../lib/utils';
import type {Role} from '../generated/prisma/browser';

export default function Topbar({title, user}: {title: string; user: {name: string; role: Role}}) {
  const [open, setOpen] = useState(false);
  return <><header className="topbar"><div style={{display: 'flex', alignItems: 'center', gap: 12}}><button className="icon-btn mobile-menu" aria-label="Menu" onClick={() => setOpen(!open)}><Menu/></button><h2>{title}</h2></div><div className="top-actions"><div className="user-mini"><div className="avatar">{initials(user.name)}</div><div><strong>{user.name}</strong><span>{roleLabel[user.role]}</span></div></div></div></header>{open && <div className="mobile-overlay" style={{position: 'fixed', inset: 0, zIndex: 30}} onClick={() => setOpen(false)}><div onClick={e => e.stopPropagation()}><Sidebar role={user.role}/></div></div>}</>;
}
