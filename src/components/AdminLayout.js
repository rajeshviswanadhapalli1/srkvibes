import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import Icon from './Icons';
import { useStore } from '../context/StoreContext';
import { visibleMenus } from '../lib/adminAccess';

export default function AdminLayout({ title, children }) {
  const { admin, adminLogout, branches } = useStore();
  const branchName = (branches || []).find((item) => item.id === admin?.branch)?.name;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const roleLabel = admin?.role === 'superadmin' ? 'Super admin' : admin?.role === 'assistant' ? 'Assistant super admin' : (branchName || admin?.name || 'Admin');

  return (
    <div className="admin-shell flex h-dvh max-h-dvh overflow-hidden bg-rose-50 lg:grid lg:grid-cols-[220px_1fr]">
      {open && <button className="fixed inset-0 z-30 bg-ink/40 lg:hidden" type="button" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-56 min-h-0 flex-col overflow-hidden bg-gradient-to-b from-maroon to-maroon-deep p-3 text-white transition lg:static lg:h-full lg:w-auto ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="shrink-0">
          <Logo to="/" light compact />
        </div>
        <nav className="admin-scroll mt-4 flex flex-1 flex-col gap-0.5">
          {visibleMenus(admin).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/admin'} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] ${isActive ? 'bg-white/15 text-white' : 'text-rose-100 hover:bg-white/10'}`}>
              <Icon name={item.icon} size={15} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <button className="mt-2 flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-rose-100" type="button" onClick={() => { adminLogout(); navigate('/admin/login'); }}>
          <Icon name="logout" size={15} /> Logout
        </button>
      </aside>
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center gap-3 border-b border-rose-100 bg-white/90 px-4 py-2 backdrop-blur">
          <button className="icon-btn lg:hidden" type="button" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" /></button>
          <h1 className="text-base font-semibold">{title}</h1>
          <form className="ml-auto hidden max-w-xs flex-1 md:block" onSubmit={(event) => { event.preventDefault(); navigate(`/admin/products?q=${encodeURIComponent(query)}`); }}>
            <input className="input" placeholder="Search products" value={query} onChange={(event) => setQuery(event.target.value)} />
          </form>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-maroon text-xs font-bold text-white">A</span>
            <span className="hidden text-sm font-semibold sm:inline">{roleLabel}</span>
          </div>
        </header>
        <div className="admin-scroll flex-1 space-y-3 p-3">{children}</div>
      </div>
    </div>
  );
}
