import { configureStore, createSlice } from '@reduxjs/toolkit';

const emptySettings = {
  websiteName: 'SRK Vibes',
  logoName: 'SRK Vibes',
  primaryColor: '#7B1848',
  whatsapp: '',
  email: '',
  phone: '',
  address: '',
  upiId: '',
  upiName: '',
  paymentQrUrl: '',
  heroImage: '',
  aboutImage: '',
  loginImage: '',
};

const appSlice = createSlice({
  name: 'app',
  initialState: {
    ready: false,
    error: '',
    products: [],
    adminProducts: [],
    categories: [],
    branches: [],
    collections: [],
    portfolios: [],
    faqs: [],
    cart: [],
    wishlist: [],
    user: null,
    admin: null,
    orders: [],
    myOrders: [],
    customers: [],
    payments: [],
    offlineBills: [],
    customOrders: [],
    customDates: [],
    showPrices: true,
    settings: emptySettings,
  },
  reducers: {
    setReady(state, action) {
      state.ready = action.payload;
    },
    setError(state, action) {
      state.error = action.payload || '';
    },
    setCatalog(state, action) {
      state.products = action.payload.products || [];
      state.categories = action.payload.categories || [];
    },
    setStorefront(state, action) {
      state.settings = { ...emptySettings, ...(action.payload.settings || {}) };
      state.showPrices = action.payload.showPrices !== false;
      state.faqs = action.payload.faqs || [];
      state.collections = action.payload.collections || [];
      state.portfolios = action.payload.portfolios || state.portfolios;
      state.branches = action.payload.branches || state.branches;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    setAdmin(state, action) {
      state.admin = action.payload;
    },
    setCart(state, action) {
      state.cart = action.payload || [];
    },
    setWishlist(state, action) {
      state.wishlist = action.payload || [];
    },
    setMyOrders(state, action) {
      state.myOrders = action.payload || [];
    },
    setAdminData(state, action) {
      state.orders = action.payload.orders || [];
      state.customers = action.payload.customers || [];
      state.payments = action.payload.payments || [];
      state.offlineBills = action.payload.offlineBills || [];
      state.customOrders = action.payload.customOrders || state.customOrders;
      state.customDates = action.payload.customDates || state.customDates;
    },
    setProducts(state, action) {
      state.products = action.payload || [];
    },
    setAdminProducts(state, action) {
      state.adminProducts = action.payload || [];
    },
    setCategories(state, action) {
      state.categories = action.payload || [];
    },
    setOrders(state, action) {
      state.orders = action.payload || [];
    },
    setPayments(state, action) {
      state.payments = action.payload || [];
    },
    setBills(state, action) {
      state.offlineBills = action.payload || [];
    },
    setSettings(state, action) {
      state.settings = { ...state.settings, ...action.payload };
      if (action.payload.showPrices != null) state.showPrices = action.payload.showPrices;
    },
  },
});

export const appActions = appSlice.actions;

export const store = configureStore({
  reducer: { app: appSlice.reducer },
});
