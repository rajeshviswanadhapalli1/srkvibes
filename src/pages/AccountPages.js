import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import Icon from '../components/Icons';
import { BusyButton } from '../components/Busy';
import { InfiniteGrid, InfiniteStatus, PAGE_SIZE, TABLE_PAGE_SIZE, usePagedList } from '../components/InfiniteScroll';
import { useToast } from '../components/Toast';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { rememberedBranch, shopPath, shopProducts } from '../lib/branch';

function LoginArt() {
  const { settings } = useStore();
  if (!settings.loginImage) return <div className="h-52 bg-rose-50" />;
  return <img className="h-52 w-full object-cover" alt="" src={settings.loginImage} />;
}

export function LoginPage() {
  const { login, addToCart } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const { branchSlug } = useParams();
  const [params] = useSearchParams();
  const shopBranch = branchSlug || rememberedBranch();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function finish() {
    if (params.get('intent') === 'cart' && params.get('productId') && params.get('variantId')) {
      await addToCart(params.get('productId'), params.get('variantId'), Number(params.get('qty') || 1));
      navigate(shopPath(shopBranch, '/cart'));
      return;
    }
    navigate(params.get('next') || shopProducts(shopBranch));
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.email || !form.password || (mode === 'register' && !form.name)) {
      setError('Please complete the form to continue.');
      return;
    }
    setBusy(true);
    const result = await login({ name: form.name, email: form.email, password: form.password, mode });
    if (!result.ok) {
      setBusy(false);
      setError(result.message);
      toast.error(result.message);
      return;
    }
    toast.success(mode === 'register' ? 'Account created.' : 'Welcome back.');
    await finish();
    setBusy(false);
  }

  return (
    <StoreLayout>
      <div className="page-wrap">
        <h1 className="mb-6 font-display text-4xl">Login / Register</h1>
        <div className="grid gap-6 lg:grid-cols-2">
          <form className="card p-6 sm:p-8" onSubmit={submit}>
            <h2 className="font-display text-3xl">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <p className="mt-2 text-sm text-rose-900/60">Sign in to choose sizes, add gifts to your cart and check out.</p>
            {params.get('intent') === 'cart' && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-maroon">Login to save this size and colour in your cart.</p>}
            {mode === 'register' && <label className="field mt-4">Name<input className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>}
            <label className="field mt-4">Email<input className="input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label className="field mt-4">Password<input className="input" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
            {error && <p className="mt-3 text-sm text-amber-800">{error}</p>}
            <BusyButton busy={busy} className="btn mt-5 w-full" type="submit">{busy ? 'Please wait…' : (mode === 'login' ? 'Login' : 'Register')}</BusyButton>
          </form>
          <div className="card overflow-hidden">
            <div className="p-6 sm:p-8">
              <h2 className="font-display text-3xl">{mode === 'login' ? 'New to SRK Vibes?' : 'Already with us?'}</h2>
              <p className="mt-3 text-sm leading-6 text-rose-900/70">An account keeps your size, colour and delivery details with every order.</p>
              <button className="btn mt-5" type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
                {mode === 'login' ? 'Register now' : 'Login'}
              </button>
            </div>
            <LoginArt />
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}

function customerOrderLabel(order) {
  if (order.paymentStatus === 'failed') return 'Payment failed';
  if (order.paymentStatus === 'pending') return 'Awaiting payment';
  if (!order.status || order.status === 'Pending' || order.status === 'Paid') return 'Paid';
  return order.status;
}

export function AccountPage() {
  const { user, logout } = useStore();
  const navigate = useNavigate();
  const { branchSlug } = useParams();
  const shopBranch = branchSlug || rememberedBranch();
  const params = useMemo(() => ({ branch: shopBranch || '' }), [shopBranch]);
  const page = usePagedList({ path: '/orders/mine', role: 'user', params, limit: TABLE_PAGE_SIZE, pick: 'orders' });
  const rows = page.items;
  const waiting = rows.some((order) => order.paymentStatus === 'pending');

  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => page.reload(), 3000);
    return () => clearInterval(timer);
  }, [waiting, page]);

  return (
    <StoreLayout>
      <div className="page-wrap">
        <h1 className="font-display text-4xl">My Account</h1>
        <p className="mb-6 text-rose-900/60">Welcome, {user?.name}</p>
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside className="card flex h-fit gap-1 overflow-x-auto p-2 lg:flex-col">
            <Link className="flex shrink-0 items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-maroon" to={shopPath(shopBranch, '/account')}><Icon name="user" /> Dashboard</Link>
            <Link className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold" to={shopPath(shopBranch, '/wishlist')}><Icon name="heart" /> Wishlist</Link>
            <button className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold" type="button" onClick={() => { logout(); navigate(shopPath(shopBranch, '/')); }}><Icon name="logout" /> Logout</button>
          </aside>
          <div className="card overflow-hidden p-4 sm:p-6">
            <h2 className="mb-3 text-lg font-semibold">Your orders</h2>
            {rows.length === 0 && <p className="text-sm text-rose-900/60">You have not placed an order yet.</p>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-rose-900/50"><tr><th className="py-2">Order</th><th>Date</th><th>Items</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {page.items.map((order) => (
                    <tr className="border-t border-rose-50" key={order.id}>
                      <td className="py-3">{order.id}<div className="text-xs text-rose-900/40">{order.channel}</div></td>
                      <td>{order.date}</td>
                      <td>{(order.items || []).map((item) => `${item.name} (${item.size || '-'}, ${item.color || '-'})`).join(', ') || '—'}</td>
                      <td>{formatINR(order.amount)}</td>
                      <td><span className={`rounded-full px-2 py-1 text-xs font-bold ${order.paymentStatus === 'failed' ? 'bg-rose-50 text-rose-700' : order.paymentStatus === 'pending' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>{customerOrderLabel(order)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <InfiniteStatus {...page} loading={page.loading || page.loadingMore} />
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}

export function WishlistPage() {
  const { branchSlug } = useParams();
  const shopBranch = branchSlug || rememberedBranch();
  const params = useMemo(() => ({ branch: shopBranch || '' }), [shopBranch]);
  const page = usePagedList({ path: '/wishlist', role: 'user', params, limit: PAGE_SIZE, pick: 'products' });
  return (
    <StoreLayout>
      <div className="page-wrap">
        <h1 className="font-display text-4xl">My Wishlist</h1>
        <p className="mb-6 text-rose-900/60">Gifts you want to come back to</p>
        {page.loading && page.items.length === 0 ? <div className="card p-10 text-center text-rose-900/60">Loading saved gifts…</div> : page.items.length === 0 ? <div className="card p-10 text-center text-rose-900/60">No saved gifts yet.</div> : (
          <>
            <InfiniteGrid
              items={page.items}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              render={(product) => <ProductCard key={product.id} product={product} />}
            />
            <InfiniteStatus {...page} loading={page.loadingMore} />
          </>
        )}
      </div>
    </StoreLayout>
  );
}
