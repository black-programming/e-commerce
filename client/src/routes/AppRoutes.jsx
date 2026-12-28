import { Route, Routes } from 'react-router-dom';
import { AccountOverviewPage } from '../pages/Account/AccountOverviewPage';
import { AddressesPage } from '../pages/Account/AddressesPage';
import { NotificationsPage } from '../pages/Account/NotificationsPage';
import { OrderDetailsPage } from '../pages/Account/OrderDetailsPage';
import { OrdersPage } from '../pages/Account/OrdersPage';
import { WishlistPage } from '../pages/Account/WishlistPage';
import { AddProductPage } from '../pages/Admin/AddProductPage';
import { AdminCategoriesPage } from '../pages/Admin/AdminCategoriesPage';
import { AdminCouponsPage } from '../pages/Admin/AdminCouponsPage';
import { AdminDashboardPage } from '../pages/Admin/AdminDashboardPage';
import { AdminInventoryPage } from '../pages/Admin/AdminInventoryPage';
import { AdminOrdersPage } from '../pages/Admin/AdminOrdersPage';
import { AdminPaymentsPage } from '../pages/Admin/AdminPaymentsPage';
import { AdminProductDetailPage } from '../pages/Admin/AdminProductDetailPage';
import { AdminProductsPage } from '../pages/Admin/AdminProductsPage';
import { AdminReportsPage } from '../pages/Admin/AdminReportsPage';
import { AdminReviewsPage } from '../pages/Admin/AdminReviewsPage';
import { EditProductPage } from '../pages/Admin/EditProductPage';
import { ForgotPasswordPage } from '../pages/Auth/ForgotPasswordPage';
import { LoginPage } from '../pages/Auth/LoginPage';
import { RegisterPage } from '../pages/Auth/RegisterPage';
import { ResetPasswordPage } from '../pages/Auth/ResetPasswordPage';
import { CartPage } from '../pages/Cart/CartPage';
import { CheckoutPage } from '../pages/Checkout/CheckoutPage';
import { HomePage } from '../pages/Home/HomePage';
import { ForbiddenPage } from '../pages/NotFound/ForbiddenPage';
import { NotFoundPage } from '../pages/NotFound/NotFoundPage';
import { ProductDetailsPage } from '../pages/ProductDetails/ProductDetailsPage';
import { ProductsPage } from '../pages/Products/ProductsPage';
import { AdminRoute } from './AdminRoute';
import { CustomerRoute } from './CustomerRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/shop" element={<ProductsPage />} />
      <Route path="/category/:category" element={<ProductsPage />} />
      <Route path="/product/:id" element={<ProductDetailsPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route
        path="/checkout"
        element={
          <ProtectedRoute>
            <CheckoutPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <ForgotPasswordPage />
          </PublicRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicRoute>
            <ResetPasswordPage />
          </PublicRoute>
        }
      />

      <Route
        path="/account"
        element={
          <CustomerRoute>
            <AccountOverviewPage />
          </CustomerRoute>
        }
      />
      <Route
        path="/account/orders"
        element={
          <CustomerRoute>
            <OrdersPage />
          </CustomerRoute>
        }
      />
      <Route
        path="/account/orders/:id"
        element={
          <CustomerRoute>
            <OrderDetailsPage />
          </CustomerRoute>
        }
      />
      <Route
        path="/account/wishlist"
        element={
          <CustomerRoute>
            <WishlistPage />
          </CustomerRoute>
        }
      />
      <Route
        path="/account/notifications"
        element={
          <CustomerRoute>
            <NotificationsPage />
          </CustomerRoute>
        }
      />
      <Route
        path="/account/addresses"
        element={
          <CustomerRoute>
            <AddressesPage />
          </CustomerRoute>
        }
      />

      {/* Admin Dashboard, Analytics, Catalog, Orders, Payments & Reports Routes */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminDashboardPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <AdminRoute>
            <AdminReportsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/categories"
        element={
          <AdminRoute>
            <AdminCategoriesPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/coupons"
        element={
          <AdminRoute>
            <AdminCouponsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/reviews"
        element={
          <AdminRoute>
            <AdminReviewsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products"
        element={
          <AdminRoute>
            <AdminProductsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products/new"
        element={
          <AdminRoute>
            <AddProductPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products/:id"
        element={
          <AdminRoute>
            <AdminProductDetailPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products/:id/edit"
        element={
          <AdminRoute>
            <EditProductPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/inventory"
        element={
          <AdminRoute>
            <AdminInventoryPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <AdminRoute>
            <AdminOrdersPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/payments"
        element={
          <AdminRoute>
            <AdminPaymentsPage />
          </AdminRoute>
        }
      />

      <Route path="/unauthorized" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
