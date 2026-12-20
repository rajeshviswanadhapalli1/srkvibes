import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import ZoomImage from '../components/ZoomImage';
import Icon from '../components/Icons';
import { BusyButton } from '../components/Busy';
import { InfiniteGrid, InfiniteStatus, PAGE_SIZE, usePagedList } from '../components/InfiniteScroll';
import { api } from '../store/api';
import { useToast } from '../components/Toast';
import { categoryName, colorsFor, formatINR, matchVariant, sizesOf } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { loginPath } from '../lib/paths';
import { rememberedBranch, shopPath, shopProduct, shopProducts } from '../lib/branch';

const PRICE_BANDS = [
  { id: '0-500', label: '₹0 – ₹500', min: 0, max: 500 },
  { id: '501-1000', label: '₹501 – ₹1000', min: 501, max: 1000 },
  { id: '1001-2000', label: '₹1001 – ₹2000', min: 1001, max: 2000 },
  { id: '2000+', label: 'Above ₹2000', min: 2001, max: Infinity },
];

export function ProductsPage() {
  const { categories, branches } = useStore();
  const { branchSlug } = useParams();
  const [params, setParams] = useSearchParams();
  const [bands, setBands] = useState([]);
  const [stockOn, setStockOn] = useState(true);
  const [stockOff, setStockOff] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const q = params.get('q') || '';
  const activeCategory = params.get('category') || '';
  const sort = params.get('sort') || 'popular';
  const branch = (branches || []).find((item) => item.id === branchSlug);
  const searching = Boolean(q.trim());
  const branchFilter = params.get('branch') || '';
  const filteredBranch = (branches || []).find((item) => item.id === branchFilter);
  const stock = stockOn && stockOff ? '' : stockOn ? 'in' : stockOff ? 'out' : 'none';
  const listParams = useMemo(() => ({
    q,
    category: activeCategory,
    sort,
    branch: branchSlug || (!searching ? branchFilter : ''),
    bands: bands.join(','),
    stock: stock === 'none' ? 'out' : stock,
  }), [q, activeCategory, sort, branchSlug, searching, branchFilter, bands, stock]);
  const page = usePagedList({ path: '/products', params: listParams, limit: PAGE_SIZE, pick: 'products', enabled: stock !== 'none' });
  const filtered = stock === 'none' ? [] : page.items;
  const visibleCategories = categories;

  const filterCount = (activeCategory ? 1 : 0) + (branchFilter ? 1 : 0) + bands.length + (stockOn ? 0 : 1) + (stockOff ? 0 : 1) + (sort !== 'popular' ? 1 : 0);

  function setQuery(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  return (
    <StoreLayout>
      <div className="page-wrap">
        <div className="mb-4">
          <h1 className="font-display text-3xl sm:text-4xl">{searching ? 'Search results' : (branch ? branch.name : (filteredBranch ? filteredBranch.name : 'All Products'))}</h1>
          <p className="text-rose-900/60">{searching ? (branch ? `Gifts from ${branch.name}` : 'Gifts from every branch. Open the branch link on a gift to shop that branch.') : (branch || filteredBranch ? 'Gifts from this branch' : 'Frames, toys, hampers and festive gifts from every branch')}</p>
        </div>
        {!branchSlug && !searching && (
          <div className="mb-5 flex flex-wrap gap-2">
            <button className={`rounded-full px-4 py-2 text-sm font-semibold ${!branchFilter ? 'bg-maroon text-white' : 'bg-white text-maroon shadow-card'}`} type="button" onClick={() => setQuery('branch', '')}>All branches</button>
            {(branches || []).map((item) => (
              <button className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${branchFilter === item.id ? 'bg-maroon text-white' : 'bg-white text-maroon shadow-card'}`} type="button" key={item.id} onClick={() => setQuery('branch', branchFilter === item.id ? '' : item.id)}>
                {item.logo ? <img className="h-5 w-5 rounded-full object-cover" src={item.logo} alt="" /> : null}
                {item.name}
              </button>
            ))}
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-[260px_1fr] lg:gap-6">
          <aside>
            <button className="btn-ghost mb-3 w-full !justify-between lg:hidden" type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>
              <span>Filters and sort</span>
              <span>{filtersOpen ? 'Hide' : filterCount ? `${filterCount} selected` : 'Show'}</span>
            </button>
            <div className={`${filtersOpen ? 'mb-4 space-y-3' : 'hidden'} lg:mb-0 lg:block lg:space-y-4`}>
              <div className="card p-4 lg:hidden">
                <h2 className="mb-2 text-sm font-semibold">Sort</h2>
                <select className="input" value={sort} onChange={(event) => setQuery('sort', event.target.value)} aria-label="Sort products">
                  <option value="popular">Popular</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name">Name</option>
                </select>
              </div>
              {!branchSlug && !searching && (
                <div className="card p-4">
                  <h2 className="mb-2 text-sm font-semibold">Branches</h2>
                  <label className="flex items-center gap-2 py-1.5 text-sm">
                    <input type="checkbox" checked={!branchFilter} onChange={() => setQuery('branch', '')} />
                    All branches
                  </label>
                  {(branches || []).map((item) => (
                    <label className="flex items-center gap-2 py-1.5 text-sm" key={item.id}>
                      <input type="checkbox" checked={branchFilter === item.id} onChange={() => setQuery('branch', branchFilter === item.id ? '' : item.id)} />
                      {item.name}
                    </label>
                  ))}
                </div>
              )}
              <div className="card p-4">
                <h2 className="mb-2 text-sm font-semibold">Categories</h2>
                {visibleCategories.map((category) => (
                  <label className="flex items-center gap-2 py-1.5 text-sm" key={category.id}>
                    <input type="checkbox" checked={activeCategory === category.id} onChange={() => setQuery('category', activeCategory === category.id ? '' : category.id)} />
                    {category.name}
                  </label>
                ))}
              </div>
              <div className="card p-4">
                <h2 className="mb-2 text-sm font-semibold">Filter by price</h2>
                {PRICE_BANDS.map((band) => (
                  <label className="flex items-center gap-2 py-1.5 text-sm" key={band.id}>
                    <input type="checkbox" checked={bands.includes(band.id)} onChange={() => { setBands((prev) => (prev.includes(band.id) ? prev.filter((id) => id !== band.id) : [...prev, band.id])); }} />
                    {band.label}
                  </label>
                ))}
              </div>
              <div className="card p-4">
                <h2 className="mb-2 text-sm font-semibold">Stock</h2>
                <label className="flex items-center gap-2 py-1.5 text-sm"><input type="checkbox" checked={stockOn} onChange={() => setStockOn((value) => !value)} /> In stock</label>
                <label className="flex items-center gap-2 py-1.5 text-sm"><input type="checkbox" checked={stockOff} onChange={() => setStockOff((value) => !value)} /> Out of stock</label>
              </div>
            </div>
          </aside>
          <div>
            <div className="mb-3 flex gap-2">
              <input className="input" placeholder="Search products..." value={q} onChange={(event) => setQuery('q', event.target.value)} />
              <select className="input hidden max-w-[220px] lg:block" value={sort} onChange={(event) => setQuery('sort', event.target.value)} aria-label="Sort products">
                <option value="popular">Sort by: Popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name">Name</option>
              </select>
            </div>
            {page.loading && filtered.length === 0 ? (
              <div className="card p-10 text-center text-rose-900/60">Loading gifts…</div>
            ) : filtered.length === 0 ? (
              <div className="card p-10 text-center text-rose-900/60">No gifts match these filters.</div>
            ) : (
              <>
                <InfiniteGrid
                  items={filtered}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                  render={(product) => <ProductCard key={product.id} product={product} />}
                />
                <InfiniteStatus {...page} loading={page.loadingMore} />
              </>
            )}
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}

export function ProductPage() {
  const { id, branchSlug } = useParams();
  const navigate = useNavigate();
  const { categories, branches, user, addToCart, toggleWishlist, wishlist, showPrices, getProduct } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [missing, setMissing] = useState(false);
  const shopBranch = branchSlug || '';
  const [photo, setPhoto] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('Description');
  const [note, setNote] = useState('');
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let active = true;
    setMissing(false);
    setProduct(null);
    getProduct(id).then((item) => {
      if (!active) return;
      if (!item || (branchSlug && item.branch !== branchSlug)) {
        setMissing(true);
        return;
      }
      setProduct(item);
      const first = item.variants.find((variant) => variant.stock > 0) || item.variants[0];
      setPhoto(0);
      setSize(first?.size || '');
      setColor(first?.color || '');
      setQty(1);
      setNote('');
      setZoomed(false);
      api(`/products?branch=${encodeURIComponent(item.branch)}&category=${encodeURIComponent(item.category)}&limit=4`).then((data) => {
        if (active) setRelated((data.products || []).filter((entry) => entry.id !== item.id).slice(0, 3));
      }).catch(() => {});
    }).catch(() => {
      if (active) setMissing(true);
    });
    return () => { active = false; };
  }, [id, branchSlug, getProduct]);

  if (missing) {
    return <StoreLayout><div className="page-wrap card p-10 text-center">This gift is no longer listed. <Link className="text-maroon" to={shopProducts(branchSlug)}>Back to products</Link></div></StoreLayout>;
  }

  if (!product) {
    return <StoreLayout><div className="page-wrap card p-10 text-center text-rose-900/60">Loading this gift…</div></StoreLayout>;
  }

  const sizes = sizesOf(product);
  const colorOptions = colorsFor(product, size);
  const variant = matchVariant(product, size, color);
  const category = categories.find((item) => item.id === product.category);
  const branch = (branches || []).find((item) => item.id === product.branch);
  const saved = wishlist.includes(product.id);

  function chooseSize(nextSize) {
    setSize(nextSize);
    const available = colorsFor(product, nextSize);
    if (!available.some((item) => item.color === color)) setColor(available[0]?.color || '');
    setQty(1);
  }

  async function add() {
    if (!variant) return;
    if (!user) {
      navigate(loginPath({ next: shopProduct(shopBranch, product.id), intent: 'cart', productId: product.id, variantId: variant.id, qty }));
      return;
    }
    setBusy('cart');
    const result = await addToCart(product.id, variant.id, qty);
    setBusy('');
    setNote(result.ok ? 'Added to cart' : result.message);
    if (result.ok) toast.success('Added to cart');
    else toast.error(result.message);
  }

  return (
    <StoreLayout>
      <div className="page-wrap">
        <div className="card grid gap-6 p-4 sm:p-6 lg:grid-cols-2">
          <div>
            <button className="zoom-frame w-full rounded-3xl" type="button" onClick={() => setZoomed((value) => !value)} aria-label="Zoom image">
              {(product.gallery?.[photo] || product.image) ? <img className={`h-[320px] w-full rounded-3xl object-cover transition duration-700 sm:h-[460px] ${zoomed ? 'scale-125' : 'hover:scale-105'}`} src={product.gallery[photo] || product.image} alt={product.name} /> : <div className="grid h-[320px] place-items-center rounded-3xl bg-rose-50 text-rose-900/40 sm:h-[460px]">Image coming soon</div>}
            </button>
            <p className="mt-2 text-center text-xs text-rose-900/50">{zoomed ? 'Tap the photo to zoom out' : 'Tap the photo to zoom in'}</p>
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {(product.gallery?.length ? product.gallery : [product.image]).filter(Boolean).map((src, index) => (
                <button key={src} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${photo === index ? 'border-maroon' : 'border-transparent'}`} type="button" onClick={() => setPhoto(index)}>
                  <img className="h-full w-full object-cover" src={src} alt="" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm text-rose-900/50">{categoryName(product.category, categories)}</p>
            {branch && (
              <Link className="mt-3 flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50/60 p-3" to={`/${branch.id}`}>
                {branch.logo ? <img className="h-12 w-12 rounded-2xl object-cover" src={branch.logo} alt="" /> : null}
                <span>
                  <strong className="block">{branch.name}</strong>
                  <span className="text-sm text-maroon">/{branch.id}</span>
                </span>
              </Link>
            )}
            <h1 className="mt-3 font-display text-3xl sm:text-4xl">{product.name}</h1>
            <p className="mt-2 flex items-center gap-1 text-gold"><Icon name="star" size={16} /> {product.rating} <span className="text-rose-900/50">({product.reviews} reviews)</span></p>
            {showPrices && variant && (
              <p className="mt-3 flex flex-wrap items-baseline gap-3">
                <strong className="text-3xl text-maroon">{formatINR(variant.price)}</strong>
                {variant.mrp > variant.price && <s className="text-rose-900/40">{formatINR(variant.mrp)}</s>}
              </p>
            )}
            <p className="mt-3 text-sm leading-6 text-rose-900/70">{product.description}</p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-rose-900/50">{category?.sizeLabel || 'Size'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sizes.map((item) => (
                <button key={item} className={`rounded-xl border px-3 py-2 text-sm ${size === item ? 'border-maroon bg-rose-50 text-maroon' : 'border-rose-100'}`} type="button" onClick={() => chooseSize(item)}>{item}</button>
              ))}
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-rose-900/50">Colour</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {colorOptions.map((item) => (
                <button key={item.color} className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${color === item.color ? 'border-maroon bg-rose-50' : 'border-rose-100'}`} type="button" onClick={() => { setColor(item.color); setQty(1); }}>
                  <span className="h-4 w-4 rounded-full border border-white shadow" style={{ background: item.hex }} />
                  {item.color}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm text-rose-900/60">{variant?.stock > 0 ? `${variant.stock} in stock for ${variant.size} / ${variant.color}` : 'This combination is out of stock'}</p>
            <p className="text-xs text-rose-900/40">Barcode {variant?.barcode}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="inline-flex overflow-hidden rounded-xl border border-rose-100">
                <button className="h-11 w-11" type="button" onClick={() => setQty((value) => Math.max(1, value - 1))}>−</button>
                <span className="grid w-8 place-items-center">{qty}</span>
                <button className="h-11 w-11" type="button" onClick={() => setQty((value) => Math.min(variant?.stock || 1, value + 1))}>+</button>
              </div>
              <BusyButton busy={busy === 'cart'} className="btn" type="button" disabled={!variant || variant.stock < 1} onClick={add}>{user ? (busy === 'cart' ? 'Adding…' : 'Add to Cart') : 'Login to add to cart'}</BusyButton>
              <BusyButton busy={busy === 'wish'} className="btn-ghost" type="button" onClick={async () => {
                if (!user) {
                  navigate(loginPath({ next: shopProduct(shopBranch, product.id) }));
                  return;
                }
                setBusy('wish');
                try {
                  await toggleWishlist(product.id);
                  toast.success(saved ? 'Removed from wishlist' : 'Saved to wishlist');
                } catch (error) {
                  toast.error(error.message);
                } finally {
                  setBusy('');
                }
              }}>
                <Icon name="heart" /> {saved ? 'Saved' : 'Wishlist'}
              </BusyButton>
            </div>
            {note && <p className="mt-3 text-sm font-medium text-emerald-700">{note}</p>}
            <div className="mt-6 border-b border-rose-100">
              {['Description', `Reviews (${product.reviews})`, 'Shipping & Returns'].map((item) => (
                <button key={item} className={`mr-2 border-b-2 px-2 py-2 text-sm font-semibold ${tab === item ? 'border-maroon text-maroon' : 'border-transparent text-rose-900/50'}`} type="button" onClick={() => setTab(item)}>{item}</button>
              ))}
            </div>
            <div className="pt-4 text-sm leading-6 text-rose-900/70">
              {tab.startsWith('Description') && <p>Your order keeps the {category?.name} options you select: {variant?.size} in {variant?.color}.</p>}
              {tab.startsWith('Reviews') && <p>Customers rate this {product.rating} from {product.reviews} reviews for finish, packaging and how personal it feels.</p>}
              {tab.startsWith('Shipping') && <p>Delivery in 3–5 business days across India. The size and colour on your order are the ones we pack.</p>}
            </div>
          </div>
        </div>
        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-display text-3xl">Related products</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => <ProductCard key={item.id} product={item} />)}
            </div>
          </section>
        )}
      </div>
    </StoreLayout>
  );
}

function useLines() {
  const { cart } = useStore();
  const { branchSlug: pathBranch } = useParams();
  const branchSlug = pathBranch || rememberedBranch();
  return cart.map((line) => {
    const product = line.product;
    const variant = line.variant || product?.variants?.find((item) => item.id === line.variantId);
    return product && variant ? { ...line, product, variant } : null;
  }).filter((line) => line && (!branchSlug || line.product.branch === branchSlug));
}

export function CartPage() {
  const { setCartQty, clearCart, showPrices } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const { branchSlug: pathBranch } = useParams();
  const lines = useLines();
  const subtotal = lines.reduce((sum, line) => sum + line.variant.price * line.qty, 0);
  const branchTotals = lines.reduce((groups, line) => {
    const branch = line.product.branch || 'srkvibes';
    groups[branch] = (groups[branch] || 0) + line.variant.price * line.qty;
    return groups;
  }, {});
  const shipping = Object.values(branchTotals).reduce((sum, amount) => sum + (amount > 2000 ? 0 : 49), 0);

  return (
    <StoreLayout>
      <div className="page-wrap">
        <h1 className="font-display text-4xl">Your Cart</h1>
        <p className="mb-6 text-rose-900/60">{lines.length} item{lines.length === 1 ? '' : 's'}</p>
        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
          <div className="card p-4 sm:p-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Items</h2>
              {lines.length > 0 && <BusyButton busy={busy === 'clear'} className="btn-ghost btn-sm" type="button" onClick={async () => {
                setBusy('clear');
                try {
                  await clearCart();
                  toast.success('Cart cleared.');
                } catch (error) {
                  toast.error(error.message);
                } finally {
                  setBusy('');
                }
              }}>Clear cart</BusyButton>}
            </div>
            {lines.length === 0 && <p className="py-8 text-center text-rose-900/60">Your cart is waiting for a gift. <Link className="text-maroon" to={shopProducts(pathBranch || rememberedBranch())}>Browse products</Link></p>}
            {lines.map((line) => (
              <div className="grid grid-cols-[84px_1fr] gap-3 border-b border-rose-50 py-4 sm:grid-cols-[84px_1fr_auto]" key={line.variantId}>
                <ZoomImage src={line.product.image} alt="" className="h-20 w-20 rounded-2xl" />
                <div>
                  <strong>{line.product.name}</strong>
                  <p className="text-sm text-rose-900/60">{line.variant.size} · {line.variant.color}</p>
                  <p className="text-sm text-maroon">{showPrices ? formatINR(line.variant.price) : ''}</p>
                  <div className="mt-2 inline-flex overflow-hidden rounded-xl border border-rose-100">
                    <button className="h-9 w-9" type="button" disabled={busy === line.variantId} onClick={async () => {
                      setBusy(line.variantId);
                      try { await setCartQty(line.variantId, line.qty - 1); } catch (error) { toast.error(error.message); } finally { setBusy(''); }
                    }}>−</button>
                    <span className="grid w-7 place-items-center text-sm">{busy === line.variantId ? '…' : line.qty}</span>
                    <button className="h-9 w-9" type="button" disabled={busy === line.variantId} onClick={async () => {
                      setBusy(line.variantId);
                      try { await setCartQty(line.variantId, Math.min(line.variant.stock, line.qty + 1)); } catch (error) { toast.error(error.message); } finally { setBusy(''); }
                    }}>+</button>
                  </div>
                </div>
                <strong className="hidden sm:block">{formatINR(line.variant.price * line.qty)}</strong>
              </div>
            ))}
          </div>
          <aside className="card h-fit p-5">
            <h2 className="text-lg font-semibold">Summary</h2>
            <div className="mt-4 flex justify-between text-sm"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
            <div className="mt-2 flex justify-between text-sm"><span>Shipping</span><span>{shipping ? formatINR(shipping) : 'Free'}</span></div>
            <div className="mt-3 flex justify-between text-lg font-bold"><span>Total</span><span>{formatINR(subtotal + shipping)}</span></div>
            <Link className={`btn mt-4 w-full ${lines.length ? '' : 'pointer-events-none opacity-50'}`} to={shopPath(pathBranch || rememberedBranch(), '/checkout')}>Proceed to Checkout</Link>
          </aside>
        </div>
      </div>
    </StoreLayout>
  );
}

export function CheckoutPage() {
  const { user, placeOnlineOrder, paymentStatus, submitUtr } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const navigate = useNavigate();
  const { branchSlug } = useParams();
  const shopBranch = branchSlug || rememberedBranch();
  const lines = useLines();
  const [form, setForm] = useState({ fullName: user?.name || '', phone: '', email: user?.email || '', address: '', city: '', state: '', pincode: '' });
  const [order, setOrder] = useState(null);
  const [queue, setQueue] = useState([]);
  const [payIndex, setPayIndex] = useState(0);
  const [qrUrl, setQrUrl] = useState('');
  const [upiUrl, setUpiUrl] = useState('');
  const [amountFilled, setAmountFilled] = useState(false);
  const [utr, setUtr] = useState('');
  const [outcome, setOutcome] = useState('');
  const [error, setError] = useState('');
  const paymentStatusRef = useRef(paymentStatus);
  paymentStatusRef.current = paymentStatus;
  const subtotal = lines.reduce((sum, line) => sum + line.variant.price * line.qty, 0);
  const branchTotals = lines.reduce((groups, line) => {
    const branch = line.product.branch || 'srkvibes';
    groups[branch] = (groups[branch] || 0) + line.variant.price * line.qty;
    return groups;
  }, {});
  const shipping = Object.values(branchTotals).reduce((sum, amount) => sum + (amount > 2000 ? 0 : 49), 0);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.fullName || !form.phone || !form.address || !form.city || !form.pincode) {
      setError('Please fill name, phone, address, city and pincode.');
      return;
    }
    setError('');
    setBusy('checkout');
    const result = await placeOnlineOrder({ ...form, branch: shopBranch });
    setBusy('');
    if (!result.ok) {
      setError(result.message);
      toast.error(result.message);
      return;
    }
    toast.success('Order created. Scan the QR to pay.');
    const orders = result.orders?.length ? result.orders : [result.order];
    const payments = result.payments?.length ? result.payments : [result.payment];
    setQueue(orders.map((item, index) => ({ order: item, payment: payments[index] })));
    setPayIndex(0);
    setOrder(orders[0]);
    setQrUrl(payments[0]?.qrUrl || '');
    setUpiUrl(payments[0]?.upiUrl || '');
    setAmountFilled(Boolean(payments[0]?.amountFilled));
    setOutcome('waiting');
  }

  useEffect(() => {
    if (outcome !== 'waiting' || !order?.id) return undefined;
    let active = true;
    async function check() {
      const response = await paymentStatusRef.current(order.id);
      if (!active || response.pending) return;
      setOrder((current) => response.order || current);
      if (response.ok && payIndex + 1 < queue.length) {
        const next = queue[payIndex + 1];
        setPayIndex((value) => value + 1);
        setOrder(next.order);
        setQrUrl(next.payment?.qrUrl || '');
        setUpiUrl(next.payment?.upiUrl || '');
        setAmountFilled(Boolean(next.payment?.amountFilled));
        setUtr('');
        return;
      }
      setOutcome(response.ok ? 'success' : 'failure');
    }
    check();
    const timer = setInterval(check, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [outcome, order?.id, payIndex, queue]);

  async function sendUtr(event) {
    event.preventDefault();
    setBusy('utr');
    const response = await submitUtr(order.id, utr);
    setBusy('');
    if (!response.ok) {
      setError(response.message);
      toast.error(response.message);
      return;
    }
    setError('');
    setOrder(response.order || order);
    toast.success('UTR saved. The shop will match it with the payment.');
  }

  if (!lines.length && !order) {
    return <StoreLayout><div className="page-wrap card p-10 text-center">Add a gift before checkout. <Link className="text-maroon" to={shopProducts(shopBranch)}>Continue shopping</Link></div></StoreLayout>;
  }

  return (
    <StoreLayout>
      <div className="page-wrap">
        <h1 className="font-display text-4xl">Checkout</h1>
        <p className="mb-6 text-rose-900/60">We pack the size and colour saved with each item</p>
        {outcome === 'success' ? (
          <div className="card p-8 text-center">
            <h2 className="font-display text-3xl">Payment successful</h2>
            <p className="mt-2">Thank you. Order <strong>{order.id}</strong> is confirmed for {formatINR(order.amount)}.</p>
            <ul className="mx-auto mt-4 max-w-md text-left text-sm text-rose-900/70">
              {order.items.map((item) => <li key={item.variantId}>{item.name} — {item.size}, {item.color} × {item.qty}</li>)}
            </ul>
            <button className="btn mt-6" type="button" onClick={() => navigate(shopPath(shopBranch, '/account'))}>View my orders</button>
          </div>
        ) : outcome === 'failure' ? (
          <div className="card p-8 text-center">
            <h2 className="font-display text-3xl">Payment failed</h2>
            <p className="mt-2">Order <strong>{order.id}</strong> was not paid. Stock was not reduced.</p>
            {error && <p className="mt-3 text-sm text-amber-800">{error}</p>}
            <button className="btn mt-6" type="button" onClick={() => navigate(shopPath(shopBranch, '/cart'))}>Back to cart</button>
          </div>
        ) : outcome === 'waiting' ? (
          <div className="card mx-auto max-w-lg p-8 text-center">
            <h2 className="font-display text-3xl">Scan to pay</h2>
            <p className="mt-2 text-sm font-semibold">{queue[payIndex]?.payment?.branchName || 'This branch'} QR</p>
            {queue.length > 1 && <p className="mt-2 text-sm font-semibold">Payment {payIndex + 1} of {queue.length}. Each branch is paid on its own order.</p>}
            <p className="mt-2 text-sm text-rose-900/70">{amountFilled ? `Scan this QR or open your UPI app. PhonePe and GPay fill ${formatINR(order.amount)} for order ${order.id} automatically.` : `Pay exactly ${formatINR(order.amount)} for order ${order.id}. This branch admin needs to add the UPI ID in Settings so the next QR fills this amount automatically.`}</p>
            {qrUrl && <img className="mx-auto mt-5 h-56 w-56 rounded-2xl border border-rose-100 object-contain" src={qrUrl} alt="Payment QR" />}
            {upiUrl && <a className="btn mt-4" href={upiUrl}>Open {formatINR(order.amount)} in PhonePe or GPay</a>}
            <p className="mt-4 text-sm font-semibold">Waiting for payment confirmation</p>
            <form className="mt-4 text-left" onSubmit={sendUtr}>
              <label className="field">UTR from PhonePe or GPay<input className="input" value={utr} onChange={(event) => setUtr(event.target.value)} placeholder="12 digit UTR" /></label>
              <BusyButton busy={busy === 'utr'} className="btn mt-3 w-full" type="submit">{busy === 'utr' ? 'Saving…' : 'Submit UTR'}</BusyButton>
            </form>
            {order.utr && <p className="mt-3 text-sm text-emerald-700">UTR {order.utr} is saved. The order stays unpaid until the shop finds this same UTR.</p>}
            {error && <p className="mt-3 text-sm text-amber-800">{error}</p>}
          </div>
        ) : (
          <form className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]" onSubmit={submit}>
            <div className="card p-5">
              <h2 className="mb-4 text-lg font-semibold">Shipping address</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="field">Full name<input className="input" value={form.fullName} onChange={(event) => update('fullName', event.target.value)} /></label>
                <label className="field">Phone<input className="input" value={form.phone} onChange={(event) => update('phone', event.target.value)} /></label>
                <label className="field sm:col-span-2">Email<input className="input" value={form.email} onChange={(event) => update('email', event.target.value)} /></label>
                <label className="field sm:col-span-2">Address<textarea className="input" rows={3} value={form.address} onChange={(event) => update('address', event.target.value)} /></label>
                <label className="field">City<input className="input" value={form.city} onChange={(event) => update('city', event.target.value)} /></label>
                <label className="field">State<input className="input" value={form.state} onChange={(event) => update('state', event.target.value)} /></label>
                <label className="field">Pincode<input className="input" value={form.pincode} onChange={(event) => update('pincode', event.target.value)} /></label>
              </div>
              {error && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}
              <BusyButton busy={busy === 'checkout'} className="btn mt-4" type="submit">{busy === 'checkout' ? 'Creating order…' : 'Continue to payment'}</BusyButton>
            </div>
            <aside className="card h-fit p-5">
              <h2 className="text-lg font-semibold">Your order</h2>
              {lines.map((line) => (
                <div className="mt-3 flex justify-between gap-3 text-sm" key={line.variantId}>
                  <span>{line.product.name}<br /><span className="text-rose-900/50">{line.variant.size} · {line.variant.color} × {line.qty}</span></span>
                  <span>{formatINR(line.variant.price * line.qty)}</span>
                </div>
              ))}
              <div className="mt-4 flex justify-between text-sm"><span>Shipping</span><span>{shipping ? formatINR(shipping) : 'Free'}</span></div>
              <div className="mt-2 flex justify-between text-lg font-bold"><span>Total</span><span>{formatINR(subtotal + shipping)}</span></div>
            </aside>
          </form>
        )}
      </div>
    </StoreLayout>
  );
}
