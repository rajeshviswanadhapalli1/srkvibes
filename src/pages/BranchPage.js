import React from 'react';
import { Link, useParams } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import { InfiniteGrid, InfiniteStatus, PAGE_SIZE, usePagedList } from '../components/InfiniteScroll';
import ZoomImage from '../components/ZoomImage';
import { useStore } from '../context/StoreContext';

export default function BranchPage() {
  const { branchSlug } = useParams();
  const { branches, categories, portfolios } = useStore();
  const branch = (branches || []).find((item) => item.id === branchSlug);
  const page = usePagedList({ path: '/products', params: { branch: branchSlug, sort: 'popular' }, limit: PAGE_SIZE, pick: 'products', enabled: Boolean(branchSlug) });
  const branchPortfolio = (portfolios || []).filter((item) => item.branch === branchSlug).slice(0, 3);

  if (!branch) {
    return (
      <StoreLayout>
        <div className="page-wrap card p-10 text-center">
          This branch is not listed. <Link className="text-maroon" to="/">Back to all branches</Link>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="page-wrap">
        <section className="mb-8 overflow-hidden rounded-[1.8rem] border border-rose-100 bg-white shadow-card">
          <div className="h-20 bg-gradient-to-r from-maroon-deep via-maroon to-maroon-soft" />
          <div className="px-5 pb-5 sm:px-6">
            {branch.logo ? <img className="-mt-10 h-20 w-20 rounded-[1.4rem] border-4 border-white object-cover shadow-card" src={branch.logo} alt="" /> : null}
            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-maroon-soft">Branch shop</p>
                <h1 className="mt-1 font-display text-3xl sm:text-4xl">{branch.name}</h1>
                <p className="mt-1 text-rose-900/60">{page.total} gift{page.total === 1 ? '' : 's'} from this branch</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link className="btn" to={`/${branch.id}/products`}>View all products</Link>
                <Link className="btn-ghost" to={`/${branch.id}/portfolio`}>Portfolio</Link>
              </div>
            </div>
          </div>
        </section>
        <section className="mb-8">
          <h2 className="mb-3 font-display text-2xl">Categories</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => (
              <Link className="card overflow-hidden rounded-2xl text-center" key={category.id} to={`/${branch.id}/products?category=${category.id}`}>
                <ZoomImage src={category.image} alt="" className="h-16 sm:h-20" />
                <strong className="block px-2 py-2 text-xs leading-tight sm:text-sm">{category.name}</strong>
              </Link>
            ))}
          </div>
        </section>
        {page.loading && page.items.length === 0 ? (
          <div className="card p-10 text-center text-rose-900/60">Loading gifts…</div>
        ) : page.items.length === 0 ? (
          <div className="card p-10 text-center text-rose-900/60">No gifts are listed for this branch yet.</div>
        ) : (
          <>
            <InfiniteGrid
              items={page.items}
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
              render={(product) => <ProductCard key={product.id} product={product} />}
            />
            <InfiniteStatus {...page} loading={page.loadingMore} />
          </>
        )}
        {branchPortfolio.length > 0 && (
          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between gap-3">
              <h2 className="font-display text-2xl">Portfolio</h2>
              <Link className="text-sm font-semibold text-maroon" to={`/${branch.id}/portfolio`}>View all</Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {branchPortfolio.map((item) => (
                <article className="overflow-hidden rounded-[1.5rem] bg-white shadow-card" key={item.id}>
                  <img className="h-40 w-full object-cover" src={item.image} alt={item.title} />
                  <div className="p-4">
                    <strong>{item.title}</strong>
                    {item.caption && <p className="mt-1 text-sm text-rose-900/60">{item.caption}</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreLayout>
  );
}
