export function loginPath({ next = '/', intent, productId, variantId, qty } = {}) {
  const params = new URLSearchParams({ next });
  if (intent) params.set('intent', intent);
  if (productId) params.set('productId', productId);
  if (variantId) params.set('variantId', variantId);
  if (qty) params.set('qty', String(qty));
  return `/login?${params.toString()}`;
}
