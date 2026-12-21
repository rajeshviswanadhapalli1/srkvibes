import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { ToastProvider } from './components/Toast';
import AdminProductFormPage from './pages/AdminProductForm';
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
  OfflineBillingPage,
  OfflineBillsPage,
  OrdersPage,
  PaymentsPage,
  ProductsAdminPage,
  SettingsPage,
  BranchesPage,
  BranchAdminsPage,
  PortfolioAdminPage,
  CustomProductsPage,
  AssistantsPage,
} from './pages/AdminPages';
import { ExpensesPage, SalesBillsPage } from './pages/AdminMoneyPages';
import { loginPath } from './lib/paths';
import { canOpenMenu, isStaffRole } from './lib/adminAccess';

function RequireUser({ children }) {
  const { user } = useStore();
  const location = useLocation();
  if (!user) return <Navigate to={loginPath({ next: location.pathname })} replace />;
  return children;
}

function RequireAdmin({ children, menu }) {
  const { admin } = useStore();
  if (!admin || !isStaffRole(admin.role)) return <Navigate to="/admin/login" replace />;
  if (menu && !canOpenMenu(admin, menu)) return <Navigate to="/admin" replace />;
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
      <Route path="/admin" element={<RequireAdmin menu="dashboard"><DashboardPage /></RequireAdmin>} />
      <Route path="/admin/products" element={<RequireAdmin menu="products"><ProductsAdminPage /></RequireAdmin>} />
      <Route path="/admin/products/new" element={<RequireAdmin menu="products"><AdminProductFormPage /></RequireAdmin>} />
      <Route path="/admin/products/:id/edit" element={<RequireAdmin menu="products"><AdminProductFormPage /></RequireAdmin>} />
      <Route path="/admin/categories" element={<RequireAdmin menu="categories"><CategoriesPage /></RequireAdmin>} />
      <Route path="/admin/orders" element={<RequireAdmin menu="orders"><OrdersPage /></RequireAdmin>} />
      <Route path="/admin/customers" element={<RequireAdmin menu="customers"><CustomersPage /></RequireAdmin>} />
      <Route path="/admin/payments" element={<RequireAdmin menu="payments"><PaymentsPage /></RequireAdmin>} />
      <Route path="/admin/inventory" element={<Navigate to="/admin/products" replace />} />
      <Route path="/admin/sold-out" element={<Navigate to="/admin/products?view=soldout" replace />} />
      <Route path="/admin/barcodes" element={<RequireAdmin menu="barcodes"><BarcodesPage /></RequireAdmin>} />
      <Route path="/admin/offline-bill" element={<RequireAdmin menu="offline-bill"><OfflineBillingPage /></RequireAdmin>} />
      <Route path="/admin/offline-bills" element={<RequireAdmin menu="offline-bills"><OfflineBillsPage /></RequireAdmin>} />
      <Route path="/admin/sales-bills" element={<RequireAdmin menu="sales-bills"><SalesBillsPage /></RequireAdmin>} />
      <Route path="/admin/expenses" element={<RequireAdmin menu="expenses"><ExpensesPage /></RequireAdmin>} />
      <Route path="/admin/custom-products" element={<RequireAdmin menu="custom-products"><CustomProductsPage /></RequireAdmin>} />
      <Route path="/admin/reports" element={<Navigate to="/admin" replace />} />
      <Route path="/admin/settings" element={<RequireAdmin menu="settings"><SettingsPage /></RequireAdmin>} />
      <Route path="/admin/branches" element={<RequireAdmin menu="branches"><BranchesPage /></RequireAdmin>} />
      <Route path="/admin/admins" element={<RequireAdmin menu="admins"><BranchAdminsPage /></RequireAdmin>} />
      <Route path="/admin/assistants" element={<RequireAdmin menu="assistants"><AssistantsPage /></RequireAdmin>} />
      <Route path="/admin/portfolio" element={<RequireAdmin menu="portfolio"><PortfolioAdminPage /></RequireAdmin>} />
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
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </StoreProvider>
  );
}
