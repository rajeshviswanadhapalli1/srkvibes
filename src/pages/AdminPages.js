import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import BarcodeSvg from '../components/BarcodeSvg';
import { BusyButton } from '../components/Busy';
import Icon from '../components/Icons';
import { InfiniteStatus, PAGE_SIZE, TABLE_PAGE_SIZE, useInfinite, usePagedList } from '../components/InfiniteScroll';
import { api } from '../store/api';
import { useToast } from '../components/Toast';
import { categoryName, formatINR, fromPrice, productStock } from '../data/catalog';
import { COLOR_LIBRARY, mergeSwatches } from '../data/colors';
import { useStore } from '../context/StoreContext';
import { ADMIN_MENUS, ASSISTANT_MENU_KEYS, barcodeValue, canManageStock, staffLabel } from '../lib/adminAccess';

const ADMIN_EMAIL = 'admin@srkvibes.com';

function Badge({ children, tone = 'ok' }) {
  const tones = { ok: 'bg-emerald-50 text-emerald-700', wait: 'bg-amber-50 text-amber-800', bad: 'bg-rose-100 text-rose-700', info: 'bg-sky-50 text-sky-700' };
  return <span className={`rounded-full px-2 py-1 text-xs font-bold ${tones[tone]}`}>{children}</span>;
}

function toneFor(status) {
  if (status === 'Pending') return 'wait';
  if (status === 'Shipped') return 'info';
  if (status === 'Sold Out' || status === 'Out') return 'bad';
  return 'ok';
}

function SalesChart() {
  const points = [42, 58, 51, 74, 69, 96, 118, 124];
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Sun'];
  const max = 150;
  const w = 560;
  const h = 180;
  const step = w / (points.length - 1);
  const coords = points.map((point, index) => [index * step, h - (point / max) * (h - 16)]);
  const d = coords.map(([x, y], index) => `${index ? 'L' : 'M'}${x},${y}`).join(' ');
  return (
    <svg className="h-56 w-full" viewBox={`0 0 ${w} ${h + 24}`}>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill="rgba(123,24,72,.12)" />
      <path d={d} fill="none" stroke="#7b1848" strokeWidth="3" />
      {labels.map((label, index) => <text key={label + index} x={index * step} y={h + 18} fontSize="11" fill="#8d6d7c">{label}</text>)}
    </svg>
  );
}

function printHtml(title, body) {
  const win = window.open('', '_blank', 'noopener,noreferrer,width=520,height=760');
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>body{font-family:sans-serif;color:#3a2433;padding:28px}h1{color:#7b1848}table{width:100%;border-collapse:collapse}td{padding:8px 0;border-bottom:1px solid #f0d5e1}.right{text-align:right}</style></head><body>${body}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}

function ColorChoices({ swatches, selected, onToggle }) {
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [hex, setHex] = useState('#7B1848');
  const visible = swatches.filter((swatch) => swatch.color.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div>
      <input className="input mb-3 max-w-xs" placeholder="Search colours" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        {visible.map((swatch) => {
          const active = selected.includes(swatch.color);
          return (
            <button key={`${swatch.color}-${swatch.hex}`} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${active ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100'}`} type="button" onClick={() => onToggle(swatch)}>
              <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: swatch.hex }} />
              {swatch.color}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input aria-label="Custom colour" className="h-10 w-14 cursor-pointer rounded-xl border border-rose-100 bg-white p-1" type="color" value={hex} onChange={(event) => setHex(event.target.value)} />
        <input className="input sm:max-w-xs" placeholder="Add any colour name" value={name} onChange={(event) => setName(event.target.value)} />
        <button className="btn shrink-0" type="button" onClick={() => {
          const color = name.trim();
          if (!color) return;
          onToggle({ color, hex, custom: true });
          setName('');
        }}>Add colour</button>
      </div>
    </div>
  );
}

export function AdminLoginPage() {
  const { admin, adminLogin } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (admin) return <Navigate to="/admin" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const result = await adminLogin(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      toast.error(result.message);
    } else {
      toast.success('Welcome back.');
      navigate('/admin');
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-blush px-4">
      <form className="card w-full max-w-md p-6 sm:p-8" onSubmit={submit}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon-soft">SRK Vibes</p>
        <h1 className="mt-2 font-display text-4xl">Admin login</h1>
        <p className="mt-2 text-sm text-rose-900/60">Super admin, assistant super admin, and branch admins sign in here. Use the email and password saved for that account.</p>
        <label className="field mt-5">Email<input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label className="field mt-3">Password<input className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
        <BusyButton busy={busy} className="btn mt-5 w-full" type="submit">{busy ? 'Signing in…' : 'Enter dashboard'}</BusyButton>
        <p className="mt-4 text-xs text-rose-900/50">Super admin email: {ADMIN_EMAIL}. A branch admin uses the email created for that branch.</p>
      </form>
    </div>
  );
}

export function DashboardPage() {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    api('/admin/summary', { role: 'admin' }).then(setSummary).catch(() => setSummary({ products: 0, orders: 0, customers: 0, revenue: 0, bills: 0, recentOrders: [] }));
  }, []);
  const stats = [
    ['Products', summary?.products ?? '—'],
    ['Orders', summary?.orders ?? '—'],
    ['Customers', summary?.customers ?? '—'],
    ['Revenue', summary ? formatINR(summary.revenue) : '—'],
  ];
  const orders = summary?.recentOrders || [];
  return (
    <AdminLayout title="Welcome, Admin">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value]) => (
          <article className="card p-4" key={label}><p className="text-sm text-rose-900/50">{label}</p><strong className="text-2xl">{value}</strong></article>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-4"><h2 className="font-semibold">Sales overview</h2><SalesChart /></section>
        <section className="card p-4">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Recent orders</h2><Link className="text-sm font-semibold text-maroon" to="/admin/orders">View all</Link></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead className="text-rose-900/50"><tr><th className="py-2">Order</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr className="border-t border-rose-50" key={order.id}>
                    <td className="py-2">{order.id}<div className="text-xs text-rose-900/40">{order.channel}</div></td>
                    <td>{order.customer}</td>
                    <td>{formatINR(order.amount)}</td>
                    <td><Badge tone={toneFor(order.status)}>{order.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <p className="text-sm text-rose-900/50">{summary?.bills || 0} offline bill{(summary?.bills || 0) === 1 ? '' : 's'} saved. Stock falls when a bill or online order is confirmed.</p>
    </AdminLayout>
  );
}

export function ProductsAdminPage() {
  const { categories, branches, admin, deleteProduct, updateVariantStock } = useStore();
  const toast = useToast();
  const stockOn = canManageStock(admin);
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState('');
  const [barcodeProduct, setBarcodeProduct] = useState(null);
  const view = params.get('view') === 'soldout' ? 'soldout' : 'all';
  const listParams = useMemo(() => ({
    q,
    category: filter === 'all' ? '' : filter,
    soldout: view === 'soldout' ? '1' : '',
  }), [q, filter, view]);
  const page = usePagedList({ path: '/admin/products', role: 'admin', params: listParams, limit: PAGE_SIZE, pick: 'products' });

  function setView(next) {
    const query = new URLSearchParams(params);
    if (next === 'soldout') query.set('view', 'soldout');
    else query.delete('view');
    setParams(query);
  }

  async function remove(product) {
    if (!window.confirm(`Remove ${product.name}?`)) return;
    setBusyId(product.id);
    try {
      await deleteProduct(product.id);
      toast.success(`${product.name} removed.`);
      page.reload();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId('');
    }
  }

  async function restock(product, variant) {
    setBusyId(variant.id);
    try {
      await updateVariantStock(product.id, variant.id, 10);
      toast.success(`${product.name} ${variant.size} ${variant.color} restocked.`);
      page.reload();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <AdminLayout title="Products">
      <section className="overflow-hidden rounded-[1.6rem] bg-gradient-to-r from-maroon to-maroon-deep p-5 text-white shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-100">Catalog</p>
            <h2 className="mt-1 font-display text-3xl">Gifts on the shelf</h2>
            <p className="mt-1 text-sm text-rose-100">{page.total} product{page.total === 1 ? '' : 's'} · tap Barcodes to see every code</p>
          </div>
          <Link className="btn bg-white text-maroon hover:bg-rose-50" to="/admin/products/new"><Icon name="plus" size={14} /> Add product</Link>
        </div>
      </section>
      <section className="card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <button className={`rounded-full px-4 py-2 text-sm font-semibold ${view === 'all' ? 'bg-maroon text-white' : 'bg-rose-50 text-maroon'}`} type="button" onClick={() => setView('all')}>All products</button>
            <button className={`rounded-full px-4 py-2 text-sm font-semibold ${view === 'soldout' ? 'bg-maroon text-white' : 'bg-rose-50 text-maroon'}`} type="button" onClick={() => setView('soldout')}>Sold out</button>
          </div>
          <select className="input lg:w-56" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </div>
      </section>
      {page.loading && page.items.length === 0 ? (
        <div className="card p-10 text-center text-rose-900/60">Loading gifts…</div>
      ) : page.items.length === 0 ? (
        <div className="card p-10 text-center text-rose-900/60">{view === 'soldout' ? 'No sold out gifts in this view.' : 'No products match this search.'}</div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {page.items.map((product) => {
              const stock = productStock(product);
              const branchName = (branches || []).find((item) => item.id === product.branch)?.name || product.branch;
              const first = product.variants[0];
              return (
                <article className="card overflow-hidden" key={product.id}>
                  <div className="relative">
                    {product.image ? <img className="h-36 w-full object-cover" src={product.image} alt="" /> : <div className="grid h-36 place-items-center bg-rose-50 text-sm text-rose-900/40">No image yet</div>}
                    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${stock === 0 ? 'bg-ink text-white' : 'bg-white text-maroon'}`}>{stock === 0 ? 'Sold out' : `${stock} in stock`}</span>
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-maroon-soft">{categoryName(product.category, categories)} · {branchName}</p>
                    <h3 className="mt-1 font-display text-xl text-maroon-deep">{product.name}</h3>
                    <p className="mt-1 text-sm text-rose-900/60">From {formatINR(fromPrice(product))} · {product.variants.length} option{product.variants.length === 1 ? '' : 's'}</p>
                    {first && <p className="mt-2 truncate text-xs text-rose-900/50">{first.size} · {first.color}{product.variants.length > 1 ? ` · +${product.variants.length - 1} more` : ''}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button className="btn-ghost btn-sm" type="button" onClick={() => setBarcodeProduct(product)}>Barcodes</button>
                      <Link className="btn btn-sm flex-1" to={`/admin/products/${product.id}/edit`}>Edit</Link>
                      <BusyButton busy={busyId === product.id} className="btn-ghost btn-sm" type="button" onClick={() => remove(product)}>Delete</BusyButton>
                    </div>
                    {view === 'soldout' && (
                      <div className="mt-2 grid gap-1.5">
                        {product.variants.filter((variant) => Number(variant.stock) === 0).map((variant) => (
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-50 px-2 py-1.5 text-xs" key={variant.id}>
                            <span>{variant.size} · {variant.color}</span>
                            <BusyButton busy={busyId === variant.id} className="btn btn-sm" type="button" disabled={!stockOn} onClick={() => restock(product, variant)}>
                              {stockOn ? 'Restock' : 'Off'}
                            </BusyButton>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <InfiniteStatus {...page} loading={page.loadingMore} />
        </>
      )}
      {barcodeProduct && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-labelledby="barcode-popup-title">
          <div className="card max-h-[86vh] w-full max-w-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-rose-100 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-maroon-soft">Barcodes</p>
                <h2 className="font-display text-2xl text-maroon-deep" id="barcode-popup-title">{barcodeProduct.name}</h2>
                <p className="text-sm text-rose-900/60">{barcodeProduct.variants.length} option{barcodeProduct.variants.length === 1 ? '' : 's'}</p>
              </div>
              <button className="btn-ghost btn-sm" type="button" onClick={() => setBarcodeProduct(null)}>Close</button>
            </div>
            <div className="admin-scroll grid max-h-[68vh] gap-3 overflow-y-auto p-4 sm:grid-cols-2">
              {barcodeProduct.variants.map((variant) => (
                <article className="rounded-2xl border border-rose-100 bg-rose-50/60 p-3 text-center" key={variant.id}>
                  <strong className="block text-sm">{variant.size} · {variant.color}</strong>
                  <p className="text-xs text-rose-900/50">{formatINR(variant.price)} · stock {variant.stock}</p>
                  <div className="mt-2 flex justify-center">
                    <BarcodeSvg value={barcodeValue(variant)} displayValue={false} height={36} width={1.2} />
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold tracking-widest text-maroon-deep">{barcodeValue(variant) || 'Barcode pending'}</p>
                  <p className="text-xs text-rose-900/55">Staff code {staffLabel(variant.price, variant.staffCode) || 'not entered'}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export function CategoriesPage() {
  const { categories, addCategory, admin } = useStore();
  const toast = useToast();
  const canEdit = admin?.role === 'superadmin';
  const [form, setForm] = useState({ id: '', name: '', sizeLabel: 'Size', sizes: '', colors: [], image: '' });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const page = useInfinite(categories);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(form.image || '');
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile, form.image]);

  async function submit(event) {
    event.preventDefault();
    if (!form.id && !imageFile) {
      setSaved('Upload a category image.');
      toast.error('Upload a category image.');
      return;
    }
    const sizes = form.sizes.split(',').map((item) => item.trim()).filter(Boolean);
    const colors = form.colors || [];
    if (!colors.length) {
      setSaved('Choose at least one colour.');
      toast.error('Choose at least one colour.');
      return;
    }
    setBusy(true);
    try {
      await addCategory({ id: form.id, name: form.name, sizeLabel: form.sizeLabel, sizes, colors }, imageFile);
      const message = `${form.name} saved. New products in this category use these sizes and colours.`;
      setSaved(message);
      toast.success(message);
      setForm({ id: '', name: '', sizeLabel: 'Size', sizes: '', colors: [], image: '' });
      setImageFile(null);
    } catch (error) {
      setSaved(error.message);
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminLayout title="Categories">
      <section className="overflow-hidden rounded-[1.6rem] bg-gradient-to-r from-maroon to-maroon-deep p-5 text-white shadow-card">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-100">Catalog</p>
        <h2 className="mt-1 font-display text-3xl">Gift categories</h2>
        <p className="mt-1 text-sm text-rose-100">{categories.length} categor{categories.length === 1 ? 'y' : 'ies'} · sizes and colours used when a product is added</p>
      </section>

      {canEdit ? (
        <form className="card p-4 sm:p-5" onSubmit={submit}>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold">{form.id ? `Update ${form.name || 'category'}` : 'Add a category'}</h3>
              <p className="text-sm text-rose-900/60">Tap a category card to edit it. New products in this category use these sizes and colours.</p>
            </div>
            {form.id && (
              <button className="btn-ghost btn-sm" type="button" onClick={() => { setForm({ id: '', name: '', sizeLabel: 'Size', sizes: '', colors: [], image: '' }); setImageFile(null); }}>Clear</button>
            )}
          </div>
          <div className="mt-4 grid items-start gap-4 lg:grid-cols-[180px_1fr]">
            <label className="grid cursor-pointer place-items-center overflow-hidden rounded-2xl border border-dashed border-rose-200 bg-rose-50">
              {imagePreview ? (
                <img className="h-40 w-full object-cover" src={imagePreview} alt="" />
              ) : (
                <span className="px-3 py-12 text-center text-sm text-rose-900/50">Upload category image</span>
              )}
              <input className="sr-only" type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] || null)} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field">Name<input className="input" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
              <label className="field">Size label<input className="input" value={form.sizeLabel} onChange={(event) => setForm({ ...form, sizeLabel: event.target.value })} /></label>
              <label className="field sm:col-span-2">Sizes, separated by commas<input className="input" placeholder="Small, Medium, Large" required value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} /></label>
            </div>
          </div>
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold">Colours for this category</p>
            <ColorChoices
              swatches={mergeSwatches(form.colors, COLOR_LIBRARY)}
              selected={(form.colors || []).map((color) => color.color)}
              onToggle={(swatch) => {
                const key = swatch.color.toLowerCase();
                const rest = (form.colors || []).filter((color) => color.color.toLowerCase() !== key);
                const colors = swatch.custom || rest.length === (form.colors || []).length
                  ? [...rest, { color: swatch.color, hex: swatch.hex }]
                  : rest;
                setForm({ ...form, colors });
              }}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <BusyButton busy={busy} className="btn" type="submit">{busy ? 'Saving…' : 'Save category'}</BusyButton>
            {saved && <p className="text-sm text-emerald-700">{saved}</p>}
          </div>
        </form>
      ) : (
        <p className="card p-4 text-sm text-rose-900/70">Categories are shared by every branch. Only the super admin can add or change them.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {page.visible.map((category) => (
          <button
            className={`card overflow-hidden text-left transition hover:-translate-y-0.5 ${form.id === category.id ? 'ring-2 ring-maroon' : ''}`}
            type="button"
            key={category.id}
            disabled={!canEdit}
            onClick={() => canEdit && setForm({
              id: category.id,
              name: category.name,
              sizeLabel: category.sizeLabel || 'Size',
              sizes: category.sizes.join(', '),
              colors: category.colors || [],
              image: category.image || '',
            })}
          >
            {category.image ? <img className="h-32 w-full object-cover" src={category.image} alt="" /> : <div className="grid h-32 place-items-center bg-rose-50 text-xs text-rose-900/40">No image yet</div>}
            <div className="flex items-start justify-between gap-2 p-4">
              <div className="min-w-0">
                <strong className="block truncate text-base">{category.name}</strong>
                <span className="mt-1 block text-xs text-rose-900/50">{category.sizeLabel || 'Size'} · {category.sizes.length} sizes · {category.colors.length} colours</span>
                <span className="mt-2 block truncate text-xs text-rose-900/45">{(category.sizes || []).join(', ')}</span>
              </div>
              {canEdit && <span className="shrink-0 rounded-full bg-rose-50 px-2 py-1 text-[11px] font-semibold text-maroon">Edit</span>}
            </div>
          </button>
        ))}
      </div>
      <InfiniteStatus {...page} />
    </AdminLayout>
  );
}

export function OrdersPage() {
  const { updateOrderStatus } = useStore();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [channel, setChannel] = useState('All');
  const [busyId, setBusyId] = useState('');
  const listParams = useMemo(() => ({ q: query, channel }), [query, channel]);
  const page = usePagedList({ path: '/admin/orders', role: 'admin', params: listParams, limit: TABLE_PAGE_SIZE, pick: 'orders' });
  return (
    <AdminLayout title="Orders">
      <section className="card p-4">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold">Orders keep the chosen size and colour</h2>
          <div className="flex gap-2">
            <input className="input" placeholder="Search order" value={query} onChange={(event) => setQuery(event.target.value)} />
            <select className="input w-32" value={channel} onChange={(event) => setChannel(event.target.value)}><option>All</option><option>Online</option><option>Offline</option></select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-rose-900/50"><tr><th className="py-2">Order</th><th>Branch</th><th>Customer</th><th>Selection</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {page.items.map((order) => (
                <tr className="border-t border-rose-50 align-top" key={order.id}>
                  <td className="py-2">{order.id}<div className="text-xs text-rose-900/40">{order.channel} · {order.date}</div></td>
                  <td>{order.branch || 'srkvibes'}</td>
                  <td>{order.customer}</td>
                  <td>{(order.items || []).map((item) => `${item.name} · ${item.size || ''} ${item.color || ''} × ${item.qty}`).join('; ') || '—'}</td>
                  <td>{formatINR(order.amount)}</td>
                  <td>
                    {order.paymentStatus === 'success' ? (
                      <select className="input" disabled={busyId === order.id} value={order.status === 'Pending' ? 'Paid' : order.status} onChange={async (event) => {
                        setBusyId(order.id);
                        try {
                          await updateOrderStatus(order.id, event.target.value);
                          toast.success(`${order.id} is now ${event.target.value}.`);
                          page.reload();
                        } catch (error) {
                          toast.error(error.message);
                        } finally {
                          setBusyId('');
                        }
                      }}>
                        {['Paid', 'Shipped', 'Delivered'].map((status) => <option key={status}>{status}</option>)}
                      </select>
                    ) : (
                      <span className="text-xs font-bold text-amber-800">{order.paymentStatus === 'failed' ? 'Payment failed' : 'Awaiting payment'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <InfiniteStatus {...page} loading={page.loading || page.loadingMore} />
      </section>
    </AdminLayout>
  );
}

export function CustomersPage() {
  const [query, setQuery] = useState('');
  const listParams = useMemo(() => ({ q: query }), [query]);
  const page = usePagedList({ path: '/admin/customers', role: 'admin', params: listParams, limit: TABLE_PAGE_SIZE, pick: 'customers' });
  return (
    <AdminLayout title="Customers">
      <section className="card p-4">
        <input className="input mb-3 max-w-sm" placeholder="Search customer" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-rose-900/50"><tr><th className="py-2">Name</th><th>Email</th><th>Phone</th><th>Orders</th></tr></thead>
            <tbody>{page.items.map((customer) => <tr className="border-t border-rose-50" key={customer.id}><td className="py-2">{customer.name}</td><td>{customer.email}</td><td>{customer.phone}</td><td>{customer.orders}</td></tr>)}</tbody>
          </table>
        </div>
        <InfiniteStatus {...page} />
      </section>
    </AdminLayout>
  );
}

export function PaymentsPage() {
  const { settleQrPayment } = useStore();
  const toast = useToast();
  const [shopUtrs, setShopUtrs] = useState({});
  const [shopAmounts, setShopAmounts] = useState({});
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState('');
  const page = usePagedList({ path: '/admin/payments', role: 'admin', limit: TABLE_PAGE_SIZE, pick: 'payments' });
  async function settle(orderId, received, utr, amount) {
    setBusyId(`${orderId}-${received ? 'match' : 'fail'}`);
    try {
      await settleQrPayment(orderId, received, utr, amount);
      const text = received ? `${orderId} is paid. The customer order now shows Paid.` : `${orderId} marked unpaid. Stock was not reduced.`;
      setNotice({ ok: true, text });
      toast.success(text);
      page.reload();
    } catch (error) {
      setNotice({ ok: false, text: error.message });
      toast.error(error.message);
    } finally {
      setBusyId('');
    }
  }
  return (
    <AdminLayout title="Payments">
      <p className="mb-4 text-sm text-rose-900/60">Type the UTR and the amount you see in PhonePe or GPay. The order becomes Paid only when both match. A payment of ₹20 for a ₹59 order stays unpaid.</p>
      {notice && <p className={`mb-3 text-sm ${notice.ok ? 'text-emerald-700' : 'text-amber-800'}`}>{notice.text}</p>}
      <section className="card overflow-x-auto p-4">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="text-rose-900/50"><tr><th className="py-2">Date</th><th>Order</th><th>Amount</th><th>Method</th><th>Customer UTR</th><th>Status</th><th>UTR in your app</th></tr></thead>
          <tbody>{page.items.map((payment, index) => (
            <tr className="border-t border-rose-50" key={`${payment.order}-${index}`}>
              <td className="py-2">{payment.date}</td>
              <td>{payment.order}</td>
              <td>{formatINR(payment.amount)}</td>
              <td>{payment.method}</td>
              <td>{payment.utr || '—'}</td>
              <td><Badge tone={payment.status === 'Failed' ? 'bad' : payment.status === 'Pending' ? 'wait' : 'ok'}>{payment.status}</Badge></td>
              <td>
                {payment.status === 'Pending' && payment.method === 'UPI QR' && (
                  <div className="flex min-w-[420px] gap-2 py-2">
                    <input className="input w-28" aria-label={`Amount seen for ${payment.order}`} placeholder="Amount" value={shopAmounts[payment.order] || ''} onChange={(event) => setShopAmounts((current) => ({ ...current, [payment.order]: event.target.value }))} />
                    <input className="input" aria-label={`UTR seen for ${payment.order}`} placeholder="UTR from your app" value={shopUtrs[payment.order] || ''} onChange={(event) => setShopUtrs((current) => ({ ...current, [payment.order]: event.target.value }))} />
                    <BusyButton busy={busyId === `${payment.order}-match`} className="btn shrink-0 px-3 py-1 text-xs" type="button" onClick={() => settle(payment.order, true, shopUtrs[payment.order], shopAmounts[payment.order])}>Match</BusyButton>
                    <BusyButton busy={busyId === `${payment.order}-fail`} className="btn-ghost shrink-0 px-3 py-1 text-xs" type="button" onClick={() => settle(payment.order, false)}>Not received</BusyButton>
                  </div>
                )}
              </td>
            </tr>
          ))}</tbody>
        </table>
        <InfiniteStatus {...page} />
      </section>
    </AdminLayout>
  );
}

export function BarcodesPage() {
  const page = usePagedList({ path: '/admin/barcodes', role: 'admin', limit: PAGE_SIZE, pick: 'barcodes' });
  return (
    <AdminLayout title="Barcodes">
      <section className="card print-area p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">One barcode for every size and colour</h2><button className="btn btn-sm no-print" type="button" onClick={() => window.print()}>Print sheet</button></div>
        <p className="mb-3 text-sm text-rose-900/60">Each size and colour gets its own generated barcode. The staff code is typed by the admin and stays separate.</p>
        {page.loading && page.items.length === 0 ? (
          <p className="py-8 text-center text-sm text-rose-900/60">Loading barcodes…</p>
        ) : page.items.length === 0 ? (
          <p className="py-8 text-center text-sm text-rose-900/60">No barcodes to show yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {page.items.map(({ product, variant }) => (
              <article className="rounded-2xl border border-dashed border-rose-200 p-3 text-center" key={variant.id} id={`label-${variant.id}`}>
                <strong>{product.name}</strong>
                <p className="text-xs text-rose-900/50">{variant.size} · {variant.color} · {formatINR(variant.price)}</p>
                <BarcodeSvg value={barcodeValue(variant)} displayValue={false} height={36} />
                <p className="mt-1 font-mono text-base font-semibold tracking-widest">{barcodeValue(variant) || 'No barcode yet'}</p>
                <p className="text-xs text-rose-900/55">Staff code {staffLabel(variant.price, variant.staffCode) || 'not entered'}</p>
              </article>
            ))}
          </div>
        )}
        <InfiniteStatus {...page} loading={page.loadingMore} />
      </section>
    </AdminLayout>
  );
}

export function OfflineBillingPage() {
  const { lookupBarcode, createOfflineBill } = useStore();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [lines, setLines] = useState([]);
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [givenPrice, setGivenPrice] = useState('');
  const [givenTouched, setGivenTouched] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [bill, setBill] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scannerRef = useRef(null);
  const codeInputRef = useRef(null);
  const scanBufferRef = useRef('');
  const scanTimerRef = useRef(null);
  const lastScanKeyAtRef = useRef(0);
  const scannerBurstRef = useRef(false);
  const leakFieldRef = useRef(null);
  const addCodeRef = useRef(null);
  const lastSubmitRef = useRef({ code: '', at: 0 });
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const givenValue = givenTouched ? Number(givenPrice || 0) : total;
  const reduced = Math.max(0, Math.round((total - givenValue) * 100) / 100);

  function stopCamera() {
    scannerRef.current?.stop?.();
    scannerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  useEffect(() => () => {
    scannerRef.current?.stop?.();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (!cameraOn || !videoRef.current || !streamRef.current) return undefined;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    let stop = false;

    async function readWithBrowser() {
      const detector = new window.BarcodeDetector({ formats: ['code_128', 'ean_13', 'qr_code'] });
      const loop = async () => {
        if (stop || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes[0]?.rawValue) {
            addCode(codes[0].rawValue);
            stopCamera();
            return;
          }
        } catch {
          /* keep looking */
        }
        if (!stop) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    async function readWithFallback() {
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128, BarcodeFormat.EAN_13, BarcodeFormat.QR_CODE]);
      const reader = new BrowserMultiFormatReader(hints);
      const controls = await reader.decodeFromStream(streamRef.current, video, (result) => {
        if (stop || !result) return;
        addCode(result.getText());
        stopCamera();
      });
      scannerRef.current = controls;
    }

    if ('BarcodeDetector' in window) readWithBrowser();
    else readWithFallback().catch(() => setMessage('Camera opened, but this browser could not start barcode reading. Type the barcode or use a scanner.'));

    return () => {
      stop = true;
      scannerRef.current?.stop?.();
      scannerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOn]);

  function normalizeScan(raw) {
    return String(raw || '')
      .split('')
      .filter((char) => {
        const code = char.charCodeAt(0);
        return code > 31 && code !== 127;
      })
      .join('')
      .replace(/^\][A-Za-z][0-9]/, '')
      .trim();
  }

  function focusScanBox() {
    window.setTimeout(() => codeInputRef.current?.focus(), 0);
  }

  async function addCode(raw) {
    const codeValue = normalizeScan(raw);
    if (!codeValue) {
      setMessage('Scan or type a barcode.');
      return;
    }
    setBusy(true);
    try {
      const match = await lookupBarcode(codeValue);
      if (!match?.product || !match?.variant) {
        setMessage(`No item found for ${codeValue}.`);
        return;
      }
      const { product, variant } = match;
      const current = linesRef.current;
      const existing = current.find((line) => line.variantId === variant.id);
      const qty = (existing?.qty || 0) + 1;
      if (qty > variant.stock) {
        setMessage(`${product.name} ${variant.size} only has ${variant.stock} left.`);
        return;
      }
      const line = { productId: product.id, variantId: variant.id, name: product.name, barcode: variant.barcode, size: variant.size, color: variant.color, qty, price: variant.price };
      setLines(existing ? current.map((item) => (item.variantId === variant.id ? line : item)) : [...current, { ...line, qty: 1 }]);
      setCode('');
      setMessage(`${product.name} (${variant.size}, ${variant.color}) added.`);
      focusScanBox();
    } catch (error) {
      setMessage(error.message || `No item found for ${codeValue}.`);
      focusScanBox();
    } finally {
      setBusy(false);
    }
  }
  addCodeRef.current = addCode;

  function submitScan(raw) {
    const codeValue = normalizeScan(raw);
    scanBufferRef.current = '';
    scannerBurstRef.current = false;
    leakFieldRef.current = null;
    if (scanTimerRef.current) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (!codeValue) return;
    const now = Date.now();
    if (codeValue === lastSubmitRef.current.code && now - lastSubmitRef.current.at < 400) return;
    lastSubmitRef.current = { code: codeValue, at: now };
    setCode(codeValue);
    addCodeRef.current?.(codeValue);
  }

  useEffect(() => {
    focusScanBox();

    function restoreLeakedField() {
      const leak = leakFieldRef.current;
      if (!leak?.el) return;
      const proto = leak.el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(leak.el, leak.value);
      leak.el.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function onScanKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      const onScanBox = target === codeInputRef.current;
      const typingElsewhere = Boolean(target && target !== codeInputRef.current && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable));

      if (event.key === 'Enter' || event.key === 'Tab') {
        const boxValue = normalizeScan(codeInputRef.current?.value);
        const bufferValue = normalizeScan(scanBufferRef.current);
        const scanned = bufferValue.length > boxValue.length ? bufferValue : (boxValue || bufferValue);
        if (scanned && (scannerBurstRef.current || onScanBox || scanned.length >= 6)) {
          event.preventDefault();
          event.stopPropagation();
          restoreLeakedField();
          submitScan(scanned);
        }
        return;
      }

      if (event.key.length !== 1) return;
      const now = Date.now();
      const gap = now - lastScanKeyAtRef.current;
      lastScanKeyAtRef.current = now;

      if (gap > 50) {
        scanBufferRef.current = event.key;
        scannerBurstRef.current = false;
        leakFieldRef.current = typingElsewhere ? { el: target, value: target.value } : null;
      } else {
        scanBufferRef.current += event.key;
        scannerBurstRef.current = scanBufferRef.current.length >= 2;
      }

      if (scannerBurstRef.current && typingElsewhere) {
        event.preventDefault();
        event.stopPropagation();
        restoreLeakedField();
        setCode(scanBufferRef.current);
      }

      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
      if (scannerBurstRef.current) {
        scanTimerRef.current = window.setTimeout(() => {
          if (scannerBurstRef.current && scanBufferRef.current.trim().length >= 4) {
            restoreLeakedField();
            submitScan(scanBufferRef.current);
          }
        }, 90);
      }
    }

    window.addEventListener('keydown', onScanKey, true);
    return () => {
      window.removeEventListener('keydown', onScanKey, true);
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage('This browser cannot open the camera. Type the barcode or use a USB scanner.');
      return;
    }
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setMessage('Point the camera at the barcode.');
      setCameraOn(true);
    } catch (error) {
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setMessage('Camera permission was blocked. Allow camera for this site in Chrome, then try again.');
        return;
      }
      if (error?.name === 'NotFoundError' || error?.name === 'OverconstrainedError') {
        setMessage('No camera was found on this computer. Type the barcode or use a USB scanner.');
        return;
      }
      setMessage('Camera could not start. Type the barcode or use a USB scanner.');
    }
  }

  async function saveBill(event) {
    event.preventDefault();
    if (givenValue > total) {
      setMessage('Given price cannot be more than the actual amount.');
      return;
    }
    setBusy(true);
    const result = await createOfflineBill({ customer, phone, items: lines.map((line) => ({ barcode: line.barcode, qty: line.qty })), note, givenPrice: givenValue, paymentMethod });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      toast.error(result.message);
      return;
    }
    setBill(result.bill);
    setLines([]);
    setCustomer('');
    setPhone('');
    setNote('');
    setGivenPrice('');
    setGivenTouched(false);
    setPaymentMethod('Cash');
    setMessage(`Offline bill ${result.bill.id} saved as ${result.bill.paymentMethod || paymentMethod}. Stock updated.`);
    toast.success(`Offline bill ${result.bill.id} saved as ${result.bill.paymentMethod || paymentMethod}. Stock updated.`);
  }

  const [hint, setHint] = useState(null);
  useEffect(() => {
    if (code.trim().length < 4) {
      setHint(null);
      return undefined;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      lookupBarcode(code).then((match) => {
        if (active) setHint(match);
      }).catch(() => {
        if (active) setHint(null);
      });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [code, lookupBarcode]);

  return (
    <AdminLayout title="Offline billing">
      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-4">
          <h2 className="font-semibold">Scan or enter barcode</h2>
          <p className="mt-1 text-sm text-rose-900/60">USB scanner is ready. Scan a shop barcode and the item is added automatically.</p>
          <input ref={codeInputRef} className="input mt-3 text-lg tracking-wider" autoFocus autoComplete="off" placeholder="Scan barcode" value={code} onChange={(event) => setCode(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === 'Tab') { event.preventDefault(); submitScan(event.currentTarget.value); } }} />
          <div className="mt-3 flex flex-wrap gap-2">
            <BusyButton busy={busy} className="btn btn-sm" type="button" onClick={() => addCode(code)}>{busy ? 'Adding…' : 'Add item'}</BusyButton>
            <button className="btn-ghost btn-sm" type="button" onClick={cameraOn ? stopCamera : startCamera}>{cameraOn ? 'Stop camera' : 'Scan with camera'}</button>
          </div>
          {cameraOn && <video className="mt-3 max-h-52 w-full rounded-2xl bg-ink" ref={videoRef} autoPlay muted playsInline />}
          {hint && <p className="mt-2 text-sm text-rose-900/60">Match: {hint.product.name} · {hint.variant.size} · {hint.variant.color} · stock {hint.variant.stock}</p>}
          {message && <p className={`mt-3 rounded-xl px-3 py-2 text-sm ${/No item|only has|another branch|one branch|Scan or type|Unknown barcode|enough stock|Camera|browser|Point the camera/.test(message) ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>{message}</p>}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-rose-900/50"><tr><th>Item</th><th>Option</th><th>Qty</th><th>Amount</th><th></th></tr></thead>
              <tbody>
                {lines.map((line) => (
                  <tr className="border-t border-rose-50" key={line.variantId}>
                    <td className="py-2">{line.name}<div className="text-xs text-rose-900/40">{line.barcode}</div></td>
                    <td>{line.size} · {line.color}</td>
                    <td>{line.qty}</td>
                    <td>{formatINR(line.price * line.qty)}</td>
                    <td><button className="icon-btn" type="button" onClick={() => setLines(lines.filter((item) => item.variantId !== line.variantId))}><Icon name="trash" size={14} /></button></td>
                  </tr>
                ))}
                {lines.length === 0 && <tr><td className="py-6 text-rose-900/50" colSpan={5}>Scan a gift to start the bill.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <form className="card h-fit p-4" onSubmit={saveBill}>
          <h2 className="font-semibold">Customer and bill</h2>
          <label className="field mt-3">Customer<input className="input" value={customer} placeholder="Walk-in customer" onChange={(event) => setCustomer(event.target.value)} /></label>
          <label className="field mt-3">Phone<input className="input" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label className="field mt-3">Note<textarea className="input" rows={2} value={note} onChange={(event) => setNote(event.target.value)} /></label>
          <label className="field mt-3">Payment
            <select className="input" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
            </select>
          </label>
          <div className="mt-4 space-y-2 rounded-2xl bg-rose-50 p-3 text-sm">
            <div className="flex justify-between"><span>Actual amount</span><strong>{formatINR(total)}</strong></div>
            <label className="field">Given price
              <input className="input" type="number" min="0" value={givenTouched ? givenPrice : total || ''} onChange={(event) => { setGivenTouched(true); setGivenPrice(event.target.value); }} />
            </label>
            <p className="text-xs text-rose-900/60">The given price starts as the actual amount. Change it if the customer pays less.</p>
            <div className="flex justify-between"><span>Reduced amount</span><strong>{formatINR(reduced)}</strong></div>
            <div className="flex justify-between text-lg font-bold"><span>Amount to collect</span><span>{formatINR(givenValue)}</span></div>
          </div>
          <BusyButton busy={busy} className="btn mt-4 w-full" type="submit" disabled={!lines.length}>{busy ? 'Saving…' : 'Save offline bill'}</BusyButton>
          {bill && <p className="mt-3 text-sm text-emerald-700">{bill.id} · {bill.customer} · given {formatINR(bill.givenPrice || bill.total)} · reduced {formatINR(bill.discount || 0)}</p>}
        </form>
      </div>
    </AdminLayout>
  );
}

export function OfflineBillsPage() {
  const page = usePagedList({ path: '/admin/bills', role: 'admin', limit: TABLE_PAGE_SIZE, pick: 'bills' });
  const offlineBills = page.items;
  function printBill(current) {
    const rows = current.items.map((item) => `<tr><td>${item.name}<br><small>${item.size} · ${item.color} · ${item.barcode}</small></td><td class="right">${item.qty}</td><td class="right">${formatINR(item.price * item.qty)}</td></tr>`).join('');
    printHtml(current.id, `<h1>SRK Vibes</h1><p>Offline bill ${current.id}</p><p>${current.customer}<br>${current.date}</p><p>Payment: ${current.paymentMethod || 'Cash'}</p><table>${rows}<tr><td>Actual amount</td><td></td><td class="right">${formatINR(current.subtotal || current.total)}</td></tr><tr><td>Given price</td><td></td><td class="right">${formatINR(current.givenPrice || current.total)}</td></tr><tr><td>Reduced amount</td><td></td><td class="right">${formatINR(current.discount || 0)}</td></tr><tr><td>Total</td><td></td><td class="right">${formatINR(current.total)}</td></tr></table>`);
  }
  return (
    <AdminLayout title="Offline bills">
      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Counter sales</h2><Link className="btn btn-sm" to="/admin/offline-bill">New bill</Link></div>
        {offlineBills.length === 0 && <p className="text-sm text-rose-900/60">No offline bills yet.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-rose-900/50"><tr><th className="py-2">Bill</th><th>Customer</th><th>Items</th><th>Payment</th><th>Actual</th><th>Given</th><th>Reduced</th><th></th></tr></thead>
            <tbody>
              {page.items.map((bill) => (
                <tr className="border-t border-rose-50" key={bill.id}>
                  <td className="py-2">{bill.id}<div className="text-xs text-rose-900/40">{bill.date}{bill.customOrder ? ` · ${bill.customOrder}` : ''}</div></td>
                  <td>{bill.customer}</td>
                  <td>{bill.items.map((item) => `${item.name} (${item.size})`).join(', ')}</td>
                  <td>{bill.paymentMethod || 'Cash'}</td>
                  <td>{formatINR(bill.subtotal || bill.total)}</td>
                  <td>{formatINR(bill.givenPrice || bill.total)}</td>
                  <td>{formatINR(bill.discount || 0)}</td>
                  <td><button className="btn-ghost btn-sm" type="button" onClick={() => printBill(bill)}>Print</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <InfiniteStatus {...page} />
      </section>
    </AdminLayout>
  );
}

export function ReportsPage() {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    api('/admin/summary', { role: 'admin' }).then(setSummary).catch(() => setSummary({ revenue: 0, orders: 0, customers: 0, inStock: 0 }));
  }, []);
  return (
    <AdminLayout title="Reports">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="card p-4"><p className="text-sm text-rose-900/50">Sales</p><strong className="text-2xl">{summary ? formatINR(summary.revenue) : '—'}</strong></article>
        <article className="card p-4"><p className="text-sm text-rose-900/50">Orders</p><strong className="text-2xl">{summary?.orders ?? '—'}</strong></article>
        <article className="card p-4"><p className="text-sm text-rose-900/50">Customers</p><strong className="text-2xl">{summary?.customers ?? '—'}</strong></article>
        <article className="card p-4"><p className="text-sm text-rose-900/50">In stock products</p><strong className="text-2xl">{summary?.inStock ?? '—'}</strong></article>
      </div>
      <section className="card p-4"><SalesChart /></section>
    </AdminLayout>
  );
}

export function SettingsPage() {
  const { settings, updateSettings, showPrices, setShowPrices, admin, branches, saveBranch, saveBranchPayment } = useStore();
  const toast = useToast();
  const ownBranch = (branches || []).find((item) => item.id === (admin?.role === 'superadmin' ? 'srkvibes' : admin?.branch));
  const [branchName, setBranchName] = useState(ownBranch?.name || '');
  const [branchLogo, setBranchLogo] = useState(null);
  const [branchSaved, setBranchSaved] = useState('');
  const [form, setForm] = useState(settings);
  const [payForm, setPayForm] = useState({ upiId: ownBranch?.upiId || settings.upiId || '', upiName: ownBranch?.upiName || settings.upiName || '' });
  const [qrFile, setQrFile] = useState(null);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => {
    setBranchName(ownBranch?.name || '');
    setPayForm({ upiId: ownBranch?.upiId || settings.upiId || '', upiName: ownBranch?.upiName || settings.upiName || '' });
  }, [ownBranch?.name, ownBranch?.upiId, ownBranch?.upiName, settings.upiId, settings.upiName]);
  if (admin?.role !== 'superadmin') {
    return (
      <AdminLayout title="Branch">
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <form className="card p-4" onSubmit={async (event) => {
            event.preventDefault();
            setBusy('branch');
            try {
              await saveBranch({ id: admin.branch, name: branchName }, branchLogo);
              setBranchSaved('Branch name and logo saved.');
              toast.success('Branch name and logo saved.');
            } catch (error) {
              setBranchSaved(error.message);
              toast.error(error.message);
            } finally {
              setBusy('');
            }
          }}>
            <h2 className="mb-3 font-semibold">This branch</h2>
            <label className="field">Branch name<input className="input" value={branchName} onChange={(event) => setBranchName(event.target.value)} /></label>
            <label className="field mt-3">Logo<input className="input" type="file" accept="image/*" onChange={(event) => setBranchLogo(event.target.files?.[0] || null)} /></label>
            {ownBranch?.logo && <img className="mt-3 h-16 w-16 rounded-2xl object-cover" src={ownBranch.logo} alt="" />}
            <BusyButton busy={busy === 'branch'} className="btn mt-3" type="submit">{busy === 'branch' ? 'Saving…' : 'Save branch'}</BusyButton>
            {branchSaved && <p className="mt-2 text-sm text-emerald-700">{branchSaved}</p>}
          </form>
          <form className="card p-4" onSubmit={async (event) => {
            event.preventDefault();
            setBusy('pay');
            try {
              await saveBranchPayment({ branch: admin.branch, upiId: payForm.upiId, upiName: payForm.upiName }, qrFile);
              setQrFile(null);
              setBranchSaved('Payment QR saved. Checkout for this branch uses this UPI ID.');
              toast.success('Payment QR saved. Checkout for this branch uses this UPI ID.');
            } catch (error) {
              setBranchSaved(error.message);
              toast.error(error.message);
            } finally {
              setBusy('');
            }
          }}>
            <h2 className="mb-3 font-semibold">UPI payment</h2>
            <label className="field">UPI ID<input className="input" placeholder="name@okbank" value={payForm.upiId} onChange={(event) => setPayForm({ ...payForm, upiId: event.target.value.trim() })} /></label>
            <label className="field mt-3">Name on the payment<input className="input" value={payForm.upiName} onChange={(event) => setPayForm({ ...payForm, upiName: event.target.value })} /></label>
            <label className="field mt-3">Spare QR image<input className="input" type="file" accept="image/*" onChange={(event) => setQrFile(event.target.files?.[0] || null)} /></label>
            {ownBranch?.paymentQrUrl && <img className="mt-3 h-24 w-24 rounded-2xl border border-rose-100 object-contain" src={ownBranch.paymentQrUrl} alt="Branch payment QR" />}
            <BusyButton busy={busy === 'pay'} className="btn mt-3" type="submit">{busy === 'pay' ? 'Saving…' : 'Save payment'}</BusyButton>
          </form>
        </div>
      </AdminLayout>
    );
  }
  return (
    <AdminLayout title="Settings">
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <form className="card p-4" onSubmit={async (event) => {
          event.preventDefault();
          setBusy('settings');
          try {
            await updateSettings(form);
            setSaved('Settings saved.');
            toast.success('Settings saved.');
          } catch (error) {
            toast.error(error.message);
          } finally {
            setBusy('');
          }
        }}>
          <h2 className="mb-3 font-semibold">Shop details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="field">Website name<input className="input" value={form.websiteName || ''} onChange={(event) => setForm({ ...form, websiteName: event.target.value })} /></label>
            <label className="field">Email<input className="input" value={form.email || ''} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label className="field">Phone<input className="input" value={form.phone || ''} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
            <label className="field">WhatsApp<input className="input" value={form.whatsapp || ''} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} /></label>
            <label className="field sm:col-span-2">Address<input className="input" value={form.address || ''} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">Show prices to customers</span>
            <button className={`h-7 w-12 rounded-full ${showPrices ? 'bg-emerald-500' : 'bg-rose-200'}`} type="button" onClick={async () => {
              setBusy('prices');
              try {
                await setShowPrices(!showPrices);
                toast.success(showPrices ? 'Prices hidden from customers.' : 'Prices shown to customers.');
              } catch (error) {
                toast.error(error.message);
              } finally {
                setBusy('');
              }
            }} aria-label="Toggle prices"><span className={`block h-5 w-5 rounded-full bg-white transition ${showPrices ? 'translate-x-6' : 'translate-x-1'}`} /></button>
          </div>
          <BusyButton busy={busy === 'settings'} className="btn mt-3" type="submit">{busy === 'settings' ? 'Saving…' : 'Save settings'}</BusyButton>
        </form>
        <form className="card p-4" onSubmit={async (event) => {
          event.preventDefault();
          setBusy('superpay');
          try {
            await updateSettings(form);
            await saveBranchPayment({ branch: 'srkvibes', upiId: form.upiId, upiName: form.upiName }, qrFile);
            if (qrFile) setQrFile(null);
            setSaved('Payment settings saved.');
            toast.success('Payment settings saved.');
          } catch (error) {
            toast.error(error.message);
          } finally {
            setBusy('');
          }
        }}>
          <h2 className="mb-3 font-semibold">UPI payment</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="field">UPI ID<input className="input" placeholder="name@okbank" value={form.upiId || ''} onChange={(event) => setForm({ ...form, upiId: event.target.value.trim() })} /></label>
            <label className="field">Name on the payment<input className="input" placeholder="SRK Vibes" value={form.upiName || ''} onChange={(event) => setForm({ ...form, upiName: event.target.value })} /></label>
          </div>
          <p className="mt-2 text-sm text-rose-900/60">Each checkout QR opens PhonePe or GPay with that order’s amount filled in.</p>
          <div className="mt-3 flex items-center gap-3">
            {settings.paymentQrUrl ? <img className="h-24 w-24 shrink-0 rounded-2xl border border-rose-100 object-contain" src={settings.paymentQrUrl} alt="Spare payment QR" /> : <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl border border-dashed border-rose-200 text-center text-[11px] text-rose-900/40">Spare QR</div>}
            <div className="min-w-0 flex-1">
              <label className="field">Spare QR image<input className="input" type="file" accept="image/*" onChange={(event) => setQrFile(event.target.files?.[0] || null)} /></label>
              <BusyButton busy={busy === 'superpay'} className="btn mt-2" type="submit">{busy === 'superpay' ? 'Saving…' : 'Save payment'}</BusyButton>
            </div>
          </div>
        </form>
      </div>
      {saved && <p className="text-sm text-emerald-700">{saved}</p>}
    </AdminLayout>
  );
}

export function BranchesPage() {
  const { branches, saveBranch, admin } = useStore();
  const toast = useToast();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logo, setLogo] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const page = useInfinite(branches || []);
  if (admin?.role !== 'superadmin') return <AdminLayout title="Branches"><p className="card p-4">Only the super admin can add branches.</p></AdminLayout>;
  return (
    <AdminLayout title="Branches">
      <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
          await saveBranch({ name, slug }, logo);
          const text = `${name} is ready at /${slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.`;
          setName('');
          setSlug('');
          setLogo(null);
          setMessage(text);
          toast.success(text);
        } catch (error) {
          setMessage(error.message);
          toast.error(error.message);
        } finally {
          setBusy(false);
        }
      }}>
        <h2 className="font-semibold md:col-span-2">Add a branch</h2>
        <label className="field">Branch name<input className="input" required value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="field">Link<input className="input" placeholder="karthikeya" value={slug} onChange={(event) => setSlug(event.target.value)} /></label>
        <label className="field md:col-span-2">Logo<input className="input" type="file" accept="image/*" required onChange={(event) => setLogo(event.target.files?.[0] || null)} /></label>
        <BusyButton busy={busy} className="btn" type="submit">{busy ? 'Saving…' : 'Save branch'}</BusyButton>
        {message && <p className="text-sm text-emerald-700 md:col-span-2">{message}</p>}
      </form>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {page.visible.map((branch) => (
          <article className="card flex items-center gap-3 p-3" key={branch.id}>
            {branch.logo ? <img className="h-14 w-14 rounded-2xl object-cover" src={branch.logo} alt="" /> : <span className="grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-xs">Logo</span>}
            <div>
              <strong>{branch.name}</strong>
              <p className="text-sm text-rose-900/60">/{branch.id}</p>
            </div>
          </article>
        ))}
      </div>
      <InfiniteStatus {...page} />
    </AdminLayout>
  );
}

export function BranchAdminsPage() {
  const { createBranchAdmin, listBranchAdmins, admin } = useStore();
  const toast = useToast();
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', branchName: '', slug: '' });
  const [logo, setLogo] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const page = useInfinite(admins);
  useEffect(() => {
    if (admin?.role === 'superadmin') listBranchAdmins().then(setAdmins).catch((error) => setMessage(error.message));
  }, [admin?.role, listBranchAdmins]);
  if (admin?.role !== 'superadmin') return <AdminLayout title="Branch admins"><p className="card p-4">Only the super admin can create branch admins.</p></AdminLayout>;
  return (
    <AdminLayout title="Branch admins">
      <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
          if (!logo) {
            setMessage('Upload the branch logo.');
            toast.error('Upload the branch logo.');
            return;
          }
          const created = await createBranchAdmin(form, logo);
          setAdmins(await listBranchAdmins());
          const text = `${form.name} can sign in at /admin/login. The branch opens at /${created.branch?.id || form.slug}.`;
          setForm({ name: '', email: '', password: '', branchName: '', slug: '' });
          setLogo(null);
          setMessage(text);
          toast.success(text);
        } catch (error) {
          setMessage(error.message);
          toast.error(error.message);
        } finally {
          setBusy(false);
        }
      }}>
        <h2 className="font-semibold md:col-span-2">Create a branch admin</h2>
        <label className="field">Name<input className="input" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label className="field">Email<input className="input" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label className="field">Password<input className="input" type="password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
        <label className="field">Branch name<input className="input" required value={form.branchName} onChange={(event) => setForm({ ...form, branchName: event.target.value })} /></label>
        <label className="field">Branch link<input className="input" placeholder="karthikeya" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} /></label>
        <label className="field md:col-span-2">Branch logo<input className="input" type="file" accept="image/*" required onChange={(event) => setLogo(event.target.files?.[0] || null)} /></label>
        <BusyButton busy={busy} className="btn" type="submit">{busy ? 'Creating…' : 'Create admin'}</BusyButton>
        {message && <p className="text-sm text-emerald-700 md:col-span-2">{message}</p>}
      </form>
      <div className="card overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="text-rose-900/50"><tr><th className="py-2">Name</th><th>Email</th><th>Role</th><th>Branch</th></tr></thead>
          <tbody>
            {page.visible.map((item) => (
              <tr className="border-t border-rose-50" key={item.id}>
                <td className="py-2">{item.name}</td>
                <td>{item.email}</td>
                <td>{item.role === 'superadmin' ? 'Super admin' : item.role === 'assistant' ? 'Assistant super admin' : 'Branch admin'}</td>
                <td>{item.branch || 'All branches'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <InfiniteStatus {...page} />
      </div>
    </AdminLayout>
  );
}

export function PortfolioAdminPage() {
  const { admin, branches, savePortfolio, deletePortfolio } = useStore();
  const toast = useToast();
  const superAdmin = admin?.role === 'superadmin' || admin?.role === 'assistant';
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [branch, setBranch] = useState(superAdmin ? (branches[0]?.id || 'srkvibes') : (admin?.branch || ''));
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState('');
  const page = usePagedList({ path: '/admin/portfolios', role: 'admin', limit: PAGE_SIZE, pick: 'portfolios' });

  return (
    <AdminLayout title="Portfolio">
      <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
          if (!file) {
            setMessage('Upload a portfolio photo.');
            toast.error('Upload a portfolio photo.');
            return;
          }
          await savePortfolio({ title, caption, branch: superAdmin ? branch : admin.branch }, file);
          setTitle('');
          setCaption('');
          setFile(null);
          setMessage('Portfolio photo saved.');
          toast.success('Portfolio photo saved.');
          page.reload();
        } catch (error) {
          setMessage(error.message);
          toast.error(error.message);
        } finally {
          setBusy(false);
        }
      }}>
        <h2 className="font-semibold md:col-span-2">Add a portfolio photo</h2>
        <label className="field">Title<input className="input" required value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        {superAdmin ? (
          <label className="field">Branch
            <select className="input" value={branch} onChange={(event) => setBranch(event.target.value)}>
              {(branches || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        ) : <p className="self-end text-sm text-rose-900/60">This photo is saved for your branch.</p>}
        <label className="field md:col-span-2">Caption<input className="input" value={caption} onChange={(event) => setCaption(event.target.value)} /></label>
        <label className="field md:col-span-2">Photo<input className="input" type="file" accept="image/*" required onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
        <BusyButton busy={busy} className="btn" type="submit">{busy ? 'Saving…' : 'Save portfolio'}</BusyButton>
        {message && <p className={`text-sm md:col-span-2 ${/saved/i.test(message) ? 'text-emerald-700' : 'text-amber-800'}`}>{message}</p>}
      </form>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {page.items.map((item) => (
          <article className="card overflow-hidden" key={item.id}>
            <img className="h-40 w-full object-cover" src={item.image} alt={item.title} />
            <div className="p-3">
              <strong>{item.title}</strong>
              <p className="text-sm text-rose-900/60">{item.caption}</p>
              <p className="text-xs text-maroon">{(branches || []).find((entry) => entry.id === item.branch)?.name || item.branch}</p>
              <BusyButton busy={busyId === item.id} className="btn-ghost btn-sm mt-2" type="button" onClick={async () => {
                setBusyId(item.id);
                try {
                  await deletePortfolio(item.id);
                  toast.success('Portfolio photo deleted.');
                  page.reload();
                } catch (error) {
                  toast.error(error.message);
                } finally {
                  setBusyId('');
                }
              }}>Delete</BusyButton>
            </div>
          </article>
        ))}
      </div>
      <InfiniteStatus {...page} />
    </AdminLayout>
  );
}

function isoDate(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function dayLabel(value) {
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function CustomProductsPage() {
  const { admin, branches, categories, saveCustomOrder, updateCustomOrder } = useStore();
  const toast = useToast();
  const wide = admin?.role === 'superadmin' || admin?.role === 'assistant';
  const today = isoDate();
  const [selected, setSelected] = useState('all');
  const [adding, setAdding] = useState(false);
  const [sample, setSample] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [collectMethods, setCollectMethods] = useState({});
  const [form, setForm] = useState({
    customer: '',
    phone: '',
    itemName: '',
    category: categories[0]?.id || '',
    details: '',
    total: '',
    advance: '',
    dueDate: today,
    branch: wide ? 'srkvibes' : (admin?.branch || ''),
    note: '',
    paymentMethod: 'Cash',
  });
  useEffect(() => {
    if (!form.category && categories[0]?.id) setForm((current) => ({ ...current, category: categories[0].id }));
  }, [categories, form.category]);
  const remaining = Math.max(0, Number(form.total || 0) - Number(form.advance || 0));
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    return isoDate(date);
  });
  const listParams = useMemo(() => ({ date: selected === 'all' ? '' : selected }), [selected]);
  const page = usePagedList({ path: '/admin/custom-orders', role: 'admin', params: listParams, limit: TABLE_PAGE_SIZE, pick: 'orders' });
  const customDates = page.extra.dates || [];
  const extraDates = customDates.map((item) => item.date).filter((date) => date && !days.includes(date));

  async function submit(event) {
    event.preventDefault();
    if (!form.category) {
      toast.error('Choose a category for this custom item.');
      return;
    }
    setBusy(true);
    try {
      const order = await saveCustomOrder({ ...form, total: Number(form.total), advance: Number(form.advance) }, sample);
      setSample(null);
      setForm({ ...form, customer: '', phone: '', itemName: '', details: '', total: '', advance: '', note: '', paymentMethod: 'Cash' });
      setSelected(order.dueDate);
      setAdding(false);
      page.reload();
      toast.success(`${order.id} booked. Advance ${formatINR(order.advance)} saved. Remaining ${formatINR(order.remaining)}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function mark(order, status) {
    setBusyId(`${order.id}-${status}`);
    try {
      await updateCustomOrder(order.id, { status, paymentMethod: collectMethods[order.id] || 'Cash' });
      page.reload();
      toast.success(status === 'Ready' ? `${order.id} is ready to give.` : `${order.id} given to ${order.customer}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <AdminLayout title="Custom products">
      <section className="overflow-hidden rounded-[1.6rem] bg-gradient-to-r from-maroon to-maroon-deep p-5 text-white shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-100">Made to order</p>
            <h2 className="mt-1 font-display text-3xl">Custom products</h2>
            <p className="mt-1 text-sm text-rose-100">{page.total} booked item{page.total === 1 ? '' : 's'}</p>
          </div>
          <button className="btn bg-white text-maroon hover:bg-rose-50" type="button" onClick={() => setAdding((value) => !value)}>
            <Icon name="plus" size={14} /> {adding ? 'Close form' : 'Add custom product'}
          </button>
        </div>
      </section>
      {adding && (
        <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={submit}>
          <div className="md:col-span-2">
            <h2 className="font-semibold">Book a custom item</h2>
            <p className="mt-1 text-sm text-rose-900/60">Take the advance now, keep the remaining amount, and give the item on the chosen date.</p>
          </div>
          <label className="field">Customer name<input className="input" required value={form.customer} onChange={(event) => setForm({ ...form, customer: event.target.value })} /></label>
          <label className="field">Phone<input className="input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
          <label className="field">Custom item<input className="input" required placeholder="Photo frame, name plate..." value={form.itemName} onChange={(event) => setForm({ ...form, itemName: event.target.value })} /></label>
          <label className="field">Category
            <select className="input" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              <option value="">Choose category</option>
              {(categories || []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="field">Give on this date<input className="input" type="date" required value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
          <label className="field">Sample image, optional<input className="input" type="file" accept="image/*" onChange={(event) => setSample(event.target.files?.[0] || null)} /></label>
          {wide && (
            <label className="field">Branch
              <select className="input" value={form.branch} onChange={(event) => setForm({ ...form, branch: event.target.value })}>
                {(branches || []).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
              </select>
            </label>
          )}
          <label className="field">Full amount<input className="input" type="number" min="1" required value={form.total} onChange={(event) => setForm({ ...form, total: event.target.value })} /></label>
          <label className="field">Advance paid now<input className="input" type="number" min="0" required value={form.advance} onChange={(event) => setForm({ ...form, advance: event.target.value })} /></label>
          <label className="field">Payment
            <select className="input" value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
            </select>
          </label>
          <div className="rounded-2xl bg-rose-50 p-3 text-sm md:col-span-2">
            <div className="flex justify-between"><span>Remaining amount</span><strong>{formatINR(remaining)}</strong></div>
          </div>
          <label className="field md:col-span-2">Details<textarea className="input" rows={2} placeholder="Size, photo, colour, message on the frame" value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} /></label>
          <label className="field md:col-span-2">Note<input className="input" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></label>
          <BusyButton busy={busy} className="btn" type="submit">{busy ? 'Saving…' : 'Save custom order'}</BusyButton>
        </form>
      )}
      <section className="card p-4">
        <h2 className="font-semibold">Available custom products</h2>
        <p className="mt-1 text-sm text-rose-900/60">Pick a date to see who is coming to collect a custom item.</p>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <button className={`shrink-0 rounded-2xl border px-3 py-2 text-sm ${selected === 'all' ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100'}`} type="button" onClick={() => setSelected('all')}>All dates</button>
          {[...days, ...extraDates].map((date) => {
            const count = (customDates || []).find((item) => item.date === date)?.open || 0;
            return (
              <button key={date} className={`shrink-0 rounded-2xl border px-3 py-2 text-left text-sm ${selected === date ? 'border-maroon bg-maroon text-white' : 'border-rose-100'}`} type="button" onClick={() => setSelected(date)}>
                <div>{date === today ? 'Today' : dayLabel(date)}</div>
                <div className={`text-xs ${selected === date ? 'text-rose-100' : 'text-rose-900/50'}`}>{count} to give</div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 grid gap-3">
          {page.items.length === 0 && <p className="text-sm text-rose-900/60">{selected === 'all' ? 'No custom products booked yet.' : 'No custom orders for this date.'}</p>}
          {page.items.map((order) => (
            <article className="rounded-2xl border border-rose-100 p-3" key={order.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex gap-3">
                  {order.image && <img className="h-16 w-16 rounded-xl object-cover" src={order.image} alt="" />}
                  <div>
                    <strong>{order.itemName}</strong>
                    <p className="text-sm text-rose-900/60">{(categories || []).find((item) => item.id === order.category)?.name || order.category || 'Custom'}</p>
                    <p className="text-sm text-rose-900/60">{order.customer} · {order.phone || 'No phone'} · {dayLabel(order.dueDate)}</p>
                    <p className="text-sm text-rose-900/60">{order.details}</p>
                  </div>
                </div>
                <Badge tone={order.status === 'Delivered' ? 'ok' : order.status === 'Ready' ? 'info' : 'wait'}>{order.status}</Badge>
              </div>
              <div className="mt-2 grid gap-1 text-sm sm:grid-cols-3">
                <span>Full {formatINR(order.total)}</span>
                <span>Advance {formatINR(order.advance)}</span>
                <span>Remaining {formatINR(order.remaining)}</span>
              </div>
              {order.status !== 'Delivered' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {order.status === 'Booked' && <BusyButton busy={busyId === `${order.id}-Ready`} className="btn-ghost btn-sm" type="button" onClick={() => mark(order, 'Ready')}>Mark ready</BusyButton>}
                  <select className="input w-28" aria-label={`Payment for ${order.id}`} value={collectMethods[order.id] || 'Cash'} onChange={(event) => setCollectMethods((current) => ({ ...current, [order.id]: event.target.value }))}>
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                  </select>
                  <BusyButton busy={busyId === `${order.id}-Delivered`} className="btn btn-sm" type="button" onClick={() => mark(order, 'Delivered')}>Give item and collect remaining</BusyButton>
                </div>
              )}
            </article>
          ))}
        </div>
        <InfiniteStatus {...page} />
      </section>
    </AdminLayout>
  );
}

export function AssistantsPage() {
  const { admin, listAssistants, saveAssistant, deleteAssistant } = useStore();
  const toast = useToast();
  const [assistants, setAssistants] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', menus: ['dashboard', 'offline-bill', 'offline-bills', 'sales-bills', 'expenses', 'custom-products'], stockManage: false });
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const page = useInfinite(assistants);
  const menuChoices = ADMIN_MENUS.filter((item) => ASSISTANT_MENU_KEYS.includes(item.key));

  async function refresh() {
    const data = await listAssistants();
    setAssistants(data.assistants || []);
  }

  useEffect(() => {
    if (admin?.role !== 'superadmin') return undefined;
    let active = true;
    listAssistants().then((data) => { if (active) setAssistants(data.assistants || []); }).catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [admin?.role, listAssistants]);

  if (admin?.role !== 'superadmin') return <AdminLayout title="Assistants"><p className="card p-4">Only the super admin can add assistant super admins.</p></AdminLayout>;

  function toggleFormMenu(key) {
    const menus = form.menus.includes(key) ? form.menus.filter((item) => item !== key) : [...form.menus, key];
    setForm({ ...form, menus });
  }

  function toggleEditMenu(key) {
    const menus = editing.menus.includes(key) ? editing.menus.filter((item) => item !== key) : [...editing.menus, key];
    setEditing({ ...editing, menus });
  }

  return (
    <AdminLayout title="Assistants">
      <form className="card grid gap-3 p-4" onSubmit={async (event) => {
        event.preventDefault();
        setBusy('create');
        try {
          await saveAssistant(form);
          setForm({ name: '', email: '', password: '', menus: ['dashboard', 'offline-bill', 'offline-bills', 'sales-bills', 'expenses', 'custom-products'], stockManage: false });
          await refresh();
          setMessage('Assistant super admin created. They can sign in at /admin/login.');
          toast.success('Assistant super admin created. They can sign in at /admin/login.');
        } catch (error) {
          setMessage(error.message);
          toast.error(error.message);
        } finally {
          setBusy('');
        }
      }}>
        <h2 className="font-semibold">Add assistant super admin</h2>
        <p className="text-sm text-rose-900/60">Give a name, email, and password, then tick the menus this person can open. Stock manage can be turned on or off later.</p>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="field">Name<input className="input" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="field">Email<input className="input" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label className="field">Password<input className="input" type="password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Menus this assistant can use</p>
          <div className="flex flex-wrap gap-2">
            {menuChoices.map((item) => (
              <button key={item.key} className={`rounded-full border px-3 py-1 text-sm ${form.menus.includes(item.key) ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100'}`} type="button" onClick={() => toggleFormMenu(item.key)}>{item.label}</button>
            ))}
          </div>
        </div>
        <label className="flex items-center justify-between rounded-2xl bg-rose-50 px-3 py-2 text-sm font-semibold">
          Stock manage
          <button className={`h-7 w-12 rounded-full ${form.stockManage ? 'bg-emerald-500' : 'bg-rose-200'}`} type="button" onClick={() => setForm({ ...form, stockManage: !form.stockManage })} aria-label="Toggle stock manage"><span className={`block h-5 w-5 rounded-full bg-white transition ${form.stockManage ? 'translate-x-6' : 'translate-x-1'}`} /></button>
        </label>
        <BusyButton busy={busy === 'create'} className="btn w-fit" type="submit">{busy === 'create' ? 'Creating…' : 'Create assistant'}</BusyButton>
        {message && <p className="text-sm text-emerald-700">{message}</p>}
      </form>
      <div className="grid gap-3">
        {page.visible.map((item) => {
          const current = editing?.id === item.id ? editing : item;
          return (
            <article className="card p-4" key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <strong>{item.name}</strong>
                  <p className="text-sm text-rose-900/60">{item.email}</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn-ghost btn-sm" type="button" onClick={() => setEditing(editing?.id === item.id ? null : { ...item, password: '' })}>{editing?.id === item.id ? 'Close' : 'Update'}</button>
                  <BusyButton busy={busy === item.id} className="btn-ghost btn-sm" type="button" onClick={async () => {
                    if (!window.confirm(`Remove ${item.name}?`)) return;
                    setBusy(item.id);
                    try {
                      await deleteAssistant(item.id);
                      await refresh();
                      toast.success(`${item.name} removed.`);
                    } catch (error) {
                      toast.error(error.message);
                    } finally {
                      setBusy('');
                    }
                  }}>Delete</BusyButton>
                </div>
              </div>
              {editing?.id === item.id && (
                <div className="mt-3 grid gap-3">
                  <label className="field">Name<input className="input" value={current.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} /></label>
                  <label className="field">New password<input className="input" type="password" placeholder="Leave blank to keep the same password" value={editing.password || ''} onChange={(event) => setEditing({ ...editing, password: event.target.value })} /></label>
                  <div className="flex flex-wrap gap-2">
                    {menuChoices.map((menu) => (
                      <button key={menu.key} className={`rounded-full border px-3 py-1 text-sm ${current.menus.includes(menu.key) ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100'}`} type="button" onClick={() => toggleEditMenu(menu.key)}>{menu.label}</button>
                    ))}
                  </div>
                  <label className="flex items-center justify-between rounded-2xl bg-rose-50 px-3 py-2 text-sm font-semibold">
                    Stock manage
                    <button className={`h-7 w-12 rounded-full ${current.stockManage ? 'bg-emerald-500' : 'bg-rose-200'}`} type="button" onClick={() => setEditing({ ...editing, stockManage: !editing.stockManage })} aria-label="Toggle stock manage"><span className={`block h-5 w-5 rounded-full bg-white transition ${current.stockManage ? 'translate-x-6' : 'translate-x-1'}`} /></button>
                  </label>
                  <BusyButton busy={busy === `save-${item.id}`} className="btn w-fit" type="button" onClick={async () => {
                    setBusy(`save-${item.id}`);
                    try {
                      await saveAssistant({ name: editing.name, password: editing.password, menus: editing.menus, stockManage: editing.stockManage }, editing.id);
                      setEditing(null);
                      await refresh();
                      setMessage(`${item.name} updated.`);
                      toast.success(`${item.name} updated.`);
                    } catch (error) {
                      setMessage(error.message);
                      toast.error(error.message);
                    } finally {
                      setBusy('');
                    }
                  }}>{busy === `save-${item.id}` ? 'Saving…' : 'Save changes'}</BusyButton>
                </div>
              )}
              {editing?.id !== item.id && (
                <p className="mt-2 text-sm text-rose-900/60">Menus: {(item.menus || []).map((key) => ADMIN_MENUS.find((menu) => menu.key === key)?.label || key).join(', ') || 'None'} · Stock manage {item.stockManage ? 'on' : 'off'}</p>
              )}
            </article>
          );
        })}
      </div>
      <InfiniteStatus {...page} />
    </AdminLayout>
  );
}
