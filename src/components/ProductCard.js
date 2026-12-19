import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatINR, fromMrp, fromPrice, productStock } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { loginPath } from '../lib/paths';
import Icon from './Icons';
import ZoomImage from './ZoomImage';

export default function ProductCard({ product }) {
  const { user, toggleWishlist, wishlist, showPrices, branches } = useStore();
  const branch = (branches || []).find((item) => item.id === product.branch);
  const navigate = useNavigate();
  const saved = wishlist.includes(product.id);
  const stock = productStock(product);
  const price = fromPrice(product);
  const mrp = fromMrp(product);
  const off = mrp > price ? Math.round((1 - price / mrp) * 100) : 0;

  function onWish(event) {
    event.preventDefault();
    if (!user) {
      navigate(loginPath({ next: `/products/${product.id}` }));
      return;
    }
    toggleWishlist(product.id);
  }

  return (
    <article className="card group flex h-full flex-col overflow-hidden animate-rise">
      <div className="relative">
        <Link to={`/products/${product.id}`}>
          <ZoomImage src={product.image} alt={product.name} className="h-52 sm:h-56" />
        </Link>
        <button className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full shadow ${saved ? 'bg-maroon text-white' : 'bg-white text-maroon'}`} type="button" aria-label="Save to wishlist" onClick={onWish}>
          <Icon name="heart" size={16} />
        </button>
        {stock === 0 && <span className="absolute left-3 top-3 rounded-full bg-ink px-2 py-1 text-[11px] font-bold text-white">Sold out</span>}
        {off > 0 && stock > 0 && <span className="absolute left-3 top-3 rounded-full bg-maroon px-2 py-1 text-[11px] font-bold text-white">{off}% off</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg leading-tight">
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h3>
        <p className="flex items-center gap-1 text-sm text-gold"><Icon name="star" size={14} /> {product.rating}</p>
        {branch && <Link className="text-xs font-semibold text-maroon" to={`/${branch.id}`}>{branch.name}</Link>}
        <p className="text-xs text-rose-900/50">{product.variants.length} size & colour options</p>
        {showPrices && (
          <p className="flex flex-wrap items-baseline gap-x-2">
            <strong className="whitespace-nowrap text-lg text-maroon">From {formatINR(price)}</strong>
            {mrp > price && <s className="text-xs text-rose-900/40">{formatINR(mrp)}</s>}
          </p>
        )}
        <button
          className="btn mt-auto"
          type="button"
          onClick={() => navigate(user ? `/products/${product.id}` : loginPath({ next: `/products/${product.id}` }))}
        >
          {user ? 'Choose size & colour' : 'Login to add'}
        </button>
      </div>
    </article>
  );
}
