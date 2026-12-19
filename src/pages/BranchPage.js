import React from 'react';
import { Link, useParams } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export default function BranchPage() {
  const { branchSlug } = useParams();
  const { branches, products } = useStore();
  const branch = (branches || []).find((item) => item.id === branchSlug);
  const gifts = products.filter((product) => product.branch === branchSlug);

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
        <div className="mb-6 flex items-center gap-3">
          {branch.logo ? <img className="h-16 w-16 rounded-2xl object-cover" src={branch.logo} alt="" /> : null}
          <div>
            <h1 className="font-display text-3xl sm:text-4xl">{branch.name}</h1>
            <p className="text-rose-900/60">Gifts from this branch</p>
          </div>
        </div>
        {gifts.length === 0 ? (
          <div className="card p-10 text-center text-rose-900/60">No gifts are listed for this branch yet.</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {gifts.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
