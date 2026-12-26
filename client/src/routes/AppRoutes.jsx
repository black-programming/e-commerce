import { Route, Routes } from 'react-router-dom';
import { AccountOverviewPage } from '../pages/Account/AccountOverviewPage';
import { AddressesPage } from '../pages/Account/AddressesPage';
import { OrdersPage } from '../pages/Account/OrdersPage';
import { WishlistPage } from '../pages/Account/WishlistPage';
import { AddProductPage } from '../pages/Admin/AddProductPage';
import { AdminInventoryPage } from '../pages/Admin/AdminInventoryPage';
import { AdminProductDetailPage } from '../pages/Admin/AdminProductDetailPage';
import { AdminProductsPage } from '../pages/Admin/AdminProductsPage';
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
import { PublicRoute } from './PublicRoute';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/shop" element={<ProductsPage />} />
      <Route path="/category/:category" element={<ProductsPage />} />
      <Route path="/product/:id" element={<ProductDetailsPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />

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
        path="/account/wishlist"
        element={
          <CustomerRoute>
            <WishlistPage />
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

      {/* Admin Product & Inventory Management Routes */}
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

      <Route path="/unauthorized" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
