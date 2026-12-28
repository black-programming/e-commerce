# Security Plan — E-Commerce Web Application

## 1. Authentication & Session Security

### JWT Strategy
- **Access Token**: Short-lived JWT (e.g., `15m`) signed with `JWT_ACCESS_SECRET` (HS256), sent in the `Authorization: Bearer <token>` header. Contains minimal claims: `{ sub: userId, role: userRole }`.
- **Refresh Token**: Longer-lived token (e.g., `7d`) signed with `JWT_REFRESH_SECRET`, stored in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie.
- **Token Rotation & Revocation**: A SHA-256 hash of the active refresh token is stored in `users.refresh_token_hash`. Refreshing issues a new pair and invalidates the previous hash; logging out clears `refresh_token_hash`.

### Password Hashing
- All passwords are hashed using **bcrypt** with a cost factor (`saltRounds`) of **12**.
- Password complexity rules enforced at registration and reset: minimum 8 characters, at least one uppercase letter, one lowercase letter, one number, and one special character.
- Password reset tokens are cryptographically random (`crypto.randomBytes(32)`), stored hashed, and expire in **15 minutes**.

---

## 2. Role-Based Access Control (RBAC) & Route Protection

- **Roles**: `CUSTOMER` and `ADMIN`.
- **Middleware Chain**:
  1. `authenticate`: Verifies the JWT access token, checks `user.is_active === true` and `user.deleted_at === null`, and attaches `req.user`.
  2. `authorizeRoles(...allowedRoles)`: Rejects requests with `403 Forbidden` if `req.user.role` is not permitted.
- **Resource Ownership Enforcement**:
  - Customers can only read/modify their own `addresses`, `cart`, `wishlist`, `orders`, and `reviews` (`where: { userId: req.user.id }`).
  - Admin routes under `/api/admin/*` strictly require `authorizeRoles('ADMIN')`.

---

## 3. Input Validation & Error Handling

### Input Validation
- Every endpoint validates `req.body`, `req.query`, and `req.params` using declarative schema validators (`validators/`) before reaching the controller.
- Unknown fields are stripped (`stripUnknown` / strict Zod schemas) to prevent mass-assignment vulnerabilities.
- Pagination parameters (`page`, `limit`) are bounded (e.g., `limit <= 100`) to prevent resource exhaustion.

### Centralized Error Handling
- Custom `ApiError` class with explicit HTTP status codes (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
- Global Express error middleware maps Prisma errors (e.g., `P2002` unique constraint → `409 Conflict`, `P2025` record not found → `404 Not Found`) into clean JSON responses.
- **Production Hardening**: Stack traces and internal SQL/Prisma details are logged server-side only and **never** returned to clients when `NODE_ENV === 'production'`.

---

## 4. Network, Rate Limiting & CORS

### Security Headers (`helmet`)
- Enable `helmet()` to set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, and `Referrer-Policy`.

### Rate Limiting (`express-rate-limit`)
- **General API Limiter**: 100 requests per 15 minutes per IP.
- **Auth Endpoints (`/api/auth/login`, `/register`, `/forgot-password`)**: 10 requests per 15 minutes per IP to mitigate brute-force and credential-stuffing attacks.
- **Payment Verification**: 20 requests per 15 minutes per user/IP.

### CORS Configuration
- Explicitly allowlist `CLIENT_URL` from environment variables (never `*` in production when `credentials: true`).
- Allow only required methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and headers (`Content-Type`, `Authorization`).

---

## 5. Database & SQL Injection Protection

- **Prisma ORM**: All database queries use Prisma's parameterized query builder, eliminating SQL injection vectors by default.
- **Raw Query Policy**: `$queryRawUnsafe` and `$executeRawUnsafe` are strictly prohibited. If raw SQL is ever needed for analytics, only tagged template `$queryRaw` is permitted.
- **Least Privilege**: The PostgreSQL application user is granted only `SELECT`, `INSERT`, `UPDATE`, `DELETE` on application tables (migrations run via dedicated deployment step).

---

## 6. Payment Verification Security (Razorpay)

- **Never Trust Client Totals**: Order totals, taxes, shipping fees, and coupon discounts are **always** calculated server-side from authoritative `products.price` and `coupons` records.
- **Signature Verification**: On `/api/payments/verify`, the server computes:
  ```text
  expectedSignature = HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
  ```
  and compares it using `crypto.timingSafeEqual` against `razorpay_signature`.
- **Webhook Verification**: `/api/payments/webhook` verifies the `X-Razorpay-Signature` header against `RAZORPAY_WEBHOOK_SECRET` using the raw request body.
- **Idempotency**: Payment capture transitions are guarded inside a Prisma transaction checking current status so duplicate client calls or webhooks cannot double-confirm an order or double-decrement inventory.

---

## 7. Secure Image Upload Validation (Cloudinary)

- **Upload Pipeline**: Files are parsed in-memory via `multer` (`memoryStorage`) with strict limits before streaming to Cloudinary.
- **File Constraints**:
  - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`.
  - Maximum file size: `5 MB` per image; maximum 6 images per product upload.
  - File signature (magic bytes) / extension validation to reject disguised executables or scripts.
- **Cloudinary Isolation**: Images are uploaded to a dedicated project folder (`ecommerce/products/`) with server-side transformation/sanitization; `CLOUDINARY_API_SECRET` remains strictly on the server.

---

## 8. Environment Variable Management

- All secrets (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `CLOUDINARY_API_SECRET`, `SMTP_PASS`) are loaded via `.env` (excluded in `.gitignore`).
- Server startup executes an environment schema check (`config/env.js`) and **fails fast** if any required secret is missing.
- `.env.example` documents all required keys with placeholder values.

---

## 9. Phase 14 Security Audit & Hardening Status

### Hardening Applied
- **Payment Rate Limiter**: Added `paymentRateLimiter` (`30 req / 15 min` in dev/prod) on `/api/payments/create-order`, `/api/payments/verify`, and `/api/payments/failure`.
- **Production Error Masking**: `errorHandler.js` now explicitly masks unexpected `5xx` error messages as `'Internal Server Error'` when `NODE_ENV === 'production'`.
- **Reverse Proxy Support**: `app.set('trust proxy', 1)` enabled in production so rate limiting and secure cookies behave accurately behind load balancers/reverse proxies.
- **CSV Formula Injection Protection**: Analytics CSV exports neutralize cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r`.
- **Verified Clean Checks**:
  - Zero tracked `.env` files in Git (`git ls-files`).
  - Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function`, or hardcoded `rzp_live_` keys in `client/src/` or `server/src/`.
  - `prisma validate` passed cleanly across all 7 migrations.
  - Constant-time HMAC-SHA256 verification active for both Razorpay Checkout callbacks and raw-body webhooks.

