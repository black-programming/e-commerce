# Database Schema Design — PostgreSQL & Prisma ORM

## 1. Design Principles

- **Engine**: PostgreSQL (ACID-compliant relational storage).
- **ORM**: Prisma ORM (declarative `schema.prisma`, versioned migrations, parameterized queries).
- **Primary Keys**: `UUID` (`@default(uuid())`) for public-facing entities (`users`, `orders`, `products`, etc.) to prevent ID enumeration, or `UUID` consistently across all 15 tables.
- **Monetary Values**: Stored in `DECIMAL(12, 2)` (or integer minor units/paise) — this design uses `DECIMAL(12, 2)` with `CHECK` constraints (`>= 0`) for clarity and precision.
- **Timestamps**: Every table includes `created_at` (`TIMESTAMPTZ`, default `now()`) and `updated_at` (`TIMESTAMPTZ`, auto-updated via Prisma `@updatedAt`).
- **Soft-Delete Strategy**: Business-critical historical entities (`users`, `categories`, `products`, `reviews`, `coupons`) use a nullable `deleted_at` (`TIMESTAMPTZ`) column alongside `is_active` (`BOOLEAN`) so order history and audit trails remain intact when items or accounts are deactivated.

---

## 2. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "holds"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "requests"
    USERS ||--o{ ADDRESSES : "has"
    USERS ||--|| CARTS : "owns"
    USERS ||--|| WISHLISTS : "owns"
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ REVIEWS : "writes"

    CATEGORIES ||--o{ CATEGORIES : "parent of"
    CATEGORIES ||--o{ PRODUCTS : "contains"

    PRODUCTS ||--|| INVENTORY : "tracks"
    PRODUCTS ||--o{ PRODUCT_IMAGES : "has"
    PRODUCTS ||--o{ PRODUCT_VARIANTS : "has"
    INVENTORY ||--o{ INVENTORY_MOVEMENTS : "logs"
    PRODUCTS ||--o{ REVIEWS : "receives"
    PRODUCTS ||--o{ CART_ITEMS : "in"
    PRODUCTS ||--o{ WISHLIST_ITEMS : "in"
    PRODUCTS ||--o{ ORDER_ITEMS : "ordered in"

    CARTS ||--o{ CART_ITEMS : "contains"
    WISHLISTS ||--o{ WISHLIST_ITEMS : "contains"

    COUPONS ||--o{ ORDERS : "applied to"
    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ PAYMENTS : "paid via"
    ORDERS ||--o{ REFUNDS : "refunded via"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "tracks"
    PAYMENTS ||--o{ REFUNDS : "has"
    PAYMENTS ||--o{ PAYMENT_EVENTS : "logs"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ RECENTLY_VIEWED : "views"
    PRODUCTS ||--o{ RECENTLY_VIEWED : "viewed by"
```

---

## 3. Relationship Summary

### One-to-One (1:1)
- `users` ↔ `carts`: Each registered user has at most one active shopping cart (`carts.user_id` is `UNIQUE`).
- `users` ↔ `wishlists`: Each registered user has at most one wishlist (`wishlists.user_id` is `UNIQUE`).
- `products` ↔ `inventory`: Each product has a dedicated inventory record (`inventory.product_id` is `UNIQUE`) to isolate high-frequency stock updates from product catalog reads.

### One-to-Many (1:N)
- `users` → `addresses`: A user can save multiple shipping addresses.
- `users` → `orders`: A user can place many orders over time.
- `users` → `reviews`: A user can write many product reviews.
- `categories` → `categories`: Self-referencing `parent_id` supports nested categories/subcategories.
- `categories` → `products`: A category groups many products.
- `products` → `product_images`: A product can have multiple gallery images with sort order and primary flag.
- `products` → `reviews`: A product can receive many reviews.
- `orders` → `order_items`: An order contains one or more line items.
- `orders` → `payments`: An order can have one or more payment attempts (supporting failed/retried Razorpay transactions).
- `coupons` → `orders`: A coupon can be applied to many orders (subject to usage limits).

### Many-to-Many (M:N)
- `carts` ↔ `products` via `cart_items` (unique composite `(cart_id, product_id)`).
- `wishlists` ↔ `products` via `wishlist_items` (unique composite `(wishlist_id, product_id)`).
- `orders` ↔ `products` via `order_items` (captures historical price/title snapshot at purchase time).

---

## 4. Table Definitions

### 1. `users`
Stores customer and admin accounts.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK`, default `uuid()` | |
| `name` | `VARCHAR(120)` | `NOT NULL` | |
| `email` | `VARCHAR(255)` | `UNIQUE`, `NOT NULL` | Indexed |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | bcrypt hash |
| `phone` | `VARCHAR(20)` | `NULL` | |
| `avatar_url` | `TEXT` | `NULL` | Cloudinary URL |
| `role` | `ENUM('CUSTOMER','ADMIN')` | `NOT NULL`, default `'CUSTOMER'` | |
| `is_verified` | `BOOLEAN` | `NOT NULL`, default `false` | Email verification |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `true` | Admin suspension flag |
| `refresh_token_hash` | `TEXT` | `NULL` | Hashed refresh token |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft delete |

**Indexes**: `idx_users_email` (`email`), `idx_users_role` (`role`).

---

### 2. `addresses`
Stores customer shipping addresses.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `user_id` | `UUID` | `FK -> users(id) ON DELETE CASCADE`, `NOT NULL` | |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | |
| `phone` | `VARCHAR(20)` | `NOT NULL` | |
| `address_line1` | `VARCHAR(255)` | `NOT NULL` | |
| `address_line2` | `VARCHAR(255)` | `NULL` | |
| `city` | `VARCHAR(100)` | `NOT NULL` | |
| `state` | `VARCHAR(100)` | `NOT NULL` | |
| `postal_code` | `VARCHAR(20)` | `NOT NULL` | |
| `country` | `VARCHAR(100)` | `NOT NULL`, default `'India'` | |
| `label` | `VARCHAR(40)` | `NULL` | e.g., Home, Work |
| `is_default` | `BOOLEAN` | `NOT NULL`, default `false` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes**: `idx_addresses_user_id` (`user_id`).

---

### 3. `categories`
Stores product categories with optional parent hierarchy.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `name` | `VARCHAR(100)` | `NOT NULL` | |
| `slug` | `VARCHAR(120)` | `UNIQUE`, `NOT NULL` | URL-friendly identifier |
| `description` | `TEXT` | `NULL` | |
| `image_url` | `TEXT` | `NULL` | Cloudinary URL |
| `parent_id` | `UUID` | `FK -> categories(id) ON DELETE SET NULL`, `NULL` | Self-reference |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `true` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft delete |

**Indexes**: `idx_categories_slug` (`slug`), `idx_categories_parent_id` (`parent_id`).

---

### 4. `products`
Stores core product catalog metadata.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `category_id` | `UUID` | `FK -> categories(id) ON DELETE RESTRICT`, `NOT NULL` | |
| `title` | `VARCHAR(200)` | `NOT NULL` | |
| `slug` | `VARCHAR(220)` | `UNIQUE`, `NOT NULL` | |
| `sku` | `VARCHAR(80)` | `UNIQUE`, `NOT NULL` | |
| `description` | `TEXT` | `NOT NULL` | |
| `price` | `DECIMAL(12,2)` | `NOT NULL`, `CHECK (price >= 0)` | Selling price |
| `compare_at_price` | `DECIMAL(12,2)` | `NULL`, `CHECK (compare_at_price >= 0)` | Original MRP for discount display |
| `brand` | `VARCHAR(100)` | `NULL` | |
| `attributes` | `JSONB` | `NULL` | Flexible specs (color, size, weight) |
| `avg_rating` | `DECIMAL(3,2)` | `NOT NULL`, default `0.00` | Denormalized for fast sorting |
| `review_count` | `INTEGER` | `NOT NULL`, default `0` | |
| `is_featured` | `BOOLEAN` | `NOT NULL`, default `false` | |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `true` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft delete |

**Indexes**: `idx_products_category_id` (`category_id`), `idx_products_slug` (`slug`), `idx_products_price` (`price`), `idx_products_active_featured` (`is_active`, `is_featured`).

---

### 5. `product_images`
Stores multiple images per product hosted on Cloudinary.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `product_id` | `UUID` | `FK -> products(id) ON DELETE CASCADE`, `NOT NULL` | |
| `url` | `TEXT` | `NOT NULL` | Cloudinary secure URL |
| `public_id` | `VARCHAR(255)` | `NOT NULL` | Cloudinary public ID for deletion |
| `alt_text` | `VARCHAR(200)` | `NULL` | Accessibility text |
| `is_primary` | `BOOLEAN` | `NOT NULL`, default `false` | |
| `sort_order` | `INTEGER` | `NOT NULL`, default `0` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes**: `idx_product_images_product_id` (`product_id`).

---

### 6. `inventory`
Tracks stock levels separately from product metadata for transactional locking.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `product_id` | `UUID` | `FK -> products(id) ON DELETE CASCADE`, `UNIQUE`, `NOT NULL` | 1:1 with products |
| `stock_quantity` | `INTEGER` | `NOT NULL`, `CHECK (stock_quantity >= 0)` | Available units |
| `reserved_quantity` | `INTEGER` | `NOT NULL`, default `0`, `CHECK (reserved_quantity >= 0)` | Held during pending checkout |
| `low_stock_threshold` | `INTEGER` | `NOT NULL`, default `5` | Triggers admin alert |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes**: `idx_inventory_product_id` (`product_id`).

---

### 7. `carts`
Stores one active shopping cart per user.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `user_id` | `UUID` | `FK -> users(id) ON DELETE CASCADE`, `UNIQUE`, `NOT NULL` | 1:1 with users |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

---

### 8. `cart_items`
Join table between `carts` and `products`.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `cart_id` | `UUID` | `FK -> carts(id) ON DELETE CASCADE`, `NOT NULL` | |
| `product_id` | `UUID` | `FK -> products(id) ON DELETE CASCADE`, `NOT NULL` | |
| `quantity` | `INTEGER` | `NOT NULL`, `CHECK (quantity > 0)` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Constraints**: `UNIQUE (cart_id, product_id)`.
**Indexes**: `idx_cart_items_cart_id` (`cart_id`).

---

### 9. `wishlists`
Stores one wishlist per user.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `user_id` | `UUID` | `FK -> users(id) ON DELETE CASCADE`, `UNIQUE`, `NOT NULL` | 1:1 with users |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

---

### 10. `wishlist_items`
Join table between `wishlists` and `products`.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `wishlist_id` | `UUID` | `FK -> wishlists(id) ON DELETE CASCADE`, `NOT NULL` | |
| `product_id` | `UUID` | `FK -> products(id) ON DELETE CASCADE`, `NOT NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Constraints**: `UNIQUE (wishlist_id, product_id)`.

---

### 11. `coupons`
Stores promotional discount codes managed by admins.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `code` | `VARCHAR(50)` | `UNIQUE`, `NOT NULL` | Uppercase code |
| `discount_type` | `ENUM('PERCENTAGE','FIXED')` | `NOT NULL` | |
| `discount_value` | `DECIMAL(10,2)` | `NOT NULL`, `CHECK (discount_value > 0)` | |
| `min_order_amount` | `DECIMAL(12,2)` | `NOT NULL`, default `0` | |
| `max_discount_amount` | `DECIMAL(12,2)` | `NULL` | Cap for percentage coupons |
| `usage_limit` | `INTEGER` | `NULL` | Null = unlimited |
| `used_count` | `INTEGER` | `NOT NULL`, default `0` | |
| `starts_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `true` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft delete |

**Indexes**: `idx_coupons_code` (`code`).

---

### 12. `orders`
Stores customer orders with immutable address and pricing snapshots.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `order_number` | `VARCHAR(40)` | `UNIQUE`, `NOT NULL` | Human-readable (e.g., `ORD-2026-000123`) |
| `user_id` | `UUID` | `FK -> users(id) ON DELETE RESTRICT`, `NOT NULL` | |
| `coupon_id` | `UUID` | `FK -> coupons(id) ON DELETE SET NULL`, `NULL` | |
| `shipping_address` | `JSONB` | `NOT NULL` | Snapshot of address at order time |
| `subtotal` | `DECIMAL(12,2)` | `NOT NULL`, `CHECK (subtotal >= 0)` | |
| `discount_amount` | `DECIMAL(12,2)` | `NOT NULL`, default `0` | |
| `tax_amount` | `DECIMAL(12,2)` | `NOT NULL`, default `0` | |
| `shipping_fee` | `DECIMAL(12,2)` | `NOT NULL`, default `0` | |
| `total_amount` | `DECIMAL(12,2)` | `NOT NULL`, `CHECK (total_amount >= 0)` | |
| `status` | `ENUM('PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED')` | `NOT NULL`, default `'PENDING'` | |
| `tracking_number` | `VARCHAR(100)` | `NULL` | Courier tracking ID |
| `notes` | `TEXT` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes**: `idx_orders_user_id` (`user_id`), `idx_orders_status` (`status`), `idx_orders_created_at` (`created_at`).

---

### 13. `order_items`
Stores line items for each order with historical product snapshots.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `order_id` | `UUID` | `FK -> orders(id) ON DELETE CASCADE`, `NOT NULL` | |
| `product_id` | `UUID` | `FK -> products(id) ON DELETE RESTRICT`, `NOT NULL` | |
| `product_title` | `VARCHAR(200)` | `NOT NULL` | Snapshot at purchase |
| `product_image` | `TEXT` | `NULL` | Snapshot URL |
| `unit_price` | `DECIMAL(12,2)` | `NOT NULL`, `CHECK (unit_price >= 0)` | Snapshot price |
| `quantity` | `INTEGER` | `NOT NULL`, `CHECK (quantity > 0)` | |
| `line_total` | `DECIMAL(12,2)` | `NOT NULL`, `CHECK (line_total >= 0)` | `unit_price * quantity` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes**: `idx_order_items_order_id` (`order_id`), `idx_order_items_product_id` (`product_id`).

---

### 14. `payments`
Stores Razorpay transaction records and verification metadata.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `order_id` | `UUID` | `FK -> orders(id) ON DELETE RESTRICT`, `NOT NULL` | |
| `gateway` | `VARCHAR(30)` | `NOT NULL`, default `'RAZORPAY'` | |
| `gateway_order_id` | `VARCHAR(100)` | `UNIQUE`, `NOT NULL` | `razorpay_order_id` |
| `gateway_payment_id` | `VARCHAR(100)` | `UNIQUE`, `NULL` | `razorpay_payment_id` |
| `gateway_signature` | `VARCHAR(255)` | `NULL` | Verified HMAC signature |
| `amount` | `DECIMAL(12,2)` | `NOT NULL`, `CHECK (amount >= 0)` | |
| `currency` | `VARCHAR(10)` | `NOT NULL`, default `'INR'` | |
| `method` | `VARCHAR(50)` | `NULL` | card, upi, netbanking, wallet |
| `status` | `ENUM('PENDING','CAPTURED','FAILED','REFUNDED')` | `NOT NULL`, default `'PENDING'` | |
| `raw_response` | `JSONB` | `NULL` | Sanitized gateway payload |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes**: `idx_payments_order_id` (`order_id`), `idx_payments_status` (`status`).

---

### 15. `reviews`
Stores customer ratings and reviews per product.
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | |
| `product_id` | `UUID` | `FK -> products(id) ON DELETE CASCADE`, `NOT NULL` | |
| `user_id` | `UUID` | `FK -> users(id) ON DELETE CASCADE`, `NOT NULL` | |
| `rating` | `INTEGER` | `NOT NULL`, `CHECK (rating >= 1 AND rating <= 5)` | |
| `title` | `VARCHAR(150)` | `NULL` | |
| `comment` | `TEXT` | `NULL` | |
| `is_verified_purchase` | `BOOLEAN` | `NOT NULL`, default `false` | Computed on creation |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft delete |

**Constraints**: `UNIQUE (product_id, user_id)` (one active review per user per product).
**Indexes**: `idx_reviews_product_id` (`product_id`), `idx_reviews_user_id` (`user_id`).
