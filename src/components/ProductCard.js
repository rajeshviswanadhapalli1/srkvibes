import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { categoryName, formatINR, fromMrp, fromPrice, productStock } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { loginPath } from '../lib/paths';
import { shopProduct } from '../lib/branch';
import Icon from './Icons';
import ZoomImage from './ZoomImage';
import { Spinner } from './Busy';
import { useToast } from './Toast';

export default function ProductCard({ product }) {
  const { user, toggleWishlist, wishlist, showPrices, branches, categories } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { branchSlug } = useParams();
  const branch = (branches || []).find((item) => item.id === product.branch);
  const productPath = shopProduct(branchSlug || '', product.id);
  const navigate = useNavigate();
  const saved = wishlist.includes(product.id);
  const stock = productStock(product);
  const price = fromPrice(product);
  const mrp = fromMrp(product);
  const off = mrp > price ? Math.round((1 - price / mrp) * 100) : 0;

  async function onWish(event) {
    event.preventDefault();
    if (!user) {
      navigate(loginPath({ next: productPath }));
      return;
    }
    setBusy(true);
    try {
      await toggleWishlist(product.id);
      toast.success(saved ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-rose-100/80 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_50px_rgba(123,24,72,0.14)]">
      <div className="relative overflow-hidden bg-rose-50">
        <Link to={productPath}>
          <ZoomImage src={product.image} alt={product.name} className="h-56 sm:h-60" />
        </Link>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent" />
        <button className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full shadow ${saved ? 'bg-maroon text-white' : 'bg-white/95 text-maroon'}`} type="button" aria-label="Save to wishlist" disabled={busy} onClick={onWish}>
          {busy ? <Spinner className="h-4 w-4" /> : <Icon name="heart" size={16} />}
        </button>
        {stock === 0 && <span className="absolute left-3 top-3 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">Sold out</span>}
        {off > 0 && stock > 0 && <span className="absolute left-3 top-3 rounded-full bg-maroon px-2.5 py-1 text-[11px] font-bold text-white">{off}% off</span>}
        {branch && (
          <Link className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-maroon shadow" to={`/${branch.id}`}>
            {branch.logo ? <img className="h-4 w-4 rounded-full object-cover" src={branch.logo} alt="" /> : null}
            {branch.name}
          </Link>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-maroon-soft">{categoryName(product.category, categories)}</p>
        <h3 className="font-display text-xl leading-tight text-maroon-deep">
          <Link to={productPath}>{product.name}</Link>
        </h3>
        <div className="flex items-center justify-between gap-2 text-sm">
          <p className="flex items-center gap-1 text-gold"><Icon name="star" size={14} /> {product.rating}</p>
          <p className="text-xs text-rose-900/45">{product.variants.length} options</p>
        </div>
        {showPrices && (
          <p className="flex flex-wrap items-baseline gap-x-2">
            <strong className="whitespace-nowrap text-lg text-maroon">From {formatINR(price)}</strong>
            {mrp > price && <s className="text-xs text-rose-900/40">{formatINR(mrp)}</s>}
          </p>
        )}
        <button
          className="btn mt-auto"
          type="button"
          onClick={() => navigate(user ? productPath : loginPath({ next: productPath }))}
        >
          {user ? 'Choose size & colour' : 'Login to add'}
        </button>
      </div>
    </article>
  );
}
