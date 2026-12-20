export function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export function categoryName(id, categories = []) {
  return categories.find((category) => category.id === id)?.name || id;
}

export function productStock(product) {
  return (product?.variants || []).reduce((sum, variant) => sum + Number(variant.stock || 0), 0);
}

export function fromPrice(product) {
  const prices = (product?.variants || []).map((variant) => Number(variant.price) || 0);
  return prices.length ? Math.min(...prices) : 0;
}

export function fromMrp(product) {
  const prices = (product?.variants || []).map((variant) => Number(variant.mrp) || 0);
  return prices.length ? Math.min(...prices) : 0;
}

export function sizesOf(product) {
  return [...new Set((product?.variants || []).map((variant) => variant.size))];
}

export function colorsFor(product, size) {
  const seen = new Set();
  return (product?.variants || [])
    .filter((variant) => variant.size === size)
    .filter((variant) => {
      if (seen.has(variant.color)) return false;
      seen.add(variant.color);
      return true;
    });
}

export function matchVariant(product, size, color) {
  return (product?.variants || []).find((variant) => variant.size === size && variant.color === color) || product?.variants?.[0];
}

export function findByBarcode(products, code) {
  const query = String(code || '').trim().replace(/[\r\n\t]/g, '').toLowerCase();
  if (!query) return null;
  for (const product of products) {
    const variant = (product.variants || []).find((item) => String(item.barcode || '').toLowerCase() === query || String(item.staffCode || '').toLowerCase() === query);
    if (variant) return { product, variant };
  }
  return null;
}

export function nextBarcode(products) {
  const nums = products
    .flatMap((product) => (product.variants || []).map((variant) => Number(String(variant.barcode).replace(/\D/g, ''))))
    .filter((value) => !Number.isNaN(value));
  const next = (nums.length ? Math.max(...nums) : 100000) + 1;
  return `SRK${next}`;
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
