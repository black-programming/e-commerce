# 15-Phase Development Roadmap — E-Commerce Web Application

This roadmap breaks the entire build into 15 sequential, testable phases. Each phase builds cleanly on the previous ones.

---

## Phase 1: Project Planning & Architecture *(Current Phase)*
- **Objectives**: Define system architecture, database schema, REST APIs, security model, folder structure, and UI/UX guidelines.
- **Features**: Complete technical blueprint and documentation suite.
- **Dependencies**: None.
- **Expected Deliverables**: All 8 markdown files in `docs/` (`PROJECT_OVERVIEW.md` through `DEVELOPMENT_ROADMAP.md`) with Mermaid diagrams.
- **Testing Requirements**: Documentation consistency review across stack, schema, and endpoints.

## Phase 2: Workspace, Tooling & Environment Setup
- **Objectives**: Initialize `client/` (React + Vite + Tailwind CSS) and `server/` (Node.js + Express + Prisma) repositories and dev tooling.
- **Features**: ESLint/Prettier config, Tailwind theme tokens, `.env.example`, environment validator (`config/env.js`), health-check endpoint (`/api/v1/health`).
- **Dependencies**: Phase 1.
- **Expected Deliverables**: Runnable skeleton `client/` and `server/` apps with working dev proxy.
- **Testing Requirements**: Verify `GET /api/v1/health` returns `200 OK` and Vite renders the shell app.

## Phase 3: Database Schema, Migrations & Seeding
- **Objectives**: Implement all 15 PostgreSQL tables in `prisma/schema.prisma` and seed initial data.
- **Features**: Models, enums, relations, indexes, constraints, and idempotent `seed.js` (admin account, sample categories, sample products).
- **Dependencies**: Phase 2, running PostgreSQL instance.
- **Expected Deliverables**: Initial Prisma migration (`migrations/`) and working `npx prisma db seed`.
- **Testing Requirements**: Verify migration applies cleanly on a fresh DB and `seed.js` is idempotent.

## Phase 4: Authentication, RBAC & Security Middleware
- **Objectives**: Implement JWT access/refresh auth, bcrypt hashing, RBAC, rate limiting, and centralized error handling.
- **Features**: Register, login, admin login, refresh token rotation, logout, forgot/reset password via Nodemailer, `authenticate` & `authorizeRoles` middleware.
- **Dependencies**: Phase 3.
- **Expected Deliverables**: Auth routes, controllers, services, validators, and security middleware (`helmet`, `cors`, `rateLimit`).
- **Testing Requirements**: Integration tests for registration, login, token refresh, invalid credentials, expired tokens, and `403` on unauthorized role access.

## Phase 5: Frontend App Shell, Routing & Auth UI
- **Objectives**: Build `MainLayout`, `AuthLayout`, `AdminLayout`, ThemeToggle (light/dark), `AuthContext`, and Axios interceptors.
- **Features**: Login, Register, Forgot/Reset Password pages, `ProtectedRoute`, `AdminRoute`, and persistent session restoration.
- **Dependencies**: Phase 4.
- **Expected Deliverables**: Working client-side auth flow connected to backend `/api/v1/auth/*`.
- **Testing Requirements**: Manual/E2E verification of login, logout, token refresh on 401, and route guards.

## Phase 6: User Profile & Address Management
- **Objectives**: Enable customers to manage their profile details, password, and multiple shipping addresses.
- **Features**: Profile view/edit, Cloudinary avatar upload, password change, Address CRUD with default address toggle.
- **Dependencies**: Phase 5.
- **Expected Deliverables**: `/api/v1/users/*` backend + `ProfilePage` and `AddressesPage` frontend.
- **Testing Requirements**: API & UI tests for address ownership enforcement and default-address switching.

## Phase 7: Category & Product Catalog Backend (with Cloudinary)
- **Objectives**: Build admin-managed Category & Product CRUD with multi-image Cloudinary uploads and Inventory initialization.
- **Features**: Slug generation, soft deletes, image upload validation (MIME + size), public listing with search, multi-facet filtering, sorting, and pagination.
- **Dependencies**: Phase 4.
- **Expected Deliverables**: `/api/v1/products/*`, `/api/v1/categories/*`, `/api/v1/admin/products/*`, `/api/v1/admin/categories/*`.
- **Testing Requirements**: Integration tests for filter combinations, pagination bounds, and file upload rejection on invalid MIME/size.

## Phase 8: Storefront Catalog, Search & Product Detail UI
- **Objectives**: Build the customer-facing Home, Catalog, Search, and Product Detail pages following `UI_UX_GUIDELINES.md`.
- **Features**: Responsive product grid, checkbox filter sidebar, debounced search suggestions, PDP image gallery with zoom, stock badges, and mobile sticky buy bar.
- **Dependencies**: Phase 7.
- **Expected Deliverables**: `HomePage`, `CatalogPage`, `ProductDetailPage`, and reusable product components.
- **Testing Requirements**: Responsive layout checks at `390px` and `1440px`; verify zero console errors and accurate filter/sort URL sync.

## Phase 9: Shopping Cart & Wishlist
- **Objectives**: Implement persistent server-backed Cart and Wishlist with real-time stock validation.
- **Features**: Add/update/remove cart items, CartContext & CartDrawer, Wishlist toggle, move-to-cart, undo removal toast.
- **Dependencies**: Phase 8.
- **Expected Deliverables**: `/api/v1/cart/*`, `/api/v1/wishlist/*`, `CartPage`, `CartDrawer`, `WishlistPage`.
- **Testing Requirements**: Tests for quantity exceeding available stock, guest-to-auth prompt, and cart total accuracy.

## Phase 10: Coupons & Checkout Calculation Engine
- **Objectives**: Implement admin coupon management and authoritative server-side checkout summary calculation.
- **Features**: Percentage/fixed coupons, min order & usage limits, expiry checks, `/checkout/summary` endpoint, `CheckoutPage`.
- **Dependencies**: Phase 9.
- **Expected Deliverables**: Coupon APIs, Checkout summary API, `CheckoutPage` UI.
- **Testing Requirements**: Unit/integration tests for expired coupons, usage-limit enforcement, and discount capping.

## Phase 11: Order Placement & Razorpay Payment Integration
- **Objectives**: Implement atomic order creation, inventory reservation/deduction, Razorpay checkout, HMAC signature verification, and webhook handling.
- **Features**: Prisma `$transaction` order placement, Razorpay modal, `/payments/verify`, `/payments/webhook`, order confirmation emails via Nodemailer.
- **Dependencies**: Phase 10.
- **Expected Deliverables**: `/api/v1/orders/*`, `/api/v1/payments/*`, Razorpay client integration, email templates.
- **Testing Requirements**: Test signature verification (valid & tampered), webhook idempotency, and inventory rollback on cancellation.

## Phase 12: Order History & Real-Time Order Tracking (Socket.IO)
- **Objectives**: Enable customers to view past orders and track active order statuses in real time.
- **Features**: Authenticated Socket.IO rooms (`user:<id>`, `order:<id>`), live status stepper UI, order cancellation for eligible statuses.
- **Dependencies**: Phase 11.
- **Expected Deliverables**: Socket.IO server/client integration, `OrdersPage`, `OrderTrackingPage`.
- **Testing Requirements**: Verify real-time UI update when admin transitions order status without page refresh.

## Phase 13: Product Reviews & Ratings
- **Objectives**: Allow customers to rate and review products with verified-purchase detection.
- **Features**: 1–5 star ratings, review CRUD, automatic recalculation of `products.avg_rating` and `review_count`, rating breakdown UI.
- **Dependencies**: Phase 11.
- **Expected Deliverables**: `/api/v1/products/:productId/reviews`, `ReviewList`, and review submission form on PDP.
- **Testing Requirements**: Verify one-review-per-user constraint, verified-purchase flag accuracy, and aggregate rating updates.

## Phase 14: Admin Dashboard, Management & Sales Analytics
- **Objectives**: Build the full Admin portal for operations, inventory, users, payments, coupons, analytics, and settings.
- **Features**: KPI dashboard, sales trend charts, Product/Category/Inventory/Order/User/Payment/Coupon/Settings pages, low-stock alerts via Socket.IO.
- **Dependencies**: Phases 7–13.
- **Expected Deliverables**: All `/api/v1/admin/*` endpoints and `pages/admin/*` views.
- **Testing Requirements**: End-to-end admin workflow tests (create product → adjust stock → update order status → verify analytics totals).

## Phase 15: End-to-End QA, Performance Hardening & Deployment Readiness
- **Objectives**: Finalize automated tests, security audit, performance tuning, and production deployment configuration.
- **Features**: API integration test suite, frontend build optimization, production Docker/environment checklist, final `README.md` runbook.
- **Dependencies**: Phase 14.
- **Expected Deliverables**: Passing test suite, zero critical security/lint issues, production-ready repository.
- **Testing Requirements**: Full regression suite (auth, catalog, cart, checkout, payment verification, RBAC) and production build verification.
