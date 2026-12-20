import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import { InfiniteGrid, InfiniteStatus, PAGE_SIZE, usePagedList } from '../components/InfiniteScroll';
import { useStore } from '../context/StoreContext';

export default function PortfolioPage() {
  const { branchSlug } = useParams();
  const { branches } = useStore();
  const [active, setActive] = useState(branchSlug || '');
  const branch = (branches || []).find((item) => item.id === (branchSlug || active));
  const params = useMemo(() => ({ branch: branchSlug || active }), [branchSlug, active]);
  const page = usePagedList({ path: '/portfolios', params, limit: PAGE_SIZE, pick: 'portfolios' });

  return (
    <StoreLayout>
      <div className="page-wrap">
        <div className="mb-6 overflow-hidden rounded-[1.8rem] border border-rose-100 bg-white p-5 shadow-card sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-maroon-soft">Our work</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl">{branch ? `${branch.name} portfolio` : 'Branch portfolios'}</h1>
          <p className="mt-2 max-w-2xl text-sm text-rose-900/60">Finished gifts and custom pieces from each branch.</p>
        </div>
        {!branchSlug && (
          <div className="mb-6 flex flex-wrap gap-2">
            <button className={`rounded-full px-4 py-2 text-sm font-semibold ${!active ? 'bg-maroon text-white' : 'bg-white text-maroon shadow-card'}`} type="button" onClick={() => setActive('')}>All branches</button>
            {(branches || []).map((item) => (
              <button className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${active === item.id ? 'bg-maroon text-white' : 'bg-white text-maroon shadow-card'}`} type="button" key={item.id} onClick={() => setActive(item.id)}>
                {item.logo ? <img className="h-5 w-5 rounded-full object-cover" src={item.logo} alt="" /> : null}
                {item.name}
              </button>
            ))}
          </div>
        )}
        {page.loading && page.items.length === 0 ? (
          <div className="card p-10 text-center text-rose-900/60">Loading portfolio…</div>
        ) : page.items.length === 0 ? (
          <div className="card p-10 text-center text-rose-900/60">No portfolio photos are listed yet.</div>
        ) : (
          <>
            <InfiniteGrid
              items={page.items}
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
              render={(item) => {
                const owner = (branches || []).find((entry) => entry.id === item.branch);
                return (
                  <article className="group overflow-hidden rounded-[1.6rem] border border-rose-100 bg-white shadow-card transition duration-300 hover:-translate-y-1" key={item.id}>
                    <div className="relative overflow-hidden">
                      <img className="h-60 w-full object-cover transition duration-700 group-hover:scale-105" src={item.image} alt={item.title} />
                      {owner && (
                        <Link className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-maroon shadow" to={`/${owner.id}`}>
                          {owner.logo ? <img className="h-4 w-4 rounded-full object-cover" src={owner.logo} alt="" /> : null}
                          {owner.name}
                        </Link>
                      )}
                    </div>
                    <div className="p-4">
                      <h2 className="font-display text-2xl text-maroon-deep">{item.title}</h2>
                      {item.caption && <p className="mt-1 text-sm text-rose-900/60">{item.caption}</p>}
                    </div>
                  </article>
                );
              }}
            />
            <InfiniteStatus {...page} loading={page.loadingMore} />
          </>
        )}
      </div>
    </StoreLayout>
  );
}
