const RESERVED = new Set([
  'products', 'cart', 'checkout', 'login', 'account', 'wishlist', 'about', 'contact',
  'faq', 'privacy', 'terms', 'admin', 'api', 'health', 'portfolio',
]);

const SHOP_PATHS = [
  '/products', '/portfolio', '/cart', '/checkout', '/login', '/account',
  '/wishlist', '/about', '/contact', '/faq', '/privacy', '/terms',
];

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

export function shopPath(branch, path = '/') {
  const slug = typeof branch === 'string' ? branch : branch?.id || '';
  const clean = !path || path === '/' ? '' : (String(path).startsWith('/') ? String(path) : `/${path}`);
  if (!slug) return clean || '/';
  return `/${slug}${clean}`;
}

export function shopHome(branch) {
  return shopPath(branch, '/');
}

export function shopProducts(branch) {
  return shopPath(branch, '/products');
}

export function shopPortfolio(branch) {
  return shopPath(branch, '/portfolio');
}

export function shopProduct(branch, productId) {
  return shopPath(branch, `/products/${productId}`);
}

export function isMainShopPath(pathname) {
  const path = String(pathname || '');
  if (path === '/') return true;
  return SHOP_PATHS.some((item) => path === item || path.startsWith(`${item}/`));
}

export function branchScopedPath(slug, pathname, search = '') {
  if (!slug || !isMainShopPath(pathname) || pathname === '/') return '';
  return `/${slug}${pathname}${search || ''}`;
}
