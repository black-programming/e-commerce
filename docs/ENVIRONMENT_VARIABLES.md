# Environment Variables Reference

> **Never commit `.env` files or paste real credentials into documentation.** Copy `.env.example` templates locally or set values inside Render / Vercel dashboards.

## Backend (`server/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | HTTP server port (set automatically by Render) |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `DATABASE_URL` | **Yes** | — | PostgreSQL pooler connection string (Supabase port `6543`, `?pgbouncer=true&connect_timeout=15`) |
| `DIRECT_URL` | **Yes** | — | Direct/session PostgreSQL connection string for Prisma migrations (port `5432`) |
| `JWT_ACCESS_SECRET` | **Yes** | — | Strong random secret (64+ chars) for signing access JWTs |
| `JWT_REFRESH_SECRET` | **Yes** | — | Separate strong random secret (64+ chars) for refresh JWTs |
| `ACCESS_TOKEN_EXPIRES_IN` | No | `15m` | Access token TTL |
| `REFRESH_TOKEN_EXPIRES_IN` | No | `7d` | Refresh token TTL |
| `COOKIE_SECURE` | Prod | `false` | Must be `true` in production HTTPS |
| `COOKIE_SAME_SITE` | Prod | `lax` | Use `none` when frontend (Vercel) and backend (Render) are on different domains |
| `CLIENT_URL` | **Yes** | `http://localhost:5173` | Allowed CORS origin (exact frontend URL, no trailing slash) |
| `APP_URL` | No | `CLIENT_URL` | Base URL used inside password-reset email links |
| `CLOUDINARY_CLOUD_NAME` | Media | — | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Media | — | Cloudinary API key (backend only) |
| `CLOUDINARY_API_SECRET` | Media | — | Cloudinary API secret (backend only — **never expose to frontend**) |
| `RAZORPAY_KEY_ID` | Pay | — | Razorpay Key ID (`rzp_test_...` for Test Mode) |
| `RAZORPAY_KEY_SECRET` | Pay | — | Razorpay Key Secret (backend only — **never expose to frontend**) |
| `RAZORPAY_WEBHOOK_SECRET` | Pay | — | Secret verifying `x-razorpay-signature` on `/api/webhooks/razorpay` |
| `SMTP_HOST` | Email | — | SMTP server host |
| `SMTP_PORT` | Email | `587` | SMTP port |
| `SMTP_USER` | Email | — | SMTP username |
| `SMTP_PASS` | Email | — | SMTP password (backend only) |
| `CHECKOUT_TAX_RATE_PERCENT` | No | `0` | Optional configured tax rate percentage |

---

## Frontend (`client/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | **Yes** | `http://localhost:5000/api` | Deployed backend API base URL including `/api` |
| `VITE_RAZORPAY_KEY_ID` | Pay | — | **Public** Razorpay Key ID only (`rzp_test_...`). Never place secrets in `VITE_*` variables |
