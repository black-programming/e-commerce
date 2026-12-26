# Project Overview — E-Commerce Web Application

## 1. Executive Summary

This document defines the product scope, target user roles, technology stack, and functional modules for a modern, scalable, full-stack **E-Commerce Web Application**. The platform is designed from the ground up with clean separation of concerns, production-grade security, and modular extensibility so that future capabilities (such as multi-vendor support, subscriptions, or mobile clients) can be added without re-architecting the core.

---

## 2. Target Roles

| Role | Description | Primary Capabilities |
| :--- | :--- | :--- |
| **Customer / User** | End-users browsing and purchasing products | Register/login, browse & search catalog, filter products, manage cart & wishlist, manage shipping addresses, apply coupons, checkout & pay via Razorpay, track orders in real time, submit product reviews. |
| **Admin** | Store administrators & operations managers | Secure admin login, view KPI dashboard & sales analytics, manage products, categories, & inventory, process & update orders, manage users & payments, configure coupons & application settings. |

---

## 3. Technology Stack

### Frontend
- **React.js** (with **Vite**): Component-based UI with fast HMR and optimized production bundling.
- **JavaScript (ES6+)**: Clean, modern JS without unnecessary build complexity.
- **Tailwind CSS**: Utility-first styling with design tokens for consistent spacing, typography, and light/dark theme readiness.
- **React Router**: Declarative client-side routing with protected and role-based route guards.
- **Context API**: Lightweight global state management for authentication, cart, wishlist, theme, and notifications.
- **Axios**: Centralized HTTP client with request/response interceptors for JWT attachment, error normalization, and token refresh handling.

### Backend
- **Node.js & Express.js**: Event-driven, non-blocking REST API server.
- **REST API Architecture**: Resource-oriented endpoints with standardized JSON envelopes and HTTP status codes.
- **JWT Authentication**: Stateless access/refresh token mechanism for session management.
- **bcrypt**: Adaptive password hashing with per-user salts.

### Database
- **PostgreSQL**: Relational ACID-compliant database for transactional integrity (orders, payments, inventory).
- **Prisma ORM**: Type-safe schema modeling, declarative migrations, and parameterized query execution.

### Additional Services
- **Cloudinary**: Cloud media management, CDN delivery, and automatic image optimization for product galleries.
- **Razorpay**: Payment gateway integration with server-side signature verification and webhook support.
- **Socket.IO**: Bidirectional real-time communication for live order status updates and low-stock/admin alerts.
- **Nodemailer**: Transactional email delivery (welcome emails, password resets, order confirmations, shipping updates).

---

## 4. Application Modules

### 4.1 Customer Modules

1. **Authentication**
   - Registration, login, logout, email verification, password reset (forgot/reset flow), and JWT session refresh.
2. **User Profile**
   - View and update personal details (name, phone, avatar), change password, and manage notification preferences.
3. **Product Catalog**
   - Paginated product grid/list views, featured collections, new arrivals, and category-based browsing.
4. **Product Details**
   - Multi-image gallery with zoom, SKU/pricing/discount display, stock availability badge, specifications, and related products.
5. **Product Search**
   - Debounced keyword search across product titles, descriptions, SKUs, and categories with instant suggestions.
6. **Product Filtering**
   - Multi-faceted filtering by category, price range, rating, availability (in-stock), and sorting (newest, price low-to-high, price high-to-low, top-rated).
7. **Shopping Cart**
   - Persistent server-backed cart (for authenticated users) with add/remove/update quantity, real-time stock validation, and subtotal calculation.
8. **Wishlist**
   - Save favorite products, move items directly from wishlist to cart, and persist across sessions.
9. **Checkout**
   - Multi-step or streamlined single-page checkout: shipping address selection, coupon code application & validation, order summary, and payment initiation.
10. **Address Management**
    - CRUD operations for multiple shipping addresses with a default address flag.
11. **Payment**
    - Razorpay order creation, client checkout modal, and strict server-side HMAC-SHA256 payment signature verification.
12. **Order History**
    - Paginated list of past and active orders with status badges, item summaries, and downloadable invoice/summary view.
13. **Order Tracking**
    - Step-by-step fulfillment timeline (`PENDING` → `CONFIRMED` → `PROCESSING` → `SHIPPED` → `DELIVERED` / `CANCELLED`) updated in real time via Socket.IO.
14. **Product Reviews**
    - Verified-purchase-aware star ratings (1–5) and written reviews, with aggregate rating calculation per product.

### 4.2 Admin Modules

1. **Admin Authentication**
   - Role-verified login (`ADMIN`) with strict route protection and audit logging.
2. **Admin Dashboard**
   - High-level KPI cards (total revenue, total orders, active users, low-stock alerts) and recent activity feed.
3. **Product Management**
   - Create, update, soft-delete, and toggle active/featured status of products; upload and reorder product images via Cloudinary.
4. **Category Management**
   - Hierarchical or flat category CRUD with slug generation, image assignment, and active status.
5. **Inventory Management**
   - Track stock quantities, reserved stock during checkout, low-stock thresholds, and manual stock adjustments with audit reasons.
6. **Order Management**
   - Filterable order queue, order detail inspection, status transitions, tracking number assignment, and cancellation/refund initiation.
7. **User Management**
   - View customer accounts, search/filter users, inspect order counts, and activate/suspend accounts.
8. **Payment Management**
   - View transaction logs, payment statuses (`PENDING`, `CAPTURED`, `FAILED`, `REFUNDED`), Razorpay payment IDs, and refund records.
9. **Coupon Management**
   - Create and manage discount codes (percentage or fixed amount), minimum order thresholds, usage limits, and expiry dates.
10. **Sales Analytics**
    - Revenue trends over time (daily/weekly/monthly), top-selling products, category breakdown, and conversion/order status metrics.
11. **Application Settings**
    - Store metadata, tax/shipping rate defaults, maintenance mode toggle, and notification configuration.

---

## 5. Non-Functional Requirements

- **Scalability**: Stateless REST APIs allow horizontal scaling behind a load balancer; Socket.IO can be backed by a Redis adapter when scaling to multiple instances.
- **Data Integrity**: Transactional operations (order placement, inventory deduction, payment confirmation) use Prisma `$transaction` to prevent race conditions and overselling.
- **Performance**: Database indexing on foreign keys, slugs, and filter columns; CDN-backed images via Cloudinary; paginated API responses.
- **Responsiveness & Accessibility**: Mobile-first responsive layouts, keyboard-navigable controls, and WCAG AA contrast compliance.
- **Maintainability**: Clear layered architecture, centralized error handling, schema validation at API boundaries, and comprehensive documentation.
