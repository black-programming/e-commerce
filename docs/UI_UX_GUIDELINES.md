# UI/UX Guidelines — E-Commerce Web Application

## 1. Design Direction & Brand Philosophy

- **Aesthetic**: Modern, minimal, high-clarity storefront where product photography and clear pricing lead every screen.
- **Visual Hierarchy**: Product visual → Price & Primary CTA → Product title & metadata.
- **Consistency**: Shared design tokens across Customer Storefront and Admin Dashboard using Tailwind CSS and CSS custom properties.

---

## 2. Color System & Theme Readiness (Light & Dark)

Define semantic CSS variables in `index.css` mapped into `tailwind.config.js` so components automatically adapt to Light and Dark modes (`darkMode: 'class'`):

| Token | Light Mode Purpose | Dark Mode Purpose |
| :--- | :--- | :--- |
| `--bg-canvas` | Crisp off-white (`#FAFAFA`) | Deep slate (`#0B0F19`) |
| `--bg-surface` | Pure white cards/panels (`#FFFFFF`) | Elevated slate (`#111827`) |
| `--bg-subtle` | Soft neutral hover/input (`#F3F4F6`) | Muted surface (`#1F2937`) |
| `--text-primary` | High-contrast ink (`#111827`) | Crisp light (`#F9FAFB`) |
| `--text-secondary` | Muted metadata (`#4B5563`) | Soft slate (`#9CA3AF`) |
| `--border-default` | Hairline divider (`#E5E7EB`) | Subtle divider (`#374151`) |
| `--accent-primary` | Brand CTA & active selection | High-contrast brand CTA |
| `--status-success` | In-stock / Delivered (`#059669`) | Emerald (`#34D399`) |
| `--status-warning` | Low stock / Pending (`#D97706`) | Amber (`#FBBF24`) |
| `--status-danger` | Out of stock / Cancelled (`#DC2626`) | Rose (`#F87171`) |

- **Contrast**: Enforce WCAG AA (minimum `4.5:1` for body text, `3:1` for large text and UI controls).

---

## 3. Typography & Spacing Scale

- **Primary Font**: `Plus Jakarta Sans` or `Inter` for clean geometric legibility across product titles, prices, and tables.
- **Monospace Font**: `JetBrains Mono` (or `ui-monospace`) for SKUs, Order Numbers (`ORD-2026-000123`), and tabular numeric alignment (`tabular-nums`).
- **Spacing Rhythm**: 4px base grid (`p-2`, `p-4`, `p-6`, `gap-4`, `gap-6`, `gap-8`).
  - Generous whitespace on product detail and catalog grids to reinforce a premium feel.
  - Consistent container max-width (`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`).

---

## 4. Storefront UX Guidelines

### 4.1 Navigation & Header
- Sticky top navigation bar visually separated from browser chrome with a subtle bottom border/surface shift.
- Contains: Brand logo, primary category links, debounced search bar with instant dropdown suggestions, theme toggle, Wishlist icon (with badge), Cart icon (with live item count), and Account menu.

### 4.2 Product Cards & Catalog Grid
- **Bounded Cards**: Each product card sits in its own rounded surface (`rounded-xl`) with subtle border/fill so items are easy to compare without visual bleed.
- **Card Anatomy**:
  1. `1:1` or `4:5` aspect-ratio image container with subtle hover zoom (`transition-transform duration-300`).
  2. Category/brand eyebrow label (`text-xs uppercase tracking-wide`).
  3. Concise 2-line clamped product title (`line-clamp-2`).
  4. Star rating + review count together (e.g., `★ 4.6 (128)`).
  5. Price + optional strikethrough `compare_at_price` + quick "Add to Cart" action.
- **Filtering & Sorting**:
  - Checkbox-based filter sidebar (Category, Price Range, Rating, In-Stock Only, On Sale).
  - Display total result count above the grid.
  - Sorts: Relevance (default), Newest, Price: Low to High, Price: High to Low, Top Rated.

### 4.3 Product Detail Page (PDP)
- **Above the Fold**: Clean 2-column layout (interactive multi-image gallery with thumbnail strip & click-to-zoom on left; title, rating, price, stock badge, quantity picker with stock cap, "Add to Cart" & "Add to Wishlist" on right).
- **Non-Jumping Feedback**: Reserve space for stock/validation messages so buttons never shift layout.
- **Mobile Buy Bar**: On viewports `< 768px`, show a sticky bottom buy bar *only* when the main purchase panel scrolls out of view.
- **Reviews Section**: Show rating distribution bars alongside both positive and critical reviews honestly, with a "Verified Purchase" badge.

### 4.4 Cart, Wishlist & Checkout
- **Immediate Physical Feedback**: Clicking "Add to Cart" updates the button state (`Added ✓`) and increments the header badge immediately; removing an item offers a brief **Undo** toast.
- **Empty States**: Empty cart/wishlist states clearly state the emptiness and provide a direct CTA back to the catalog (never show a `$0` checkout button).
- **Streamlined Checkout**: Clear 3-part flow — (1) Select/Add Shipping Address, (2) Apply Coupon & Review Authoritative Order Summary, (3) Pay Securely via Razorpay.

### 4.5 Real-Time Order Tracking
- Visual step-by-step progress stepper (`Pending` → `Confirmed` → `Processing` → `Shipped` → `Delivered`) that updates live via Socket.IO with timestamped milestones.

---

## 5. Admin Dashboard UX Guidelines

- **Layout**: Persistent collapsible left sidebar (`AdminLayout`) + top utility bar (Admin profile, theme toggle, low-stock notification bell).
- **KPI Cards**: 4-column summary row (Total Revenue, Total Orders, Active Customers, Low Stock Alerts) with period comparison indicators.
- **Data Tables**: Clean, scannable tables with search, status filter pills, sortable columns, pagination, and explicit **Loading (skeleton)**, **Empty**, and **Error** states.
- **Forms**: Grouped sections with inline field validation, drag-and-drop Cloudinary image uploader with preview & reorder, and clear destructive-action confirmation modals.

---

## 6. Smooth Interactions & Responsiveness

- **Breakpoints**: Mobile-first (`390px` baseline) → `sm (640px)` → `md (768px)` → `lg (1024px)` → `xl (1280px)`.
- **Micro-interactions**: `150ms–250ms` ease-out transitions on buttons, drawers, modals, and theme switches; respect `prefers-reduced-motion`.
