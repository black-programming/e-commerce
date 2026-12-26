# System Architecture — E-Commerce Web Application

## 1. Architectural Overview

The application follows a **7-Layer Modular Monolith Architecture** with a decoupled React SPA frontend and an Express.js REST + WebSocket backend backed by PostgreSQL. This design balances development velocity, operational simplicity, and clear separation of concerns, making it straightforward to extract services in the future if scale demands it.

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    subgraph L1["1. Presentation Layer (Browser / Client UI)"]
        UI["React Components, Pages, Tailwind CSS, Layouts"]
    end

    subgraph L2["2. Frontend Application Layer"]
        Router["React Router (Protected & Role Guards)"]
        State["Context API (Auth, Cart, Wishlist, Theme)"]
        Hooks["Custom Hooks (useAuth, useCart, useSocket)"]
    end

    subgraph L3["3. API Communication Layer"]
        Axios["Axios Client + JWT Interceptors"]
        SocketClient["Socket.IO Client (Real-Time Order Updates)"]
    end

    subgraph L4["5. Authentication & Authorization Layer"]
        JWT["JWT Verification Middleware"]
        RBAC["Role-Based Access Control (CUSTOMER / ADMIN)"]
        RateLimit["Rate Limiter & Helmet / CORS"]
    end

    subgraph L5["4. Backend Business Logic Layer (Express.js)"]
        Routes["Express Routes & Validators"]
        Controllers["Controllers (HTTP Request/Response)"]
        Services["Business Services (Order, Cart, Payment, Inventory)"]
        SocketServer["Socket.IO Server (Event Emitters)"]
    end

    subgraph L6["6. Database Access Layer"]
        Prisma["Prisma ORM (Parameterized Queries & Transactions)"]
        PG[("PostgreSQL Database")]
    end

    subgraph L7["7. External Services Layer"]
        Cloudinary["Cloudinary (Image Storage & CDN)"]
        Razorpay["Razorpay (Payments & Webhooks)"]
        Nodemailer["Nodemailer (SMTP Transactional Emails)"]
    end

    UI --> Router
    UI --> State
    UI --> Hooks
    State --> Axios
    Hooks --> Axios
    Hooks --> SocketClient

    Axios -- "HTTPS / REST JSON" --> RateLimit
    SocketClient <-- "WSS / WebSocket" --> SocketServer

    RateLimit --> JWT
    JWT --> RBAC
    RBAC --> Routes
    Routes --> Controllers
    Controllers --> Services
    Services --> SocketServer

    Services --> Prisma
    Prisma --> PG

    Services --> Cloudinary
    Services --> Razorpay
    Services --> Nodemailer
    Razorpay -- "Signed Webhook (HTTPS)" --> Routes
```

---

## 3. Layer Responsibilities & Communication

### Layer 1: Presentation Layer
- **Components**: React functional components, page views, layouts, and Tailwind CSS styling.
- **Responsibility**: Renders UI state, captures user interactions, and delegates all business state mutations to the Frontend Application Layer. Never calls `fetch` or `axios` directly inside presentational components.

### Layer 2: Frontend Application Layer
- **Components**: React Router, Context API (`AuthContext`, `CartContext`, `WishlistContext`, `ThemeContext`), and custom hooks.
- **Responsibility**: Manages client-side navigation, route protection (redirecting unauthenticated users or non-admins), global UI state synchronization, and optimistic/reactive state updates.
- **Communication**: Invokes service functions in the API Communication Layer and subscribes to Socket.IO events for real-time order updates.

### Layer 3: API Communication Layer
- **Components**: Configured Axios instance (`services/api.js`), domain service modules (`productService.js`, `orderService.js`, etc.), and Socket.IO client.
- **Responsibility**:
  - Attaches `Authorization: Bearer <token>` headers automatically via request interceptors.
  - Handles 401 token expiration / refresh or automatic logout via response interceptors.
  - Normalizes API error responses into a consistent format for UI display.
  - Maintains authenticated WebSocket connections for real-time order tracking.

### Layer 4: Backend Business Logic Layer
- **Components**: Express Routes, Input Validators, Controllers, Business Services, and Socket.IO Server.
- **Responsibility**:
  - **Routes**: Map HTTP verbs + paths to middleware chains and controllers.
  - **Validators**: Validate and sanitize `req.body`, `req.query`, and `req.params` before controllers execute.
  - **Controllers**: Thin HTTP adapters that extract validated inputs, call Services, and return standardized JSON responses (`{ success, message, data, meta }`).
  - **Services**: Encapsulate all domain rules (e.g., calculating discounts, verifying stock, creating atomic orders, emitting Socket.IO events).

### Layer 5: Authentication & Authorization Layer
- **Components**: Security middleware (`cors`, `helmet`, `express-rate-limit`), JWT verification middleware, and RBAC middleware.
- **Responsibility**:
  - Inspects every protected request before it reaches a controller.
  - Verifies JWT signature and expiration, attaching `req.user` (`{ id, role }`).
  - Enforces role permissions (`authorizeRoles('ADMIN')` or resource ownership checks).

### Layer 6: Database Access Layer
- **Components**: Prisma Client and PostgreSQL.
- **Responsibility**:
  - Provides type-safe, parameterized database access (preventing SQL injection).
  - Executes multi-step mutations inside `prisma.$transaction()` (e.g., creating an order, creating order items, decrementing inventory, clearing cart).
  - Enforces relational integrity via foreign keys, unique constraints, and check constraints.

### Layer 7: External Services Layer
- **Components**: Cloudinary, Razorpay, and Nodemailer.
- **Responsibility**:
  - **Cloudinary**: Stores uploaded product/avatar images and serves optimized URLs.
  - **Razorpay**: Creates payment orders, processes customer payments, and sends signed webhooks for asynchronous payment confirmation.
  - **Nodemailer**: Sends transactional emails asynchronously without blocking the HTTP response cycle.

---

## 4. Key End-to-End Flows

### 4.1 Checkout & Payment Flow
1. **Customer** clicks "Checkout" in the Presentation Layer.
2. **Frontend Application Layer** calls `orderService.createOrder()` via **Axios**.
3. **Auth & RBAC Layer** validates the customer's JWT.
4. **Backend Order Service** starts a **Prisma Transaction**:
   - Validates cart items and current inventory stock.
   - Applies coupon rules (if provided).
   - Creates `Order` (`PENDING`) and `OrderItem` records, and reserves/decrements `Inventory`.
   - Calls **Razorpay API** to create a `razorpay_order_id` and stores a `Payment` (`PENDING`) record.
5. **Frontend** opens the Razorpay Checkout modal with the `razorpay_order_id`.
6. Upon payment completion, **Frontend** sends `razorpay_payment_id`, `razorpay_order_id`, and `razorpay_signature` to `/api/payments/verify`.
7. **Backend Payment Service** verifies the HMAC-SHA256 signature, updates `Payment` to `CAPTURED`, updates `Order` to `CONFIRMED`, clears the customer's cart, emits a **Socket.IO** event to admin/customer rooms, and triggers an order confirmation email via **Nodemailer**.

### 4.2 Real-Time Order Tracking Flow
1. When an **Admin** updates an order status (e.g., `PROCESSING` → `SHIPPED`) via `/api/admin/orders/:id/status`, the **Order Service** persists the change in **PostgreSQL**.
2. The service emits an `order:statusUpdated` event via **Socket.IO** to the room `user:<userId>` (and `order:<orderId>`).
3. The **Customer's** connected **Socket.IO Client** receives the event and updates the Order Tracking timeline UI immediately without a page reload.
