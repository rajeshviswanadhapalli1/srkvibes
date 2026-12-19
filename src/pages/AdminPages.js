import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import BarcodeSvg from '../components/BarcodeSvg';
import Icon from '../components/Icons';
import { categoryName, formatINR, nextBarcode, productStock } from '../data/catalog';
import { COLOR_LIBRARY, mergeSwatches } from '../data/colors';
import { useStore } from '../context/StoreContext';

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

function makeVariants({ sizes, colors, price, mrp, stock, existing, products }) {
  let cursor = Number(String(nextBarcode(products)).replace(/\D/g, ''));
  return sizes.flatMap((size) => colors.map((swatch) => {
    const found = (existing || []).find((variant) => variant.size === size && variant.color === swatch.color);
    if (found) return found;
    const barcode = `SRK${cursor}`;
    cursor += 1;
    return { id: barcode, barcode, size, color: swatch.color, hex: swatch.hex, price: Number(price) || 0, mrp: Number(mrp) || Number(price) || 0, stock: Number(stock) || 0 };
  }));
}

export function AdminLoginPage() {
  const { admin, adminLogin } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  if (admin) return <Navigate to="/admin" replace />;

  async function submit(event) {
    event.preventDefault();
    const result = await adminLogin(email, password);
    if (!result.ok) setError(result.message);
    else navigate('/admin');
  }

  return (
    <div className="grid min-h-screen place-items-center bg-blush px-4">
      <form className="card w-full max-w-md p-6 sm:p-8" onSubmit={submit}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon-soft">SRK Vibes</p>
        <h1 className="mt-2 font-display text-4xl">Admin login</h1>
        <p className="mt-2 text-sm text-rose-900/60">Super admin and branch admins both sign in here. Use the email and password saved for that account.</p>
        <label className="field mt-5">Email<input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label className="field mt-3">Password<input className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
        <button className="btn mt-5 w-full" type="submit">Enter dashboard</button>
        <p className="mt-4 text-xs text-rose-900/50">Super admin email: {ADMIN_EMAIL}. A branch admin uses the email created for that branch.</p>
      </form>
    </div>
  );
}

export function DashboardPage() {
  const { adminProducts: products, orders, customers, offlineBills } = useStore();
  const revenue = orders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
  const stats = [
    ['Products', products.length],
    ['Orders', orders.length],
    ['Customers', customers.length],
    ['Revenue', formatINR(revenue)],
  ];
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
                {orders.slice(0, 5).map((order) => (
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
      <p className="text-sm text-rose-900/50">{offlineBills.length} offline bill{offlineBills.length === 1 ? '' : 's'} saved. Stock falls when a bill or online order is confirmed.</p>
    </AdminLayout>
  );
}

export function ProductsAdminPage() {
  const { products: catalog, adminProducts: products, categories, branches, admin, saveProduct, deleteProduct } = useStore();
  const superAdmin = admin?.role === 'superadmin';
  const [params] = useSearchParams();
  const q = (params.get('q') || '').toLowerCase();
  const [editing, setEditing] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [filter, setFilter] = useState('all');
  const [formError, setFormError] = useState('');
  const visible = products.filter((product) => {
    const text = `${product.name} ${categoryName(product.category, categories)} ${(product.variants || []).map((variant) => variant.barcode).join(' ')}`.toLowerCase();
    return (!q || text.includes(q)) && (filter === 'all' || product.category === filter);
  });

  function openNew() {
    const category = categories[0];
    const draft = {
      id: '',
      name: '',
      category: category?.id || '',
      branch: superAdmin ? (branches[0]?.id || 'srkvibes') : (admin?.branch || ''),
      description: '',
      image: category?.image || '',
      selectedSizes: category?.sizes || [],
      selectedColors: (category?.colors || []).map((color) => color.color),
      price: 999,
      mrp: 1299,
      stock: 5,
      variants: [],
    };
    draft.variants = makeVariants({
      sizes: draft.selectedSizes,
      colors: category?.colors || [],
      price: draft.price,
      mrp: draft.mrp,
      stock: draft.stock,
      existing: [],
      products: catalog,
    });
    setImageFile(null);
    setFormError('');
    setEditing(draft);
  }

  function openEdit(product) {
    const category = categories.find((item) => item.id === product.category);
    const known = mergeSwatches(category?.colors || [], COLOR_LIBRARY);
    const extraColors = mergeSwatches(product.variants.filter((variant) => !known.some((swatch) => swatch.color.toLowerCase() === variant.color.toLowerCase())));
    setEditing({
      ...product,
      extraColors,
      selectedSizes: [...new Set(product.variants.map((variant) => variant.size))],
      selectedColors: [...new Set(product.variants.map((variant) => variant.color))],
      price: product.variants[0]?.price || 0,
      mrp: product.variants[0]?.mrp || 0,
      stock: 5,
    });
    setImageFile(null);
    setFormError('');
  }

  function categoryOf(draft) {
    return categories.find((category) => category.id === draft.category);
  }

  function rebuild(draft, overrides = {}) {
    const next = { ...draft, ...overrides };
    const category = categories.find((item) => item.id === next.category);
    const colors = mergeSwatches(category?.colors || [], next.extraColors || [], COLOR_LIBRARY)
      .filter((color) => next.selectedColors.includes(color.color));
    next.variants = makeVariants({
      sizes: next.selectedSizes,
      colors,
      price: next.price,
      mrp: next.mrp,
      stock: next.stock,
      existing: draft.variants,
      products: catalog,
    });
    return next;
  }

  async function save(event) {
    event.preventDefault();
    if (!editing.id && !imageFile) {
      setFormError('Upload a product image.');
      return;
    }
    try {
      const variants = editing.variants?.length ? editing.variants : rebuild(editing).variants;
      await saveProduct({ ...editing, variants }, imageFile);
      setEditing(null);
      setImageFile(null);
    } catch (error) {
      setFormError(error.message);
    }
  }

  return (
    <AdminLayout title="Products">
      <section className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">Manage products</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select className="input sm:w-48" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <button className="btn btn-sm" type="button" onClick={openNew}><Icon name="plus" size={14} /> Add product</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-rose-900/50"><tr><th className="py-2">Product</th><th>Branch</th><th>Category</th><th>Options</th><th>From</th><th>Stock</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {visible.map((product) => (
                <tr className="border-t border-rose-50" key={product.id}>
                  <td className="py-2"><div className="flex items-center gap-2">{product.image ? <img className="h-10 w-10 rounded-xl object-cover" src={product.image} alt="" /> : <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-[10px]">No img</span>}{product.name}</div></td>
                  <td>{(branches || []).find((item) => item.id === product.branch)?.name || product.branch}</td>
                  <td>{categoryName(product.category, categories)}</td>
                  <td>{product.variants.length}</td>
                  <td>{formatINR(Math.min(...product.variants.map((variant) => variant.price)))}</td>
                  <td>{productStock(product)}</td>
                  <td><Badge tone={productStock(product) === 0 ? 'bad' : 'ok'}>{productStock(product) === 0 ? 'Sold out' : 'Active'}</Badge></td>
                  <td className="space-x-2 text-right">
                    <button className="icon-btn inline-grid" type="button" aria-label="Edit" onClick={() => openEdit(product)}><Icon name="edit" size={14} /></button>
                    <button className="icon-btn inline-grid" type="button" aria-label="Delete" onClick={() => { if (window.confirm(`Remove ${product.name}?`)) deleteProduct(product.id); }}><Icon name="trash" size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 sm:place-items-center sm:p-4" onClick={() => setEditing(null)}>
          <form className="max-h-[100vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 sm:max-w-3xl sm:rounded-3xl" onClick={(event) => event.stopPropagation()} onSubmit={save}>
            <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-3xl">{editing.id ? 'Edit product' : 'Add product'}</h2><button className="icon-btn" type="button" onClick={() => setEditing(null)}><Icon name="close" /></button></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field sm:col-span-2">Name<input className="input" required value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} /></label>
              {superAdmin && (
                <label className="field sm:col-span-2">Branch
                  <select className="input" value={editing.branch || ''} onChange={(event) => setEditing({ ...editing, branch: event.target.value })}>
                    {(branches || []).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                  </select>
                </label>
              )}
              <label className="field">Category
                <select className="input" value={editing.category} onChange={(event) => {
                  const category = categories.find((item) => item.id === event.target.value);
                  setEditing(rebuild(editing, {
                    category: event.target.value,
                    selectedSizes: category?.sizes || [],
                    selectedColors: (category?.colors || []).map((color) => color.color),
                  }));
                }}>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
              <label className="field">Product image<input className="input" type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] || null)} /></label>
              <label className="field">New option price<input className="input" type="number" value={editing.price} onChange={(event) => setEditing({ ...editing, price: event.target.value })} /></label>
              <label className="field">New option MRP<input className="input" type="number" value={editing.mrp} onChange={(event) => setEditing({ ...editing, mrp: event.target.value })} /></label>
              <label className="field sm:col-span-2">Description<textarea className="input" rows={3} value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} /></label>
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-rose-900/50">{categoryOf(editing)?.sizeLabel || 'Sizes'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(categoryOf(editing)?.sizes || []).map((size) => (
                <button key={size} className={`rounded-full border px-3 py-1 text-sm ${editing.selectedSizes.includes(size) ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100'}`} type="button" onClick={() => {
                  const selectedSizes = editing.selectedSizes.includes(size) ? editing.selectedSizes.filter((item) => item !== size) : [...editing.selectedSizes, size];
                  setEditing(rebuild(editing, { selectedSizes }));
                }}>{size}</button>
              ))}
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-rose-900/50">Colours</p>
            <p className="mt-1 text-sm text-rose-900/60">Pick every colour this item comes in. Search the list or add a colour that is not shown.</p>
            <div className="mt-2">
              <ColorChoices
                swatches={mergeSwatches(categoryOf(editing)?.colors || [], editing.extraColors || [], editing.variants || [], COLOR_LIBRARY)}
                selected={editing.selectedColors}
                onToggle={(swatch) => {
                  const extraColors = swatch.custom
                    ? mergeSwatches(editing.extraColors || [], [swatch])
                    : (editing.extraColors || []);
                  const selectedColors = swatch.custom
                    ? [...new Set([...editing.selectedColors, swatch.color])]
                    : (editing.selectedColors.includes(swatch.color)
                      ? editing.selectedColors.filter((item) => item !== swatch.color)
                      : [...editing.selectedColors, swatch.color]);
                  setEditing(rebuild({ ...editing, extraColors }, { extraColors, selectedColors }));
                }}
              />
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-rose-900/50"><tr><th>Size</th><th>Colour</th><th>Price</th><th>Stock</th><th>Barcode</th></tr></thead>
                <tbody>
                  {editing.variants.map((variant, index) => (
                    <tr key={variant.barcode} className="border-t border-rose-50">
                      <td className="py-2">{variant.size}</td>
                      <td>{variant.color}</td>
                      <td><input className="input w-24" type="number" value={variant.price} onChange={(event) => {
                        const variants = editing.variants.map((item, itemIndex) => itemIndex === index ? { ...item, price: Number(event.target.value) } : item);
                        setEditing({ ...editing, variants });
                      }} /></td>
                      <td><input className="input w-20" type="number" value={variant.stock} onChange={(event) => {
                        const variants = editing.variants.map((item, itemIndex) => itemIndex === index ? { ...item, stock: Number(event.target.value) } : item);
                        setEditing({ ...editing, variants });
                      }} /></td>
                      <td>{variant.barcode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {formError && <p className="mt-3 text-sm text-amber-800">{formError}</p>}
            <button className="btn mt-4" type="submit">Save product</button>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}

export function CategoriesPage() {
  const { categories, addCategory, admin } = useStore();
  const canEdit = admin?.role === 'superadmin';
  const [form, setForm] = useState({ id: '', name: '', sizeLabel: 'Size', sizes: '', colors: [], image: '' });
  const [imageFile, setImageFile] = useState(null);
  const [saved, setSaved] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (!form.id && !imageFile) {
      setSaved('Upload a category image.');
      return;
    }
    const sizes = form.sizes.split(',').map((item) => item.trim()).filter(Boolean);
    const colors = form.colors || [];
    if (!colors.length) {
      setSaved('Choose at least one colour.');
      return;
    }
    try {
      await addCategory({ id: form.id, name: form.name, sizeLabel: form.sizeLabel, sizes, colors }, imageFile);
      setSaved(`${form.name} saved. New products in this category use these sizes and colours.`);
      setForm({ id: '', name: '', sizeLabel: 'Size', sizes: '', colors: [], image: '' });
      setImageFile(null);
    } catch (error) {
      setSaved(error.message);
    }
  }

  return (
    <AdminLayout title="Categories">
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
      {canEdit ? <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={submit}>
        <h2 className="font-semibold md:col-span-2">Add or update a category</h2>
        <label className="field">Name<input className="input" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label className="field">Size label<input className="input" value={form.sizeLabel} onChange={(event) => setForm({ ...form, sizeLabel: event.target.value })} /></label>
        <label className="field md:col-span-2">Sizes, separated by commas<input className="input" placeholder="Small, Medium, Large" required value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} /></label>
        <div className="md:col-span-2">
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
        <label className="field md:col-span-2">Category image<input className="input" type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] || null)} /></label>
        <button className="btn w-full md:w-auto" type="submit">Save category</button>
        {saved && <p className="text-sm text-emerald-700 md:col-span-2">{saved}</p>}
      </form> : <p className="card p-4 text-sm text-rose-900/70">Categories are shared by every branch. Only the super admin can add or change them.</p>}
      <div className="grid grid-cols-2 gap-3">
        {categories.map((category) => (
          <button className="card overflow-hidden text-left" type="button" key={category.id} disabled={!canEdit} onClick={() => canEdit && setForm({
            id: category.id,
            name: category.name,
            sizeLabel: category.sizeLabel || 'Size',
            sizes: category.sizes.join(', '),
            colors: category.colors || [],
            image: category.image || '',
          })}>
            {category.image ? <img className="h-16 w-full object-cover" src={category.image} alt="" /> : <div className="grid h-16 place-items-center bg-rose-50 text-xs text-rose-900/40">No image yet</div>}
            <div className="p-3">
              <strong className="block">{category.name}</strong>
              <span className="text-xs text-rose-900/50">{category.sizes.length} sizes · {category.colors.length} colours</span>
            </div>
          </button>
        ))}
      </div>
      </div>
    </AdminLayout>
  );
}

export function OrdersPage() {
  const { orders, updateOrderStatus } = useStore();
  const [query, setQuery] = useState('');
  const [channel, setChannel] = useState('All');
  const visible = orders.filter((order) => `${order.id} ${order.customer}`.toLowerCase().includes(query.toLowerCase()) && (channel === 'All' || order.channel === channel));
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
              {visible.map((order) => (
                <tr className="border-t border-rose-50 align-top" key={order.id}>
                  <td className="py-2">{order.id}<div className="text-xs text-rose-900/40">{order.channel} · {order.date}</div></td>
                  <td>{order.branch || 'srkvibes'}</td>
                  <td>{order.customer}</td>
                  <td>{(order.items || []).map((item) => `${item.name} · ${item.size || ''} ${item.color || ''} × ${item.qty}`).join('; ') || '—'}</td>
                  <td>{formatINR(order.amount)}</td>
                  <td>
                    {order.paymentStatus === 'success' ? (
                      <select className="input" value={order.status === 'Pending' ? 'Paid' : order.status} onChange={(event) => updateOrderStatus(order.id, event.target.value)}>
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
      </section>
    </AdminLayout>
  );
}

export function CustomersPage() {
  const { customers } = useStore();
  const [query, setQuery] = useState('');
  const visible = customers.filter((customer) => `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <AdminLayout title="Customers">
      <section className="card p-4">
        <input className="input mb-3 max-w-sm" placeholder="Search customer" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-rose-900/50"><tr><th className="py-2">Name</th><th>Email</th><th>Phone</th><th>Orders</th></tr></thead>
            <tbody>{visible.map((customer) => <tr className="border-t border-rose-50" key={customer.id}><td className="py-2">{customer.name}</td><td>{customer.email}</td><td>{customer.phone}</td><td>{customer.orders}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}

export function PaymentsPage() {
  const { payments, settleQrPayment } = useStore();
  const [shopUtrs, setShopUtrs] = useState({});
  const [shopAmounts, setShopAmounts] = useState({});
  const [notice, setNotice] = useState(null);
  async function settle(orderId, received, utr, amount) {
    try {
      await settleQrPayment(orderId, received, utr, amount);
      setNotice({ ok: true, text: received ? `${orderId} is paid. The customer order now shows Paid.` : `${orderId} marked unpaid. Stock was not reduced.` });
    } catch (error) {
      setNotice({ ok: false, text: error.message });
    }
  }
  return (
    <AdminLayout title="Payments">
      <p className="mb-4 text-sm text-rose-900/60">Type the UTR and the amount you see in PhonePe or GPay. The order becomes Paid only when both match. A payment of ₹20 for a ₹59 order stays unpaid.</p>
      {notice && <p className={`mb-3 text-sm ${notice.ok ? 'text-emerald-700' : 'text-amber-800'}`}>{notice.text}</p>}
      <section className="card overflow-x-auto p-4">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="text-rose-900/50"><tr><th className="py-2">Date</th><th>Order</th><th>Amount</th><th>Method</th><th>Customer UTR</th><th>Status</th><th>UTR in your app</th></tr></thead>
          <tbody>{payments.map((payment, index) => (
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
                    <button className="btn shrink-0 px-3 py-1 text-xs" type="button" onClick={() => settle(payment.order, true, shopUtrs[payment.order], shopAmounts[payment.order])}>Match</button>
                    <button className="btn-ghost shrink-0 px-3 py-1 text-xs" type="button" onClick={() => settle(payment.order, false)}>Not received</button>
                  </div>
                )}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </AdminLayout>
  );
}

export function InventoryPage() {
  const { adminProducts: products, updateVariantStock } = useStore();
  const rows = products.flatMap((product) => product.variants.map((variant) => ({ product, variant })));
  return (
    <AdminLayout title="Inventory">
      <section className="card overflow-x-auto p-4">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-rose-900/50"><tr><th className="py-2">Product</th><th>Size</th><th>Colour</th><th>Barcode</th><th>Stock</th></tr></thead>
          <tbody>
            {rows.map(({ product, variant }) => (
              <tr className="border-t border-rose-50" key={variant.id}>
                <td className="py-2">{product.name}</td>
                <td>{variant.size}</td>
                <td>{variant.color}</td>
                <td>{variant.barcode}</td>
                <td><input className="input w-24" type="number" defaultValue={variant.stock} onBlur={(event) => updateVariantStock(product.id, variant.id, event.target.value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AdminLayout>
  );
}

export function SoldOutPage() {
  const { adminProducts: products, updateVariantStock } = useStore();
  const rows = products.flatMap((product) => product.variants.filter((variant) => variant.stock === 0).map((variant) => ({ product, variant })));
  return (
    <AdminLayout title="Sold out">
      <section className="card p-4">
        {rows.length === 0 && <p className="text-sm text-rose-900/60">Every size and colour still has stock.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <tbody>
              {rows.map(({ product, variant }) => (
                <tr className="border-t border-rose-50" key={variant.id}>
                  <td className="py-2">{product.name}</td>
                  <td>{variant.size} · {variant.color}</td>
                  <td>{variant.barcode}</td>
                  <td><button className="btn btn-sm" type="button" onClick={() => updateVariantStock(product.id, variant.id, 10)}>Restock 10</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}

export function BarcodesPage() {
  const { adminProducts: products } = useStore();
  const rows = products.flatMap((product) => product.variants.map((variant) => ({ product, variant })));
  return (
    <AdminLayout title="Barcodes">
      <section className="card print-area p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">One barcode for every size and colour</h2><button className="btn btn-sm no-print" type="button" onClick={() => window.print()}>Print sheet</button></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ product, variant }) => (
            <article className="rounded-2xl border border-dashed border-rose-200 p-3 text-center" key={variant.id} id={`label-${variant.id}`}>
              <strong>{product.name}</strong>
              <p className="text-xs text-rose-900/50">{variant.size} · {variant.color} · {formatINR(variant.price)}</p>
              <BarcodeSvg value={variant.barcode} />
            </article>
          ))}
        </div>
      </section>
    </AdminLayout>
  );
}

export function OfflineBillingPage() {
  const { adminProducts: products, findByBarcode, lookupBarcode, createOfflineBill } = useStore();
  const [code, setCode] = useState('');
  const [lines, setLines] = useState([]);
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [bill, setBill] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scannerRef = useRef(null);
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);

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

  async function addCode(raw) {
    const codeValue = String(raw || '').trim().replace(/[\r\n\t]/g, '');
    if (!codeValue) {
      setMessage('Scan or type a barcode.');
      return;
    }
    setBusy(true);
    try {
      const match = findByBarcode(codeValue) || await lookupBarcode(codeValue);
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
    } catch (error) {
      setMessage(error.message || `No item found for ${codeValue}.`);
    } finally {
      setBusy(false);
    }
  }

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
    setBusy(true);
    const result = await createOfflineBill({ customer, phone, items: lines.map((line) => ({ barcode: line.barcode, qty: line.qty })), note });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setBill(result.bill);
    setLines([]);
    setCustomer('');
    setPhone('');
    setMessage(`Offline bill ${result.bill.id} saved. Stock updated.`);
  }

  const hint = code ? products.flatMap((product) => (product.variants || []).map((variant) => ({ product, variant }))).find((row) => String(row.variant.barcode || '').toLowerCase().includes(code.toLowerCase())) : null;

  return (
    <AdminLayout title="Offline billing">
      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-4">
          <h2 className="font-semibold">Scan or enter barcode</h2>
          <input className="input mt-3 text-lg tracking-wider" autoFocus placeholder="Scan barcode and press Enter" value={code} onChange={(event) => setCode(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addCode(code); } }} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-sm" type="button" disabled={busy} onClick={() => addCode(code)}>{busy ? 'Adding...' : 'Add item'}</button>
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
          <div className="mt-4 flex justify-between text-lg font-bold"><span>Total</span><span>{formatINR(total)}</span></div>
          <button className="btn mt-4 w-full" type="submit" disabled={!lines.length || busy}>{busy ? 'Saving...' : 'Save offline bill'}</button>
          {bill && <p className="mt-3 text-sm text-emerald-700">{bill.id} · {bill.customer} · {formatINR(bill.total)}</p>}
        </form>
      </div>
    </AdminLayout>
  );
}

export function OfflineBillsPage() {
  const { offlineBills } = useStore();
  function printBill(current) {
    const rows = current.items.map((item) => `<tr><td>${item.name}<br><small>${item.size} · ${item.color} · ${item.barcode}</small></td><td class="right">${item.qty}</td><td class="right">${formatINR(item.price * item.qty)}</td></tr>`).join('');
    printHtml(current.id, `<h1>SRK Vibes</h1><p>Offline bill ${current.id}</p><p>${current.customer}<br>${current.date}</p><table>${rows}<tr><td>Total</td><td></td><td class="right">${formatINR(current.total)}</td></tr></table>`);
  }
  return (
    <AdminLayout title="Offline bills">
      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Counter sales</h2><Link className="btn btn-sm" to="/admin/offline-bill">New bill</Link></div>
        {offlineBills.length === 0 && <p className="text-sm text-rose-900/60">No offline bills yet.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-rose-900/50"><tr><th className="py-2">Bill</th><th>Customer</th><th>Items</th><th>Total</th><th></th></tr></thead>
            <tbody>
              {offlineBills.map((bill) => (
                <tr className="border-t border-rose-50" key={bill.id}>
                  <td className="py-2">{bill.id}<div className="text-xs text-rose-900/40">{bill.date}</div></td>
                  <td>{bill.customer}</td>
                  <td>{bill.items.map((item) => `${item.name} (${item.size})`).join(', ')}</td>
                  <td>{formatINR(bill.total)}</td>
                  <td><button className="btn-ghost btn-sm" type="button" onClick={() => printBill(bill)}>Print</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}

export function ReportsPage() {
  const { orders, adminProducts: products, customers } = useStore();
  const revenue = orders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
  return (
    <AdminLayout title="Reports">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="card p-4"><p className="text-sm text-rose-900/50">Sales</p><strong className="text-2xl">{formatINR(revenue)}</strong></article>
        <article className="card p-4"><p className="text-sm text-rose-900/50">Orders</p><strong className="text-2xl">{orders.length}</strong></article>
        <article className="card p-4"><p className="text-sm text-rose-900/50">Customers</p><strong className="text-2xl">{customers.length}</strong></article>
        <article className="card p-4"><p className="text-sm text-rose-900/50">In stock products</p><strong className="text-2xl">{products.filter((product) => productStock(product) > 0).length}</strong></article>
      </div>
      <section className="card p-4"><SalesChart /></section>
    </AdminLayout>
  );
}

export function SettingsPage() {
  const { settings, updateSettings, showPrices, setShowPrices, admin, branches, saveBranch, saveBranchPayment } = useStore();
  const ownBranch = (branches || []).find((item) => item.id === (admin?.role === 'superadmin' ? 'srkvibes' : admin?.branch));
  const [branchName, setBranchName] = useState(ownBranch?.name || '');
  const [branchLogo, setBranchLogo] = useState(null);
  const [branchSaved, setBranchSaved] = useState('');
  const [form, setForm] = useState(settings);
  const [payForm, setPayForm] = useState({ upiId: ownBranch?.upiId || settings.upiId || '', upiName: ownBranch?.upiName || settings.upiName || '' });
  const [qrFile, setQrFile] = useState(null);
  const [saved, setSaved] = useState('');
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
            try {
              await saveBranch({ id: admin.branch, name: branchName }, branchLogo);
              setBranchSaved('Branch name and logo saved.');
            } catch (error) {
              setBranchSaved(error.message);
            }
          }}>
            <h2 className="mb-3 font-semibold">This branch</h2>
            <label className="field">Branch name<input className="input" value={branchName} onChange={(event) => setBranchName(event.target.value)} /></label>
            <label className="field mt-3">Logo<input className="input" type="file" accept="image/*" onChange={(event) => setBranchLogo(event.target.files?.[0] || null)} /></label>
            {ownBranch?.logo && <img className="mt-3 h-16 w-16 rounded-2xl object-cover" src={ownBranch.logo} alt="" />}
            <button className="btn mt-3" type="submit">Save branch</button>
            {branchSaved && <p className="mt-2 text-sm text-emerald-700">{branchSaved}</p>}
          </form>
          <form className="card p-4" onSubmit={async (event) => {
            event.preventDefault();
            try {
              await saveBranchPayment({ branch: admin.branch, upiId: payForm.upiId, upiName: payForm.upiName }, qrFile);
              setQrFile(null);
              setBranchSaved('Payment QR saved. Checkout for this branch uses this UPI ID.');
            } catch (error) {
              setBranchSaved(error.message);
            }
          }}>
            <h2 className="mb-3 font-semibold">UPI payment</h2>
            <label className="field">UPI ID<input className="input" placeholder="name@okbank" value={payForm.upiId} onChange={(event) => setPayForm({ ...payForm, upiId: event.target.value.trim() })} /></label>
            <label className="field mt-3">Name on the payment<input className="input" value={payForm.upiName} onChange={(event) => setPayForm({ ...payForm, upiName: event.target.value })} /></label>
            <label className="field mt-3">Spare QR image<input className="input" type="file" accept="image/*" onChange={(event) => setQrFile(event.target.files?.[0] || null)} /></label>
            {ownBranch?.paymentQrUrl && <img className="mt-3 h-24 w-24 rounded-2xl border border-rose-100 object-contain" src={ownBranch.paymentQrUrl} alt="Branch payment QR" />}
            <button className="btn mt-3" type="submit">Save payment</button>
          </form>
        </div>
      </AdminLayout>
    );
  }
  return (
    <AdminLayout title="Settings">
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <form className="card p-4" onSubmit={async (event) => { event.preventDefault(); await updateSettings(form); setSaved('Settings saved.'); }}>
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
            <button className={`h-7 w-12 rounded-full ${showPrices ? 'bg-emerald-500' : 'bg-rose-200'}`} type="button" onClick={() => setShowPrices(!showPrices)} aria-label="Toggle prices"><span className={`block h-5 w-5 rounded-full bg-white transition ${showPrices ? 'translate-x-6' : 'translate-x-1'}`} /></button>
          </div>
          <button className="btn mt-3" type="submit">Save settings</button>
        </form>
        <form className="card p-4" onSubmit={async (event) => {
          event.preventDefault();
          await updateSettings(form);
          await saveBranchPayment({ branch: 'srkvibes', upiId: form.upiId, upiName: form.upiName }, qrFile);
          if (qrFile) setQrFile(null);
          setSaved('Payment settings saved.');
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
              <button className="btn mt-2" type="submit">Save payment</button>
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
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logo, setLogo] = useState(null);
  const [message, setMessage] = useState('');
  if (admin?.role !== 'superadmin') return <AdminLayout title="Branches"><p className="card p-4">Only the super admin can add branches.</p></AdminLayout>;
  return (
    <AdminLayout title="Branches">
      <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault();
        try {
          await saveBranch({ name, slug }, logo);
          setName('');
          setSlug('');
          setLogo(null);
          setMessage(`${name} is ready at /${slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.`);
        } catch (error) {
          setMessage(error.message);
        }
      }}>
        <h2 className="font-semibold md:col-span-2">Add a branch</h2>
        <label className="field">Branch name<input className="input" required value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="field">Link<input className="input" placeholder="karthikeya" value={slug} onChange={(event) => setSlug(event.target.value)} /></label>
        <label className="field md:col-span-2">Logo<input className="input" type="file" accept="image/*" required onChange={(event) => setLogo(event.target.files?.[0] || null)} /></label>
        <button className="btn" type="submit">Save branch</button>
        {message && <p className="text-sm text-emerald-700 md:col-span-2">{message}</p>}
      </form>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(branches || []).map((branch) => (
          <article className="card flex items-center gap-3 p-3" key={branch.id}>
            {branch.logo ? <img className="h-14 w-14 rounded-2xl object-cover" src={branch.logo} alt="" /> : <span className="grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-xs">Logo</span>}
            <div>
              <strong>{branch.name}</strong>
              <p className="text-sm text-rose-900/60">/{branch.id}</p>
            </div>
          </article>
        ))}
      </div>
    </AdminLayout>
  );
}

export function BranchAdminsPage() {
  const { createBranchAdmin, listBranchAdmins, admin } = useStore();
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', branchName: '', slug: '' });
  const [logo, setLogo] = useState(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (admin?.role === 'superadmin') listBranchAdmins().then(setAdmins).catch((error) => setMessage(error.message));
  }, [admin?.role, listBranchAdmins]);
  if (admin?.role !== 'superadmin') return <AdminLayout title="Branch admins"><p className="card p-4">Only the super admin can create branch admins.</p></AdminLayout>;
  return (
    <AdminLayout title="Branch admins">
      <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault();
        try {
          if (!logo) {
            setMessage('Upload the branch logo.');
            return;
          }
          const created = await createBranchAdmin(form, logo);
          setAdmins(await listBranchAdmins());
          setForm({ name: '', email: '', password: '', branchName: '', slug: '' });
          setLogo(null);
          setMessage(`${form.name} can sign in at /admin/login. The branch opens at /${created.branch?.id || form.slug}.`);
        } catch (error) {
          setMessage(error.message);
        }
      }}>
        <h2 className="font-semibold md:col-span-2">Create a branch admin</h2>
        <label className="field">Name<input className="input" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label className="field">Email<input className="input" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label className="field">Password<input className="input" type="password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
        <label className="field">Branch name<input className="input" required value={form.branchName} onChange={(event) => setForm({ ...form, branchName: event.target.value })} /></label>
        <label className="field">Branch link<input className="input" placeholder="karthikeya" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} /></label>
        <label className="field md:col-span-2">Branch logo<input className="input" type="file" accept="image/*" required onChange={(event) => setLogo(event.target.files?.[0] || null)} /></label>
        <button className="btn" type="submit">Create admin</button>
        {message && <p className="text-sm text-emerald-700 md:col-span-2">{message}</p>}
      </form>
      <div className="card overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="text-rose-900/50"><tr><th className="py-2">Name</th><th>Email</th><th>Role</th><th>Branch</th></tr></thead>
          <tbody>
            {admins.map((item) => (
              <tr className="border-t border-rose-50" key={item.id}>
                <td className="py-2">{item.name}</td>
                <td>{item.email}</td>
                <td>{item.role === 'superadmin' ? 'Super admin' : 'Branch admin'}</td>
                <td>{item.branch || 'All branches'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

export function PortfolioAdminPage() {
  const { admin, branches, portfolios, savePortfolio, deletePortfolio } = useStore();
  const superAdmin = admin?.role === 'superadmin';
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [branch, setBranch] = useState(superAdmin ? (branches[0]?.id || 'srkvibes') : (admin?.branch || ''));
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const visible = (portfolios || []).filter((item) => superAdmin || item.branch === admin?.branch);

  return (
    <AdminLayout title="Portfolio">
      <form className="card grid gap-3 p-4 md:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault();
        try {
          if (!file) {
            setMessage('Upload a portfolio photo.');
            return;
          }
          await savePortfolio({ title, caption, branch: superAdmin ? branch : admin.branch }, file);
          setTitle('');
          setCaption('');
          setFile(null);
          setMessage('Portfolio photo saved.');
        } catch (error) {
          setMessage(error.message);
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
        <button className="btn" type="submit">Save portfolio</button>
        {message && <p className={`text-sm md:col-span-2 ${/saved/i.test(message) ? 'text-emerald-700' : 'text-amber-800'}`}>{message}</p>}
      </form>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((item) => (
          <article className="card overflow-hidden" key={item.id}>
            <img className="h-40 w-full object-cover" src={item.image} alt={item.title} />
            <div className="p-3">
              <strong>{item.title}</strong>
              <p className="text-sm text-rose-900/60">{item.caption}</p>
              <p className="text-xs text-maroon">{(branches || []).find((entry) => entry.id === item.branch)?.name || item.branch}</p>
              <button className="btn-ghost btn-sm mt-2" type="button" onClick={() => deletePortfolio(item.id)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </AdminLayout>
  );
}
