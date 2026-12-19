import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import HomePage from './pages/HomePage';
import BranchPage from './pages/BranchPage';
import PortfolioPage from './pages/PortfolioPage';
import { CartPage, CheckoutPage, ProductPage, ProductsPage } from './pages/ShopPages';
import { AccountPage, LoginPage, WishlistPage } from './pages/AccountPages';
import { AboutPage, ContactPage, FaqPage, PrivacyPage, TermsPage } from './pages/InfoPages';
import {
  AdminLoginPage,
  BarcodesPage,
  CategoriesPage,
  CustomersPage,
  DashboardPage,
  InventoryPage,
  OfflineBillingPage,
  OfflineBillsPage,
  OrdersPage,
  PaymentsPage,
  ProductsAdminPage,
  ReportsPage,
  SettingsPage,
  SoldOutPage,
  BranchesPage,
  BranchAdminsPage,
  PortfolioAdminPage,
} from './pages/AdminPages';
import { loginPath } from './lib/paths';

function RequireUser({ children }) {
  const { user } = useStore();
  const location = useLocation();
  if (!user) return <Navigate to={loginPath({ next: location.pathname })} replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { admin } = useStore();
  if (!admin) return <Navigate to="/admin/login" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/portfolio" element={<PortfolioPage />} />
      <Route path="/products/:id" element={<ProductPage />} />
      <Route path="/cart" element={<RequireUser><CartPage /></RequireUser>} />
      <Route path="/checkout" element={<RequireUser><CheckoutPage /></RequireUser>} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/account" element={<RequireUser><AccountPage /></RequireUser>} />
      <Route path="/wishlist" element={<RequireUser><WishlistPage /></RequireUser>} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<RequireAdmin><DashboardPage /></RequireAdmin>} />
      <Route path="/admin/products" element={<RequireAdmin><ProductsAdminPage /></RequireAdmin>} />
      <Route path="/admin/categories" element={<RequireAdmin><CategoriesPage /></RequireAdmin>} />
      <Route path="/admin/orders" element={<RequireAdmin><OrdersPage /></RequireAdmin>} />
      <Route path="/admin/customers" element={<RequireAdmin><CustomersPage /></RequireAdmin>} />
      <Route path="/admin/payments" element={<RequireAdmin><PaymentsPage /></RequireAdmin>} />
      <Route path="/admin/inventory" element={<RequireAdmin><InventoryPage /></RequireAdmin>} />
      <Route path="/admin/sold-out" element={<RequireAdmin><SoldOutPage /></RequireAdmin>} />
      <Route path="/admin/barcodes" element={<RequireAdmin><BarcodesPage /></RequireAdmin>} />
      <Route path="/admin/offline-bill" element={<RequireAdmin><OfflineBillingPage /></RequireAdmin>} />
      <Route path="/admin/offline-bills" element={<RequireAdmin><OfflineBillsPage /></RequireAdmin>} />
      <Route path="/admin/reports" element={<RequireAdmin><ReportsPage /></RequireAdmin>} />
      <Route path="/admin/settings" element={<RequireAdmin><SettingsPage /></RequireAdmin>} />
      <Route path="/admin/branches" element={<RequireAdmin><BranchesPage /></RequireAdmin>} />
      <Route path="/admin/admins" element={<RequireAdmin><BranchAdminsPage /></RequireAdmin>} />
      <Route path="/admin/portfolio" element={<RequireAdmin><PortfolioAdminPage /></RequireAdmin>} />
      <Route path="/:branchSlug/products" element={<ProductsPage />} />
      <Route path="/:branchSlug/products/:id" element={<ProductPage />} />
      <Route path="/:branchSlug/portfolio" element={<PortfolioPage />} />
      <Route path="/:branchSlug/cart" element={<RequireUser><CartPage /></RequireUser>} />
      <Route path="/:branchSlug/checkout" element={<RequireUser><CheckoutPage /></RequireUser>} />
      <Route path="/:branchSlug/login" element={<LoginPage />} />
      <Route path="/:branchSlug/account" element={<RequireUser><AccountPage /></RequireUser>} />
      <Route path="/:branchSlug/wishlist" element={<RequireUser><WishlistPage /></RequireUser>} />
      <Route path="/:branchSlug/about" element={<AboutPage />} />
      <Route path="/:branchSlug/contact" element={<ContactPage />} />
      <Route path="/:branchSlug/faq" element={<FaqPage />} />
      <Route path="/:branchSlug/privacy" element={<PrivacyPage />} />
      <Route path="/:branchSlug/terms" element={<TermsPage />} />
      <Route path="/:branchSlug" element={<BranchPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </StoreProvider>
  );
}
