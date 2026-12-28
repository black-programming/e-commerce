# REST API Documentation — E-Commerce Web Application

Base URL: `/api`

## Standard Response Envelope

**Success:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**Paginated:**
```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [],
  "pagination": { "page": 1, "limit": 12, "total": 100, "totalPages": 9 }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Invalid email format" }],
  "timestamp": "2026-12-26T15:20:00.000Z"
}
```

---

## 1. Authentication APIs (`/api/v1/auth`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Register a new customer account | No | Public | **Req**: `{ name, email, password, phone? }` → **Res (201)**: `{ user, accessToken }` (+ HttpOnly refresh cookie) |
| `POST` | `/auth/login` | Authenticate user & issue tokens | No | Public | **Req**: `{ email, password }` → **Res (200)**: `{ user, accessToken }` (+ HttpOnly refresh cookie) |
| `POST` | `/auth/admin/login` | Authenticate admin with role verification | No | Public | **Req**: `{ email, password }` → **Res (200)**: `{ user, accessToken }` (403 if not `ADMIN`) |
| `POST` | `/auth/refresh` | Rotate refresh token & issue new access token | Cookie | Authenticated | **Req**: Refresh cookie → **Res (200)**: `{ accessToken }` |
| `POST` | `/auth/logout` | Revoke refresh token & clear cookie | Yes | Any | **Req**: Empty → **Res (200)**: `{ message: "Logged out" }` |
| `POST` | `/auth/forgot-password` | Send password reset email token | No | Public | **Req**: `{ email }` → **Res (200)**: Generic confirmation message |
| `POST` | `/auth/reset-password` | Reset password using email token | No | Public | **Req**: `{ token, newPassword }` → **Res (200)**: `{ message: "Password updated" }` |
| `GET` | `/auth/me` | Get current authenticated user profile | Yes | Any | **Res (200)**: `{ user }` |

---

## 2. User & Address APIs (`/api/v1/users`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/users/profile` | Fetch logged-in user's profile | Yes | CUSTOMER/ADMIN | **Res (200)**: `{ id, name, email, phone, avatarUrl, role }` |
| `PATCH` | `/users/profile` | Update name, phone, or avatar | Yes | CUSTOMER/ADMIN | **Req**: `{ name?, phone?, avatar? }` (multipart/JSON) → **Res (200)**: Updated `{ user }` |
| `PATCH` | `/users/password` | Change password while logged in | Yes | CUSTOMER/ADMIN | **Req**: `{ currentPassword, newPassword }` → **Res (200)**: `{ message }` |
| `GET` | `/users/addresses` | List saved shipping addresses | Yes | CUSTOMER | **Res (200)**: `Address[]` |
| `POST` | `/users/addresses` | Add a new shipping address | Yes | CUSTOMER | **Req**: `{ fullName, phone, addressLine1, addressLine2?, city, state, postalCode, country, label?, isDefault? }` → **Res (201)**: `Address` |
| `PATCH` | `/users/addresses/:id` | Update an existing address | Yes | CUSTOMER (Owner) | **Req**: Partial `Address` fields → **Res (200)**: Updated `Address` |
| `DELETE` | `/users/addresses/:id` | Delete a saved address | Yes | CUSTOMER (Owner) | **Res (200)**: `{ message }` |

---

## 3. Product APIs (`/api/v1/products`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/products` | Browse, search, filter, and sort products | No | Public | **Query**: `?q=&search=&category=&brand=&minPrice=&maxPrice=&minRating=&inStock=true&featured=true&sort=relevance\|newest\|oldest\|price_asc\|price_desc\|name_asc\|name_desc\|rating&page=1&limit=12` → **Res (200)**: `{ data: Product[], pagination }` |
| `GET` | `/products/search` | Search products by title, brand, SKU, description, or material | No | Public | **Query**: `?q=&page=1&limit=12` → **Res (200)**: `{ data: Product[], pagination }` |
| `GET` | `/products/brands` | List distinct active product brands for filter sidebar | No | Public | **Res (200)**: `string[]` |
| `GET` | `/products/:id` | Get full product details, gallery, specs, inventory, and variants | No | Public | **Res (200)**: `Product` |
| `GET` | `/products/:id/related` | Get related active products (same category or brand, excluding self) | No | Public | **Query**: `?limit=4` → **Res (200)**: `Product[]` |

---

## 4. Category APIs (`/api/v1/categories`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/categories` | List all active categories (tree or flat) | No | Public | **Res (200)**: `Category[]` |
| `GET` | `/categories/:slug` | Get category details & subcategories | No | Public | **Res (200)**: `{ category, children }` |

---

## 5. Cart APIs (`/api/v1/cart`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/cart` | Get current user's cart with live stock & integer-paise totals | Yes | Authenticated | **Res (200)**: `{ id, items, itemCount, totalQuantity, subtotal }` |
| `POST` | `/cart/items` | Add product to cart or increment existing item quantity | Yes | Authenticated | **Req**: `{ productId, quantity }` → **Res (200)**: Updated `Cart` |
| `PATCH` | `/cart/items/:itemId` | Update quantity of a cart item (stock-validated) | Yes | Authenticated (Owner) | **Req**: `{ quantity }` → **Res (200)**: Updated `Cart` |
| `DELETE` | `/cart/items/:itemId` | Remove an item from cart | Yes | Authenticated (Owner) | **Res (200)**: Updated `Cart` |
| `DELETE` | `/cart` | Clear entire shopping cart | Yes | Authenticated | **Res (200)**: Empty `Cart` |
| `POST` | `/cart/merge` | Merge guest `localStorage` cart on login, clamping to stock | Yes | Authenticated | **Req**: `{ items: [{ productId, quantity }] }` → **Res (200)**: `{ cart, mergedCount, skippedItems }` |

---

## 6. Wishlist APIs (`/api/v1/wishlist`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/wishlist` | Get user's saved wishlist items | Yes | CUSTOMER | **Res (200)**: `{ items: WishlistItem[] }` |
| `POST` | `/wishlist/items` | Add product to wishlist | Yes | CUSTOMER | **Req**: `{ productId }` → **Res (201)**: Updated `Wishlist` |
| `DELETE` | `/wishlist/items/:productId` | Remove product from wishlist | Yes | CUSTOMER (Owner) | **Res (200)**: Updated `Wishlist` |
| `POST` | `/wishlist/items/:productId/move-to-cart` | Move wishlist item directly to cart | Yes | CUSTOMER (Owner) | **Res (200)**: `{ cart, wishlist }` |

---

## 7. Checkout APIs (`/api/v1/checkout`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/addresses` | List authenticated user's saved addresses | Yes | Authenticated | **Res (200)**: `Address[]` (ordered by `isDefault DESC`) |
| `GET` | `/addresses/:id` | Get a single owned address | Yes | Owner | **Res (200)**: `Address` |
| `POST` | `/addresses` | Create address (`HOME`/`WORK`/`OTHER`, optional landmark & alt phone) | Yes | Authenticated | **Req**: `Address` payload → **Res (201)**: `Address` |
| `PUT` | `/addresses/:id` | Update an owned address | Yes | Owner | **Req**: Partial `Address` → **Res (200)**: Updated `Address` |
| `PATCH` | `/addresses/:id/default` | Set address as default (clears others atomically) | Yes | Owner | **Res (200)**: Updated `Address` |
| `DELETE` | `/addresses/:id` | Delete address (promotes another if deleted was default) | Yes | Owner | **Res (200)**: `{ message }` |
| `GET` | `/checkout/shipping-methods` | List configured delivery options (`STANDARD`, `EXPRESS`) | No | Public | **Res (200)**: `ShippingMethod[]` |
| `POST` | `/checkout/validate` | Authoritatively validate cart, address, shipping, and coupon | Yes | Authenticated | **Req**: `{ addressId, shippingMethod, couponCode? }` → **Res (200)**: `{ items, address, shippingMethod, appliedCoupon, subtotal, discount, shippingFee, tax, total, currency }` |
| `GET` | `/coupons/available` | Discover active, unexpired coupons | No | Public | **Res (200)**: `Coupon[]` |
| `POST` | `/coupons/validate` | Validate coupon code against user's live DB cart subtotal | Yes | Authenticated | **Req**: `{ code }` → **Res (200)**: `{ valid, coupon, discount, subtotal }` |

---

## 8. Order APIs (`/api/v1/orders`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Place order atomically with idempotency key, snapshots & stock deduction | Yes | Authenticated | **Headers**: `Idempotency-Key?` **Req**: `{ addressId, shippingMethod, couponCode?, notes? }` → **Res (201/200)**: `Order` |
| `GET` | `/orders` | List authenticated customer's orders (paginated + status filter) | Yes | Authenticated | **Query**: `?status=&page=1&limit=10` → **Res (200)**: `{ data: Order[], pagination }` |
| `GET` | `/orders/:id` | Get historical snapshot details of an owned order | Yes | Owner | **Res (200)**: `Order` |
| `GET` | `/orders/:id/tracking` | Get 7-stage fulfillment timeline & status history | Yes | Owner | **Res (200)**: `{ orderId, orderNumber, status, timeline, history }` |
| `POST` | `/orders/:id/cancel` | Cancel eligible order (`PENDING`/`CONFIRMED`/`PROCESSING`) & restore stock once | Yes | Owner | **Req**: `{ reason? }` → **Res (200)**: Updated `Order` |
| `POST` | `/orders/:id/return` | Submit return request for a `DELIVERED` order | Yes | Owner | **Req**: `{ reason }` → **Res (200)**: Updated `Order` |
| `GET` | `/admin/orders/stats` | Get order status KPI counts | Yes | ADMIN | **Res (200)**: `{ totalOrders, pendingOrders, processingOrders, shippedOrders, deliveredOrders, cancelledOrders }` |
| `GET` | `/admin/orders` | List all orders with search, status & date-range filters | Yes | ADMIN | **Query**: `?search=&status=&fromDate=&toDate=&page=1` → **Res (200)**: `{ data: Order[], pagination }` |
| `GET` | `/admin/orders/:id` | Get full admin order detail | Yes | ADMIN | **Res (200)**: `Order` |
| `PATCH` | `/admin/orders/:id/status` | Transition order status (enforcing valid lifecycle) & log history | Yes | ADMIN | **Req**: `{ status, note? }` → **Res (200)**: Updated `Order` |

---

## 9. Payment APIs (`/api/v1/payments`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/payments/create-order` | Create Razorpay order for an existing pending order | Yes | CUSTOMER (Owner) | **Req**: `{ orderId }` → **Res (200)**: `{ razorpayOrderId, amount, currency, keyId }` |
| `POST` | `/payments/verify` | Verify Razorpay HMAC signature & confirm order | Yes | CUSTOMER (Owner) | **Req**: `{ orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }` → **Res (200)**: `{ order, payment }` |
| `POST` | `/payments/webhook` | Receive asynchronous Razorpay webhook events | Signature | Razorpay | **Req**: Raw webhook payload + `X-Razorpay-Signature` → **Res (200)**: `{ received: true }` |

---

## 10. Review APIs (`/api/v1/reviews`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/products/:productId/reviews` | List paginated reviews & rating breakdown | No | Public | **Query**: `?page=1&limit=10&sort=newest\|highest\|lowest` → **Res (200)**: `{ items, ratingBreakdown, meta }` |
| `POST` | `/products/:productId/reviews` | Submit a product review | Yes | CUSTOMER | **Req**: `{ rating, title?, comment? }` → **Res (201)**: `Review` |
| `PATCH` | `/reviews/:id` | Edit own review | Yes | CUSTOMER (Owner) | **Req**: `{ rating?, title?, comment? }` → **Res (200)**: Updated `Review` |
| `DELETE` | `/reviews/:id` | Soft-delete own review (or any review by Admin) | Yes | Owner / ADMIN | **Res (200)**: `{ message }` |

---

## 11. Coupon APIs (`/api/v1/coupons` & `/api/v1/admin/coupons`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/coupons/validate` | Validate coupon code against current cart | Yes | CUSTOMER | **Req**: `{ code, subtotal }` → **Res (200)**: `{ valid, discountAmount, coupon }` |
| `GET` | `/admin/coupons` | List all coupons | Yes | ADMIN | **Res (200)**: `{ items: Coupon[], meta }` |
| `POST` | `/admin/coupons` | Create a new coupon | Yes | ADMIN | **Req**: `{ code, discountType, discountValue, minOrderAmount, maxDiscountAmount?, usageLimit?, startsAt, expiresAt }` → **Res (201)**: `Coupon` |
| `PATCH` | `/admin/coupons/:id` | Update coupon status or limits | Yes | ADMIN | **Req**: Partial `Coupon` fields → **Res (200)**: Updated `Coupon` |
| `DELETE` | `/admin/coupons/:id` | Soft-delete a coupon | Yes | ADMIN | **Res (200)**: `{ message }` |

---

## 12. Admin Management APIs (`/api/v1/admin`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/admin/products/stats` | Get total, active, inactive, low-stock & out-of-stock counts | Yes | ADMIN | **Res (200)**: `{ totalProducts, activeProducts, inactiveProducts, outOfStockProducts, lowStockProducts }` |
| `POST` | `/products` | Create product with optional variants & initial inventory | Yes | ADMIN | **Req**: `{ title, sku, categoryId, price, stockQuantity, variants?, ... }` → **Res (201)**: `Product` |
| `PUT` | `/products/:id` | Update product details & inventory | Yes | ADMIN | **Req**: Partial `Product` → **Res (200)**: Updated `Product` |
| `PATCH` | `/products/:id/status` | Toggle product active/inactive status | Yes | ADMIN | **Req**: `{ isActive }` → **Res (200)**: Updated `Product` |
| `DELETE` | `/products/:id` | Soft-delete product (preserving historical orders) | Yes | ADMIN | **Res (200)**: `{ message }` |
| `POST` | `/products/:id/images` | Upload or replace product images via Cloudinary (`multipart/form-data`) | Yes | ADMIN | **Req**: `images[]`, `replaceImageId?`, `makePrimary?` → **Res (201)**: `ProductImage[]` |
| `PATCH` | `/products/:id/images/reorder` | Reorder gallery & set primary image | Yes | ADMIN | **Req**: `{ imageIds, primaryImageId? }` → **Res (200)**: `ProductImage[]` |
| `DELETE` | `/products/:id/images/:imageId` | Delete product image & remove Cloudinary asset | Yes | ADMIN | **Res (200)**: `{ message }` |
| `POST` | `/products/:id/variants` | Add optional product variant | Yes | ADMIN | **Req**: `{ name, sku, price, stockQuantity }` → **Res (201)**: `ProductVariant` |
| `GET` | `/admin/inventory` | List inventory with low-stock / out-of-stock filters | Yes | ADMIN | **Query**: `?stockStatus=all\|in_stock\|low_stock\|out_of_stock&page=1` → **Res (200)**: `{ data, pagination }` |
| `PATCH` | `/admin/inventory/:id` | Adjust stock & log `InventoryMovement` | Yes | ADMIN | **Req**: `{ stockQuantity? \| adjustment?, lowStockThreshold?, type, reason? }` → **Res (200)**: `Inventory` |
| `GET` | `/admin/inventory/:id/history` | Get inventory movement audit history | Yes | ADMIN | **Res (200)**: `{ product, movements }` |
| `POST` | `/admin/categories` | Create category | Yes | ADMIN | **Req**: `{ name, description?, parentId?, image? }` → **Res (201)**: `Category` |
| `PATCH` | `/admin/categories/:id` | Update category | Yes | ADMIN | **Req**: Partial `Category` → **Res (200)**: Updated `Category` |
| `DELETE` | `/admin/categories/:id` | Soft-delete category | Yes | ADMIN | **Res (200)**: `{ message }` |
| `GET` | `/admin/inventory` | List inventory & low-stock items | Yes | ADMIN | **Query**: `?lowStockOnly=true&page=1` → **Res (200)**: `{ items, meta }` |
| `PATCH` | `/admin/inventory/:productId` | Adjust stock quantity or low-stock threshold | Yes | ADMIN | **Req**: `{ stockQuantity?, lowStockThreshold? }` → **Res (200)**: `Inventory` |
| `GET` | `/admin/orders` | List all orders with status/date filters | Yes | ADMIN | **Query**: `?status=&search=&page=1` → **Res (200)**: `{ items, meta }` |
| `PATCH` | `/admin/orders/:id/status` | Update order status & tracking number (emits Socket.IO) | Yes | ADMIN | **Req**: `{ status, trackingNumber? }` → **Res (200)**: Updated `Order` |
| `GET` | `/admin/users` | List customers with search & pagination | Yes | ADMIN | **Query**: `?q=&isActive=&page=1` → **Res (200)**: `{ items, meta }` |
| `PATCH` | `/admin/users/:id/status` | Activate or suspend a user account | Yes | ADMIN | **Req**: `{ isActive }` → **Res (200)**: Updated `User` |
| `GET` | `/admin/payments` | List all payment transactions | Yes | ADMIN | **Query**: `?status=&page=1` → **Res (200)**: `{ items, meta }` |
| `GET` | `/admin/settings` | Get application store settings | Yes | ADMIN | **Res (200)**: `Settings` |
| `PATCH` | `/admin/settings` | Update store settings (tax rate, shipping fee, etc.) | Yes | ADMIN | **Req**: Partial `Settings` → **Res (200)**: Updated `Settings` |

---

## 13. Analytics APIs (`/api/v1/admin/analytics`)

| Method | Endpoint | Purpose | Auth | Role | Request / Response (High-Level) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/admin/analytics/sales` | Revenue & order volume time-series | Yes | ADMIN | **Query**: `?period=7d\|30d\|90d\|1y` → **Res (200)**: `{ series: [{ date, revenue, orders }] }` |
| `GET` | `/admin/analytics/top-products` | Best-selling products by revenue & units | Yes | ADMIN | **Query**: `?limit=10` → **Res (200)**: `TopProduct[]` |
| `GET` | `/admin/analytics/categories` | Revenue breakdown by category | Yes | ADMIN | **Res (200)**: `[{ category, revenue, orderCount }]` |

---

## 15. Payment Gateway APIs (Phase 11 — Razorpay)

### Customer Payment Endpoints
| Method | Endpoint | Purpose | Auth | Role | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/payments/create-order` | Create or reuse a Razorpay order for an existing unpaid E-Commerce order | Yes | CUSTOMER/ADMIN | Reads authoritative `order.totalAmount` from PostgreSQL; supports `Idempotency-Key` |
| `POST` | `/payments/verify` | Verify Razorpay checkout signature (`razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`) | Yes | CUSTOMER/ADMIN | Constant-time HMAC-SHA256 verification + optional Razorpay API fetch |
| `POST` | `/payments/failure` | Record client-reported failure or modal dismissal without overwriting paid orders | Yes | CUSTOMER/ADMIN | Sets attempt to `FAILED` or `CANCELLED` |
| `GET` | `/payments` | Paginated payment history for authenticated user | Yes | CUSTOMER/ADMIN | Supports `page`, `limit`, `status` |
| `GET` | `/payments/:id` | Single payment details (ownership enforced) | Yes | CUSTOMER/ADMIN | Includes refund history |
| `GET` | `/orders/:id/payment` | Payment summary & retry eligibility for an order | Yes | CUSTOMER/ADMIN | Ownership enforced |

### Webhook Endpoint
| Method | Endpoint | Purpose | Auth | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/webhooks/razorpay` | Receive Razorpay webhook events | HMAC Signature (`x-razorpay-signature`) | Uses raw JSON body (`express.raw`) before `express.json()`; idempotent via `payment_events.event_id` |

Supported events: `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`.

### Admin Payment & Refund Endpoints
| Method | Endpoint | Purpose | Auth | Role |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/admin/payments/stats` | Payment KPI summary (total, captured, pending, failed, refunded, captured sum) | Yes | ADMIN |
| `GET` | `/admin/payments` | Search, filter (`status`, `startDate`, `endDate`), paginate all payments | Yes | ADMIN |
| `GET` | `/admin/payments/:id` | Full payment details, refunds, and webhook audit events | Yes | ADMIN |
| `POST` | `/admin/payments/:id/refund` | Initiate full or partial refund via Razorpay SDK | Yes | ADMIN |

### Razorpay Dashboard Setup (Test Mode)
1. Create a Razorpay account and switch to **Test Mode**.
2. Generate API Keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) and add them to `server/.env`. Set `VITE_RAZORPAY_KEY_ID` (public Key ID only) in `client/.env`.
3. Under **Account & Settings → Webhooks**, add `https://<your-public-domain>/api/webhooks/razorpay`, set a strong secret matching `RAZORPAY_WEBHOOK_SECRET`, and subscribe to `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, and `refund.failed`.

---

## 16. Admin Dashboard, Business Analytics & Reports APIs (Phase 12)

All endpoints require `authenticateUser` + `authorizeRoles(ADMIN)`.

| Method | Endpoint | Purpose | Query Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/dashboard/overview` | KPI cards with comparison-period % change | `range`, `startDate`, `endDate` |
| `GET` | `/admin/dashboard/recent-activity` | Combined real event feed (orders, payments, customers, inventory, refunds) | `limit` |
| `GET` | `/admin/analytics/sales` | Daily/weekly/monthly sales trend (fills zero-sales buckets) | `range`, `interval`, `startDate`, `endDate` |
| `GET` | `/admin/analytics/revenue` | Gross sales, discounts, tax, shipping, captured revenue, refunds & net revenue | `range`, `startDate`, `endDate` |
| `GET` | `/admin/analytics/orders` | Order status distribution & recent orders | `range`, `limit`, `startDate`, `endDate` |
| `GET` | `/admin/analytics/products` | Product status counts, top-selling products & low-stock items | `range`, `limit`, `startDate`, `endDate` |
| `GET` | `/admin/analytics/inventory` | Total stock, low/out-of-stock counts & recent movements | `limit` |
| `GET` | `/admin/analytics/customers` | Total/new/repeat customers, top customers & safe recent registrations | `range`, `limit`, `startDate`, `endDate` |
| `GET` | `/admin/analytics/payments` | Payment attempt counts, status distribution, captured & refund totals | `range`, `limit`, `startDate`, `endDate` |
| `GET` | `/admin/reports/:type` | Report generation (`sales`, `orders`, `products`, `inventory`, `customers`, `payments`) | `range`, `startDate`, `endDate`, `format=json\|csv` |

### KPI & Revenue Calculation Rules
- **Captured Revenue**: Sum of `payments.amount` where status is in `['CAPTURED', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED']`. Failed/pending/cancelled attempts are excluded.
- **Refunds**: Sum of `refunds.amount` where `status = 'PROCESSED'`.
- **Net Revenue**: `max(0, Captured Revenue - Processed Refunds)`.
- **Gross Sales**: Sum of `orders.subtotal` for non-cancelled orders.
- **Average Order Value (AOV)**: Sum of `orders.totalAmount` divided by count of non-cancelled orders.
- **Percentage Changes**: Computed against an equal-length preceding window and returned as `null` when previous period data is `0`.
- **CSV Export**: Formula-injection characters (`=`, `+`, `-`, `@`, tab, CR) are neutralized with a leading single quote.

---

## 17. Advanced E-Commerce APIs (Phase 13)

### Wishlist
- `GET /api/wishlist` — Retrieve authenticated customer's wishlist
- `POST /api/wishlist/items` — Add product (`{ productId }`, duplicate-safe)
- `DELETE /api/wishlist/items/:itemId` — Remove item
- `DELETE /api/wishlist` — Clear wishlist

### Product Reviews & Ratings
- `GET /api/products/:productId/reviews` — Public paginated approved reviews with rating summary & distribution
- `POST /api/products/:productId/reviews` — Verified-purchase review submission (requires `DELIVERED` order)
- `PUT /api/reviews/:reviewId` — Edit own review
- `DELETE /api/reviews/:reviewId` — Delete own review (or admin)
- `GET /api/admin/reviews` — Admin list with stats, search & status filters
- `PATCH /api/admin/reviews/:reviewId/status` — Admin moderate (`APPROVED`, `PENDING`, `HIDDEN`) & recalculate product rating

### Notifications (Private REST In-App)
- `GET /api/notifications` — Paginated customer notifications
- `GET /api/notifications/unread-count` — Unread count for Navbar bell
- `PATCH /api/notifications/:notificationId/read` — Mark single read
- `PATCH /api/notifications/read-all` — Mark all read
- `DELETE /api/notifications/:notificationId` — Delete notification

### Recently Viewed & Recommendations
- `GET /api/recently-viewed` — Customer viewing history (max 12)
- `POST /api/recently-viewed/:productId` — Record view (duplicate-safe, moves to top)
- `DELETE /api/recently-viewed` — Clear history
- `GET /api/recommendations` — Rule-based recommendations using wishlist, purchase history & featured/rating fallback



