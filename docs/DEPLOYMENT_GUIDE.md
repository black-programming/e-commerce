# Production Deployment Guide

This guide covers deploying the Aurelia E-Commerce Web Application across:
- **Database**: Supabase Managed PostgreSQL
- **Backend API**: Render (Node.js Web Service via [render.yaml](../render.yaml))
- **Frontend SPA**: Vercel (React + Vite via [client/vercel.json](../client/vercel.json))
- **Media Storage**: Cloudinary
- **Payments**: Razorpay (start in **Test Mode**, switch to **Live Mode** only after approval & verification)
- **Email**: SMTP provider via Nodemailer

> **Never commit `.env` files or real credentials to Git.** Configure all secrets inside the Render and Vercel dashboards.

---

## 1. Database Setup (Supabase PostgreSQL)

1. Use a separate **production** Supabase project (keep dev/test data isolated).
2. Copy both connection strings from Supabase → **Connect → ORM → Prisma**:
   - `DATABASE_URL` (transaction pooler, port `6543`, `?pgbouncer=true&connect_timeout=15`)
   - `DIRECT_URL` (session pooler, port `5432`, used for Prisma migrations)
3. Migrations are applied safely during deployment via:
   ```bash
   npx prisma migrate deploy
   ```
   **Never** run `prisma migrate reset` against production.
4. Enable automated daily backups in your Supabase project settings.

---

## 2. Backend Deployment (Render)

1. Push the repository to GitHub.
2. In Render Dashboard → **New + → Blueprint** (or **Web Service**):
   - Connect your GitHub repository.
   - Root Directory: `server`
   - Build Command: `npm install && npx prisma generate && npx prisma migrate deploy`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Set every secret marked `sync: false` in `render.yaml`:
   - `DATABASE_URL`, `DIRECT_URL`
   - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (generate 64-byte random strings)
   - `CLIENT_URL` & `APP_URL` → your exact Vercel frontend origin (e.g. `https://<your-app>.vercel.app`, no trailing slash)
   - `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` (required for cross-origin HttpOnly refresh cookies between Vercel and Render)
   - `CLOUDINARY_*`, `RAZORPAY_*`, `SMTP_*`
4. Verify deployment:
   ```bash
   curl https://<your-render-service>.onrender.com/api/health
   ```
   Confirm `"success": true` and `"database": "connected"`.

---

## 3. Frontend Deployment (Vercel)

1. In Vercel Dashboard → **Add New → Project**:
   - Import the GitHub repository.
   - Framework Preset: **Vite**
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `dist`
2. Configure environment variables in Vercel:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
   - `VITE_RAZORPAY_KEY_ID=rzp_test_<your_public_key_id>` *(public Key ID ONLY — never secrets)*
3. Deploy. [client/vercel.json](../client/vercel.json) automatically handles SPA client-side routing rewrites and security headers.
4. Copy the final Vercel URL back into Render's `CLIENT_URL` and `APP_URL`, then redeploy the Render service so CORS matches exactly.

---

## 4. Razorpay Webhook Configuration

1. Open **Razorpay Dashboard → Account & Settings → Webhooks → Add New Webhook**.
2. Webhook URL:
   ```text
   https://<your-render-service>.onrender.com/api/webhooks/razorpay
   ```
3. Secret: Match `RAZORPAY_WEBHOOK_SECRET` configured on Render.
4. Active Events:
   - `payment.authorized`
   - `payment.captured`
   - `payment.failed`
   - `order.paid`
   - `refund.created`
   - `refund.processed`
   - `refund.failed`
5. Keep Razorpay in **Test Mode** for initial verification. Switch to **Live Mode** only after KYC approval, live key rotation, live webhook creation, and explicit owner sign-off.

---

## 5. Custom Domain & HTTPS

1. Add your frontend domain in Vercel → **Settings → Domains** and create the requested DNS `A`/`CNAME` records.
2. (Optional) Add `api.<yourdomain.com>` in Render → **Settings → Custom Domains** and add the requested `CNAME` record.
3. Update `CLIENT_URL`, `APP_URL`, and `VITE_API_BASE_URL` to use the final `https://` domains.

---

## 6. Monitoring & Maintenance

- **Health Check**: Poll `GET /api/health` (never exposes secrets).
- **Logs**: Monitor Render Runtime Logs for `5xx` errors, Razorpay webhook failures, and SMTP warnings.
- **Database**: Monitor connection count, disk usage, and automated backups inside Supabase Dashboard.
- **Rollback**: Re-deploy the previous successful commit in Render/Vercel; run only additive Prisma migrations.

---

## 7. Post-Deployment Smoke Test Checklist

- [ ] `GET /api/health` returns `200` with database connected
- [ ] Register, login, refresh cookie, and logout work across HTTPS origins
- [ ] Catalog, search, filters, wishlist, and cart persist in PostgreSQL
- [ ] Address management, coupon validation, and order creation succeed
- [ ] Razorpay Test Mode checkout & webhook verification update `payment_status` to `CAPTURED`
- [ ] Verified review submission, notification bell, and `/admin` dashboard analytics load real data
