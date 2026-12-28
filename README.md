# E-Commerce Web Application

A modern, full-stack E-Commerce web application built with React, Vite, Tailwind CSS, Node.js, Express.js, PostgreSQL, and Prisma ORM.

## 1. Project Overview

The platform supports two roles (**Customer** and **Admin**) with full product catalog browsing, search and filtering, shopping cart, wishlist, coupon-enabled checkout, Razorpay payments, real-time order tracking via Socket.IO, product reviews, and an Admin operations/analytics dashboard.

See [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) and [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) for the complete architecture and 15-phase plan.

---

## 2. Technology Stack

- **Frontend**: React.js, Vite, JavaScript (ES6+), Tailwind CSS, React Router, Context API, Axios
- **Backend**: Node.js, Express.js (ES Modules), REST API, JWT, bcrypt
- **Database**: PostgreSQL, Prisma ORM
- **External Services**: Cloudinary, Razorpay, Socket.IO, Nodemailer

---

## 3. Prerequisites

- **Node.js**: v20+ (tested on v26.15.1)
- **npm**: v10+
- **PostgreSQL**: v15+ (local installation or Docker)

---

## 4. Installation Instructions

Install root, frontend, and backend dependencies in one command:

```bash
npm run install:all
```

Generate the Prisma Client:

```bash
npm run prisma:generate --prefix server
```

Run database migrations and seed sample categories & products:

```bash
npx prisma migrate deploy --prefix server
npm run seed --prefix server
```

*(Optional dev admin seed: set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `server/.env` before running `npm run seed --prefix server` in non-production.)*

---

## 5. PostgreSQL Setup Instructions

### Option A: Using Local PostgreSQL (`psql`)

1. Ensure the PostgreSQL service is running.
2. Open `psql` as a superuser (`postgres`) and create the database:

```sql
CREATE DATABASE ecommerce_db;
```

3. Verify the database exists:

```sql
\l
```

### Option B: Using Docker

```bash
docker run -d \
  --name ecommerce-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ecommerce_db \
  -p 5432:5432 \
  postgres:16-alpine
```

---

## 6. Environment Configuration

Copy the `.env.example` templates into local `.env` files (never commit `.env` files):

```bash
# Backend
cp server/.env.example server/.env

# Frontend
cp client/.env.example client/.env
```

Update `server/.env` with your local `DATABASE_URL` (pointing to `ecommerce_db`) and service credentials, and verify `client/.env` has:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 7. Development Startup Commands

Run both frontend and backend concurrently from the root directory:

```bash
npm run dev
```

Or run them individually:

```bash
# Frontend only
npm run client

# Backend only
npm run server
```

Production build (frontend):

```bash
npm run build
```

---

## 8. URLs & Health Check

- **Frontend URL**: `http://localhost:5173`
- **Backend URL**: `http://localhost:5000`
- **Health API Endpoint**: `GET http://localhost:5000/api/health`

Example response when healthy:

```json
{
  "success": true,
  "message": "Service and database are healthy",
  "data": {
    "application": "ok",
    "server": "running",
    "database": "connected",
    "environment": "development",
    "timestamp": "2026-12-26T14:05:00.000Z"
  }
}
```

---

## 9. Completed Modules (Phases 1–15 Prepared)

- **Customer Storefront**: Responsive React + Vite UI (light/dark themes), catalog search/filters/sorting, product details, related products, recently viewed, recommendations, wishlist, persistent cart with guest merge, address book, coupon checkout, order placement & tracking timeline, Razorpay payment checkout & retry, verified-purchase reviews, and in-app notification center.
- **Admin Portal (`/admin`)**: KPI dashboard & SVG sales/order charts, reports with safe CSV export (`/admin/reports`), products CRUD & Cloudinary images, categories CRUD, inventory & movement history, order status management, Razorpay payments & refunds, coupon management, and review moderation.
- **Security & Testing**: bcrypt (12 rounds), short-lived JWT + rotating HttpOnly refresh cookies, RBAC, Zod validation, Helmet, CORS, rate limiters (`auth`, `api`, `payment`), HMAC-SHA256 Razorpay & raw-body webhook verification, production 5xx error masking, and automated Node integration test suites.

---

## 10. Running Automated Tests

```bash
cd server
npm test
```

*(Runs sequentially with `--test-concurrency=1` against the configured test/dev PostgreSQL database.)*

---

## 11. Production Deployment

Production deployment manifests and guides are ready:

- **Backend (Render)**: [render.yaml](render.yaml)
- **Frontend (Vercel)**: [client/vercel.json](client/vercel.json)
- **Full Deployment Runbook**: [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)
- **Environment Variables Reference**: [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md)
- **API Documentation**: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- **Database Schema**: [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- **Security Plan**: [docs/SECURITY_PLAN.md](docs/SECURITY_PLAN.md)

