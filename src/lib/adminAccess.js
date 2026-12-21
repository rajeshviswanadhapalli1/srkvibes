export const ADMIN_MENUS = [
  { key: 'dashboard', to: '/admin', label: 'Dashboard', icon: 'home' },
  { key: 'products', to: '/admin/products', label: 'Products', icon: 'box' },
  { key: 'portfolio', to: '/admin/portfolio', label: 'Portfolio', icon: 'image' },
  { key: 'categories', to: '/admin/categories', label: 'Categories', icon: 'grid' },
  { key: 'orders', to: '/admin/orders', label: 'Orders', icon: 'bag' },
  { key: 'customers', to: '/admin/customers', label: 'Customers', icon: 'users' },
  { key: 'payments', to: '/admin/payments', label: 'Payments', icon: 'rupee' },
  { key: 'barcodes', to: '/admin/barcodes', label: 'Barcodes', icon: 'barcode' },
  { key: 'offline-bill', to: '/admin/offline-bill', label: 'Offline Billing', icon: 'scan' },
  { key: 'offline-bills', to: '/admin/offline-bills', label: 'Offline Bills', icon: 'receipt' },
  { key: 'sales-bills', to: '/admin/sales-bills', label: 'Sales bills', icon: 'chart' },
  { key: 'expenses', to: '/admin/expenses', label: 'Expenses', icon: 'wallet' },
  { key: 'custom-products', to: '/admin/custom-products', label: 'Custom products', icon: 'tag' },
  { key: 'settings', to: '/admin/settings', label: 'Settings', icon: 'settings' },
];

export const SUPER_MENUS = [
  { key: 'branches', to: '/admin/branches', label: 'Branches', icon: 'grid' },
  { key: 'admins', to: '/admin/admins', label: 'Branch admins', icon: 'users' },
  { key: 'assistants', to: '/admin/assistants', label: 'Assistants', icon: 'lock' },
];

export const ASSISTANT_MENU_KEYS = ADMIN_MENUS.filter((item) => item.key !== 'settings').map((item) => item.key);

export function isStaffRole(role) {
  return role === 'admin' || role === 'superadmin' || role === 'assistant';
}

export function canManageStock(admin) {
  if (!admin) return false;
  if (admin.role === 'assistant') return Boolean(admin.stockManage);
  return admin.role === 'admin' || admin.role === 'superadmin';
}

export function canOpenMenu(admin, key) {
  if (!admin) return false;
  if (admin.role === 'superadmin') return true;
  if (admin.role === 'assistant') return key === 'dashboard' || (admin.menus || []).includes(key);
  return !SUPER_MENUS.some((item) => item.key === key);
}

export function visibleMenus(admin) {
  const main = ADMIN_MENUS.filter((item) => canOpenMenu(admin, item.key));
  const extra = admin?.role === 'superadmin' ? SUPER_MENUS : [];
  return [...main, ...extra];
}

export function staffCodeValue(code) {
  return String(code || '').trim().replace(/\s/g, '');
}

export function staffSuffix(code) {
  return staffCodeValue(code);
}

export function staffPreview(price, code) {
  return staffCodeValue(code);
}

export function staffLabel(price, code) {
  return staffCodeValue(code);
}

export function barcodeValue(variant) {
  const code = String(variant?.barcode || '').trim();
  return code.startsWith('tmp-') ? '' : code;
}

export function scanCode(variant) {
  return barcodeValue(variant);
}
