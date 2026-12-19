const RESERVED = new Set([
  'products', 'cart', 'checkout', 'login', 'account', 'wishlist', 'about', 'contact',
  'faq', 'privacy', 'terms', 'admin', 'api', 'health',
]);

const KEY = 'srk_shop_branch';

export function slugFromPath(pathname) {
  const slug = String(pathname || '').split('/').filter(Boolean)[0] || '';
  if (!slug || RESERVED.has(slug)) return '';
  return slug;
}

export function findBranch(branches, slug) {
  if (!slug) return null;
  return (branches || []).find((item) => item.id === slug) || null;
}

export function rememberBranch(slug) {
  if (slug) sessionStorage.setItem(KEY, slug);
  else sessionStorage.removeItem(KEY);
}

export function rememberedBranch() {
  return sessionStorage.getItem(KEY) || '';
}

export function shopHome(branch) {
  return branch?.id ? `/${branch.id}` : '/';
}

export function shopProducts(branch) {
  return branch?.id ? `/${branch.id}/products` : '/products';
}
