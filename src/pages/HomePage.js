import React from 'react';
import { Link } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import ZoomImage from '../components/ZoomImage';
import Icon from '../components/Icons';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export default function HomePage() {
  const { categories, products, collections, settings, branches } = useStore();

  return (
    <StoreLayout>
      <div className="page-wrap">
        <section className="card grid overflow-hidden rounded-2xl md:h-[250px] md:grid-cols-[1.15fr_0.85fr] lg:h-[270px]">
          <div className="flex flex-col justify-center px-5 py-5 sm:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-maroon-soft">SRK Vibes</p>
            <h1 className="mt-1 font-display text-[2rem] leading-[1.05] text-maroon-deep sm:text-4xl">Thoughtful Gifts...<br />Lasting Memories...</h1>
            <p className="mt-2 max-w-md text-sm leading-5 text-rose-900/60">Celebrate life&apos;s special moments with frames, soft toys, hampers and festive gifts.</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link className="btn !px-4 !py-2" to="/products">Explore Collection</Link>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-rose-900/70">
                <span className="inline-flex items-center gap-1.5"><i className="grid h-6 w-6 place-items-center rounded-full bg-rose-50 text-maroon"><Icon name="check" size={12} /></i> Premium Quality</span>
                <span className="inline-flex items-center gap-1.5"><i className="grid h-6 w-6 place-items-center rounded-full bg-rose-50 text-maroon"><Icon name="heart" size={12} /></i> Personalized Gifts</span>
                <span className="inline-flex items-center gap-1.5"><i className="grid h-6 w-6 place-items-center rounded-full bg-rose-50 text-maroon"><Icon name="truck" size={12} /></i> Fast Delivery</span>
              </div>
            </div>
          </div>
          <div className="relative h-36 overflow-hidden sm:h-44 md:h-full">
            {settings.heroImage ? <img className="absolute inset-0 h-full w-full animate-kenburns object-cover" alt="Gift hamper" src={settings.heroImage} /> : <div className="absolute inset-0 bg-rose-100" />}
            <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white shadow-card">
              <span className="ml-0.5 h-0 w-0 border-y-[7px] border-l-[11px] border-y-transparent border-l-maroon" />
            </span>
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="font-display text-2xl sm:text-3xl">Our Branches</h2>
            <p className="text-sm text-rose-900/60">Open a branch to see its gifts, or browse every branch below</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {(branches || []).map((branch) => (
              <Link className="card flex items-center gap-3 p-3 transition hover:-translate-y-1" key={branch.id} to={`/${branch.id}`}>
                {branch.logo ? <img className="h-12 w-12 rounded-2xl object-cover" src={branch.logo} alt="" /> : <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-maroon"><Icon name="box" size={18} /></span>}
                <strong className="text-sm leading-tight">{branch.name}</strong>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl">Our Categories</h2>
              <p className="text-sm text-rose-900/60">Each category keeps its own sizes and colours</p>
            </div>
            <Link className="shrink-0 whitespace-nowrap text-sm font-semibold text-maroon" to="/products">View all</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
            {categories.map((category) => (
              <Link className="card group overflow-hidden rounded-2xl text-center transition hover:-translate-y-1" key={category.id} to={`/products?category=${category.id}`}>
                <ZoomImage src={category.image} alt="" className="h-16 sm:h-20" />
                <strong className="block px-2 py-2 text-xs leading-tight sm:text-sm">{category.name}</strong>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl">All products</h2>
              <p className="text-sm text-rose-900/60">Gifts from every branch</p>
            </div>
            <Link className="shrink-0 whitespace-nowrap text-sm font-semibold text-maroon" to="/products">View all</Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="font-display text-2xl sm:text-3xl">Our Special Collections</h2>
            <p className="text-sm text-rose-900/60">Thoughtful gifts for every celebration</p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {collections.map((item) => (
              <Link className="group relative block overflow-hidden rounded-2xl shadow-card" key={item.id} to={`/products?q=${encodeURIComponent(item.query)}`}>
                <ZoomImage src={item.image} alt="" className="h-32 sm:h-36" />
                <span className="absolute bottom-4 left-4 font-display text-2xl text-white drop-shadow">{item.title}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </StoreLayout>
  );
}
