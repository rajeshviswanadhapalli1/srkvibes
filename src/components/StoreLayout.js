import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import Icon from './Icons';
import { useStore } from '../context/StoreContext';
import { loginPath } from '../lib/paths';
import {
  branchScopedPath,
  findBranch,
  rememberBranch,
  rememberedBranch,
  shopHome,
  shopPath,
  shopPortfolio,
  shopProducts,
  slugFromPath,
} from '../lib/branch';

export default function StoreLayout({ children }) {
  const { cart, user, settings, branches, products } = useStore();
  const location = useLocation();
  const pathSlug = slugFromPath(location.pathname);
  const remembered = rememberedBranch();
  const activeSlug = pathSlug || (location.pathname === '/' ? '' : remembered);
  const branch = findBranch(branches, activeSlug);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const visibleCart = branch ? cart.filter((line) => products.find((item) => item.id === line.productId)?.branch === branch.id) : cart;
  const count = visibleCart.reduce((sum, line) => sum + line.qty, 0);
  const links = [
    [shopHome(branch), 'Home'],
    [shopProducts(branch), 'Products'],
    [shopPortfolio(branch), 'Portfolio'],
    [shopPath(branch, '/about'), 'About'],
    [shopPath(branch, '/contact'), 'Contact'],
    [shopPath(branch, '/faq'), 'FAQ'],
  ];

  useEffect(() => {
    if (location.pathname === '/') {
      rememberBranch('');
      return;
    }
    if (pathSlug && findBranch(branches, pathSlug)) {
      rememberBranch(pathSlug);
      return;
    }
    const next = branchScopedPath(rememberedBranch(), location.pathname, location.search);
    if (next) navigate(next, { replace: true });
  }, [location.pathname, location.search, pathSlug, branches, navigate]);

  function submitSearch(event) {
    event.preventDefault();
    setSearchOpen(false);
    setOpen(false);
    navigate(`${shopProducts(branch)}?q=${encodeURIComponent(query.trim())}`);
  }

  function openCart() {
    if (!user) {
      navigate(loginPath({ next: shopPath(branch, '/cart') }));
      return;
    }
    navigate(shopPath(branch, '/cart'));
  }

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <div className="page-wrap flex items-center gap-3 rounded-2xl bg-white/90 px-3 py-2 shadow-card backdrop-blur sm:px-4">
          <Logo to={shopHome(branch)} name={branch?.name || settings.logoName || 'SRK Vibes'} image={branch?.logo || ''} />
          <button className="icon-btn ml-auto !h-9 !w-9 lg:hidden sm:!h-10 sm:!w-10" type="button" aria-label="Menu" onClick={() => setOpen((value) => !value)}>
            <Icon name={open ? 'close' : 'menu'} />
          </button>
          <nav className={`${open ? 'flex' : 'hidden'} absolute left-4 right-4 top-[4.5rem] z-40 flex-col rounded-2xl bg-white p-3 shadow-card lg:static lg:ml-auto lg:flex lg:flex-row lg:items-center lg:bg-transparent lg:p-0 lg:shadow-none`}>
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/' || to === shopHome(branch)}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `rounded-xl px-3 py-2 text-sm font-medium ${isActive ? 'bg-rose-50 text-maroon' : 'text-rose-900/70 hover:bg-rose-50 hover:text-maroon'}`}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button className="icon-btn !h-9 !w-9 sm:!h-10 sm:!w-10" type="button" aria-label="Search" onClick={() => setSearchOpen((value) => !value)}>
              <Icon name="search" />
            </button>
            <Link className="icon-btn !h-9 !w-9 sm:!h-10 sm:!w-10" to={user ? shopPath(branch, '/wishlist') : loginPath({ next: shopPath(branch, '/wishlist') })} aria-label="Wishlist">
              <Icon name="heart" />
            </Link>
            <button className="icon-btn !h-9 !w-9 sm:!h-10 sm:!w-10" type="button" aria-label="Cart" onClick={openCart}>
              <Icon name="cart" />
              {user && count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-maroon px-1 text-[10px] font-bold text-white">{count}</span>}
            </button>
            <Link className="icon-btn !h-9 !w-9 sm:hidden" to={user ? shopPath(branch, '/account') : shopPath(branch, '/login')} aria-label={user ? 'Account' : 'Login'}>
              <Icon name="user" />
            </Link>
            <Link className="btn btn-sm hidden sm:inline-flex" to={user ? shopPath(branch, '/account') : shopPath(branch, '/login')}>
              {user ? user.name.split(' ')[0] : 'Login'}
            </Link>
          </div>
        </div>
        {searchOpen && (
          <form className="page-wrap mt-2 flex gap-2 rounded-2xl bg-white p-3 shadow-card" onSubmit={submitSearch}>
            <input className="input" autoFocus placeholder="Search frames, toys, hampers..." value={query} onChange={(event) => setQuery(event.target.value)} />
            <button className="btn btn-sm" type="submit">Search</button>
          </form>
        )}
      </header>
      <main className="pt-6">{children}</main>
      <footer className="mt-16">
        <div className="page-wrap flex flex-col items-center justify-between gap-4 rounded-t-[2rem] bg-gradient-to-r from-maroon-deep to-maroon px-6 py-6 text-white sm:flex-row">
          <Logo to={shopHome(branch)} name={branch?.name || 'SRK Vibes'} image={branch?.logo || ''} light />
          <p className="font-script text-3xl sm:text-4xl">Elegant Gifting... Enriching Moments...</p>
          <div className="flex flex-wrap justify-center gap-4 text-sm font-semibold">
            <Link to={shopPath(branch, '/faq')}>FAQ</Link>
            <Link to={shopPath(branch, '/privacy')}>Privacy</Link>
            <Link to={shopPath(branch, '/terms')}>Terms</Link>
          </div>
        </div>
      </footer>
      <a className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg" href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noreferrer">
        <Icon name="whatsapp" /> <span className="hidden sm:inline">Chat on WhatsApp</span>
      </a>
    </div>
  );
}
