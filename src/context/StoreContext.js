import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { findByBarcode } from '../data/catalog';
import { isStaffRole } from '../lib/adminAccess';
import { api, clearTokens, getTokens, setTokens } from '../store/api';
import { appActions, store } from '../store';

const StoreContext = createContext(null);

async function loadCatalog(dispatch) {
  const [storefront, categories] = await Promise.all([
    api('/store'),
    api('/categories'),
  ]);
  dispatch(appActions.setStorefront(storefront));
  dispatch(appActions.setCatalog({ categories: categories.categories, products: [] }));
}

async function loadUserData(dispatch) {
  const [cart, wishlist, orders] = await Promise.all([
    api('/cart', { role: 'user' }),
    api('/wishlist', { role: 'user' }),
    api('/orders/mine', { role: 'user' }),
  ]);
  dispatch(appActions.setCart(cart.cart));
  dispatch(appActions.setWishlist(wishlist.wishlist));
  dispatch(appActions.setMyOrders(orders.orders || orders.items || []));
}

async function loadAdminData(dispatch) {
  const [categories, storefront, branchList] = await Promise.all([
    api('/categories'),
    api('/store'),
    api('/admin/branches', { role: 'admin' }),
  ]);
  dispatch(appActions.setAdminData({
    orders: [],
    customers: [],
    payments: [],
    offlineBills: [],
    customOrders: [],
    customDates: [],
  }));
  dispatch(appActions.setAdminProducts([]));
  dispatch(appActions.setCategories(categories.categories));
  const paid = new Map((branchList.branches || []).map((branch) => [branch.id, branch]));
  dispatch(appActions.setStorefront({
    ...storefront,
    branches: (storefront.branches || []).map((branch) => ({ ...branch, ...(paid.get(branch.id) || {}) })),
  }));
}

function StoreBridge({ children }) {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.app);

  const bootstrap = useCallback(async () => {
    try {
      await loadCatalog(dispatch);
      if (getTokens('user').refresh) {
        try {
          const me = await api('/auth/me', { role: 'user' });
          if (me.user?.role === 'user') {
            dispatch(appActions.setUser(me.user));
            await loadUserData(dispatch);
          }
        } catch {
          clearTokens('user');
          dispatch(appActions.setUser(null));
        }
      }
      if (getTokens('admin').refresh) {
        try {
          const me = await api('/auth/me', { role: 'admin' });
          if (isStaffRole(me.user?.role)) {
            dispatch(appActions.setAdmin(me.user));
            await loadAdminData(dispatch);
          }
        } catch {
          clearTokens('admin');
          dispatch(appActions.setAdmin(null));
        }
      }
    } catch (error) {
      dispatch(appActions.setError(error.message));
    } finally {
      dispatch(appActions.setReady(true));
    }
  }, [dispatch]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const value = useMemo(() => {
    const products = state.products;
    const branchAdmin = state.admin?.role === 'admin' ? state.admin.branch : '';
    return {
      ...state,
      adminProducts: branchAdmin ? state.adminProducts.filter((product) => product.branch === branchAdmin) : state.adminProducts,
      orders: branchAdmin ? state.orders.filter((order) => (order.branch || 'srkvibes') === branchAdmin) : state.orders,
      offlineBills: branchAdmin ? state.offlineBills.filter((bill) => (bill.branch || 'srkvibes') === branchAdmin) : state.offlineBills,
      findProduct: (id) => products.find((product) => product.id === id),
      findByBarcode: (code) => {
        const catalog = state.admin ? (branchAdmin ? state.adminProducts.filter((product) => product.branch === branchAdmin) : state.adminProducts) : products;
        return findByBarcode(catalog.length ? catalog : products, code);
      },
      async lookupBarcode(code) {
        try {
          const data = await api(`/admin/barcode/${encodeURIComponent(String(code || '').trim())}`, { role: 'admin' });
          return data.match || null;
        } catch {
          return null;
        }
      },
      async addToCart(productId, variantId, qty = 1) {
        try {
          const data = await api('/cart', { method: 'POST', role: 'user', body: { productId, variantId, qty } });
          dispatch(appActions.setCart(data.cart));
          return { ok: true };
        } catch (error) {
          return { ok: false, message: error.message };
        }
      },
      async setCartQty(variantId, qty) {
        const data = await api(`/cart/${variantId}`, { method: 'PATCH', role: 'user', body: { qty } });
        dispatch(appActions.setCart(data.cart));
      },
      async clearCart() {
        const data = await api('/cart', { method: 'DELETE', role: 'user' });
        dispatch(appActions.setCart(data.cart));
      },
      async toggleWishlist(productId) {
        const data = await api(`/wishlist/${productId}`, { method: 'POST', role: 'user' });
        dispatch(appActions.setWishlist(data.wishlist));
      },
      async login({ name, email, password, mode }) {
        try {
          const path = mode === 'register' ? '/auth/register' : '/auth/login';
          const data = await api(path, { method: 'POST', body: { name, email, password } });
          setTokens('user', data.accessToken, data.refreshToken);
          dispatch(appActions.setUser(data.user));
          await loadUserData(dispatch);
          return { ok: true, user: data.user };
        } catch (error) {
          return { ok: false, message: error.message };
        }
      },
      async logout() {
        const refreshToken = getTokens('user').refresh;
        try { await api('/auth/logout', { method: 'POST', body: { refreshToken } }); } catch { /* ignore */ }
        clearTokens('user');
        dispatch(appActions.setUser(null));
        dispatch(appActions.setCart([]));
        dispatch(appActions.setWishlist([]));
        dispatch(appActions.setMyOrders([]));
      },
      async adminLogin(email, password) {
        try {
          const data = await api('/auth/admin/login', { method: 'POST', body: { email, password } });
          setTokens('admin', data.accessToken, data.refreshToken);
          dispatch(appActions.setAdmin(data.user));
          await loadAdminData(dispatch);
          return { ok: true };
        } catch (error) {
          return { ok: false, message: error.message };
        }
      },
      async adminLogout() {
        const refreshToken = getTokens('admin').refresh;
        try { await api('/auth/logout', { method: 'POST', body: { refreshToken } }); } catch { /* ignore */ }
        clearTokens('admin');
        dispatch(appActions.setAdmin(null));
        dispatch(appActions.setAdminProducts([]));
        await loadCatalog(dispatch);
      },
      async placeOnlineOrder(address) {
        try {
          const data = await api('/orders/checkout', { method: 'POST', role: 'user', body: address });
          return { ok: true, order: data.order, payment: data.payment, orders: data.orders || [data.order], payments: data.payments || [data.payment] };
        } catch (error) {
          return { ok: false, message: error.message };
        }
      },
      async paymentStatus(orderId) {
        try {
          const data = await api(`/orders/${encodeURIComponent(orderId)}/status`, { role: 'user' });
          if (!data.pending) {
            await loadUserData(dispatch);
            await loadCatalog(dispatch);
          }
          return { ok: data.ok, pending: data.pending, order: data.order };
        } catch (error) {
          return { ok: false, pending: true, message: error.message };
        }
      },
      async submitUtr(orderId, utr) {
        try {
          const data = await api(`/orders/${encodeURIComponent(orderId)}/utr`, { method: 'POST', role: 'user', body: { utr } });
          return { ok: true, pending: data.pending, order: data.order };
        } catch (error) {
          return { ok: false, message: error.message };
        }
      },
      async createOfflineBill(payload) {
        try {
          const data = await api('/admin/bills', { method: 'POST', role: 'admin', body: payload });
          return { ok: true, bill: data.bill };
        } catch (error) {
          return { ok: false, message: error.message };
        }
      },
      async saveCustomOrder(payload, file) {
        const form = new FormData();
        Object.entries(payload).forEach(([key, value]) => form.append(key, value == null ? '' : String(value)));
        if (file) form.append('image', file);
        const data = await api('/admin/custom-orders', { method: 'POST', role: 'admin', form });
        return data.order;
      },
      async updateCustomOrder(id, payload) {
        const data = await api(`/admin/custom-orders/${encodeURIComponent(id)}`, { method: 'PATCH', role: 'admin', body: payload });
        return data.order;
      },
      async listAssistants() {
        const data = await api('/admin/assistants', { role: 'admin' });
        return data;
      },
      async saveAssistant(payload, id) {
        const data = await api(id ? `/admin/assistants/${id}` : '/admin/assistants', { method: id ? 'PATCH' : 'POST', role: 'admin', body: payload });
        return data.assistant;
      },
      async deleteAssistant(id) {
        await api(`/admin/assistants/${id}`, { method: 'DELETE', role: 'admin' });
      },
      async saveProduct(product, file) {
        const form = new FormData();
        form.append('name', product.name || '');
        form.append('category', product.category || '');
        form.append('branch', product.branch || '');
        form.append('description', product.description || '');
        form.append('variants', JSON.stringify(product.variants || []));
        form.append('code', product.code || '');
        if (file) form.append('image', file);
        const path = product.id ? `/admin/products/${product.id}` : '/admin/products';
        const data = await api(path, { method: product.id ? 'PUT' : 'POST', role: 'admin', form });
        return data.product;
      },
      async deleteProduct(id) {
        await api(`/admin/products/${id}`, { method: 'DELETE', role: 'admin' });
      },
      async updateVariantStock(productId, variantId, stock) {
        const data = await api(`/admin/products/${productId}/variants/${variantId}/stock`, { method: 'PATCH', role: 'admin', body: { stock } });
        return data.product;
      },
      async getAdminProduct(id) {
        const data = await api(`/admin/products/${encodeURIComponent(id)}`, { role: 'admin' });
        return data.product;
      },
      async getProduct(id) {
        const data = await api(`/products/${encodeURIComponent(id)}`);
        return data.product;
      },
      async addCategory(category, file) {
        const form = new FormData();
        form.append('name', category.name || '');
        form.append('sizeLabel', category.sizeLabel || 'Size');
        form.append('sizes', JSON.stringify(category.sizes || []));
        form.append('colors', JSON.stringify(category.colors || []));
        if (category.id) form.append('id', category.id);
        if (file) form.append('image', file);
        const path = category.id ? `/admin/categories/${category.id}` : '/admin/categories';
        await api(path, { method: category.id ? 'PUT' : 'POST', role: 'admin', form });
        const categories = await api('/categories');
        dispatch(appActions.setCategories(categories.categories));
      },
      async setShowPrices(value) {
        const data = await api('/admin/settings', { method: 'PUT', role: 'admin', body: { showPrices: value } });
        dispatch(appActions.setSettings(data.settings));
      },
      async updateSettings(settings) {
        const data = await api('/admin/settings', { method: 'PUT', role: 'admin', body: settings });
        dispatch(appActions.setSettings(data.settings));
      },
      async uploadPaymentQr(file) {
        const form = new FormData();
        form.append('qr', file);
        const data = await api('/admin/payment-qr', { method: 'PUT', role: 'admin', form });
        dispatch(appActions.setSettings(data.settings));
      },
      async updateOrderStatus(id, status) {
        await api(`/admin/orders/${encodeURIComponent(id)}`, { method: 'PATCH', role: 'admin', body: { status } });
      },
      async settleQrPayment(orderId, received, utr, amount) {
        const path = received ? 'confirm' : 'fail';
        await api(`/admin/payments/${encodeURIComponent(orderId)}/${path}`, { method: 'POST', role: 'admin', body: received ? { utr, amount } : {} });
      },
      async saveBranch(branch, file) {
        const form = new FormData();
        form.append('name', branch.name || '');
        if (branch.slug) form.append('slug', branch.slug);
        if (file) form.append('logo', file);
        else form.append('keepLogo', 'true');
        const path = branch.id ? `/admin/branches/${branch.id}` : '/admin/branches';
        await api(path, { method: branch.id ? 'PUT' : 'POST', role: 'admin', form });
        await loadCatalog(dispatch);
        const branchList = await api('/admin/branches', { role: 'admin' });
        const storefront = await api('/store');
        const paid = new Map((branchList.branches || []).map((item) => [item.id, item]));
        dispatch(appActions.setStorefront({
          ...storefront,
          branches: (storefront.branches || []).map((item) => ({ ...item, ...(paid.get(item.id) || {}) })),
        }));
      },
      async saveBranchPayment(payload, file) {
        const data = await api('/admin/branch-payment', { method: 'PUT', role: 'admin', body: payload });
        if (file) {
          const form = new FormData();
          form.append('qr', file);
          if (payload.branch) form.append('branch', payload.branch);
          await api('/admin/branch-payment-qr', { method: 'PUT', role: 'admin', form });
        }
        return data.branch;
      },
      async createBranchAdmin(payload, file) {
        const form = new FormData();
        form.append('name', payload.name || '');
        form.append('email', payload.email || '');
        form.append('password', payload.password || '');
        form.append('branchName', payload.branchName || '');
        form.append('slug', payload.slug || '');
        if (file) form.append('logo', file);
        const data = await api('/admin/admins', { method: 'POST', role: 'admin', form });
        await loadCatalog(dispatch);
        return data;
      },
      async savePortfolio(payload, file) {
        const form = new FormData();
        form.append('title', payload.title || '');
        form.append('caption', payload.caption || '');
        form.append('branch', payload.branch || '');
        if (file) form.append('image', file);
        const data = await api('/admin/portfolios', { method: 'POST', role: 'admin', form });
        const storefront = await api('/store');
        dispatch(appActions.setStorefront(storefront));
        return data.portfolio;
      },
      async deletePortfolio(id) {
        await api(`/admin/portfolios/${id}`, { method: 'DELETE', role: 'admin' });
        const storefront = await api('/store');
        dispatch(appActions.setStorefront(storefront));
      },
      async listBranchAdmins() {
        const data = await api('/admin/admins', { role: 'admin' });
        return data.admins || [];
      },
      async reload() {
        await bootstrap();
      },
    };
  }, [bootstrap, dispatch, state]);

  if (!state.ready) {
    return <div className="grid min-h-screen place-items-center bg-blush text-maroon">Loading SRK Vibes…</div>;
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function StoreProvider({ children }) {
  return (
    <Provider store={store}>
      <StoreBridge>{children}</StoreBridge>
    </Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
