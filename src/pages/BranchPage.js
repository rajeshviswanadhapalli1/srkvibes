import React from 'react';
import { Link, useParams } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import ZoomImage from '../components/ZoomImage';
import { useStore } from '../context/StoreContext';

export default function BranchPage() {
  const { branchSlug } = useParams();
  const { branches, products, categories } = useStore();
  const branch = (branches || []).find((item) => item.id === branchSlug);
  const gifts = products.filter((product) => product.branch === branchSlug);
  const branchCategories = categories.filter((category) => gifts.some((product) => product.category === category.id));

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
            <Link className="text-sm font-semibold text-maroon" to={`/${branch.id}/products`}>View all products</Link>
          </div>
        </div>
        {branchCategories.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 font-display text-2xl">Categories</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {branchCategories.map((category) => (
                <Link className="card overflow-hidden rounded-2xl text-center" key={category.id} to={`/${branch.id}/products?category=${category.id}`}>
                  <ZoomImage src={category.image} alt="" className="h-16 sm:h-20" />
                  <strong className="block px-2 py-2 text-xs leading-tight sm:text-sm">{category.name}</strong>
                </Link>
              ))}
            </div>
          </section>
        )}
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
