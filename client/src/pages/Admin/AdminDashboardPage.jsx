import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KpiCard } from '../../components/admin/KpiCard';
import { SalesTrendChart } from '../../components/admin/SalesTrendChart';
import { StatusDistributionChart } from '../../components/admin/StatusDistributionChart';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/orders/OrderStatusBadge';
import { Button } from '../../components/ui/Button';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import {
  getCustomerAnalytics,
  getDashboardOverview,
  getInventoryAnalytics,
  getOrderAnalytics,
  getPaymentAnalytics,
  getProductAnalytics,
  getRecentActivity,
  getSalesAnalytics,
} from '../../services/adminAnalyticsService';
import { formatPrice } from '../../utils/formatters';

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];

export function AdminDashboardPage() {
  const { showToast } = useStore();
  const [range, setRange] = useState('30d');
  const [interval, setInterval] = useState('day');
  const [metric, setMetric] = useState('revenue');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [sales, setSales] = useState(null);
  const [orders, setOrders] = useState(null);
  const [products, setProducts] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [payments, setPayments] = useState(null);
  const [activity, setActivity] = useState([]);

  const loadDashboard = useCallback(async () => {
    if (range === 'custom' && (!customStart || !customEnd)) return;
    setLoading(true);
    try {
      const params = {
        range,
        interval,
        ...(range === 'custom' ? { startDate: customStart, endDate: customEnd } : {}),
      };
      const [ov, sl, od, pr, iv, cu, py, ac] = await Promise.all([
        getDashboardOverview(params),
        getSalesAnalytics(params),
        getOrderAnalytics(params),
        getProductAnalytics(params),
        getInventoryAnalytics({ limit: 6 }),
        getCustomerAnalytics(params),
        getPaymentAnalytics(params),
        getRecentActivity(12),
      ]);
      setOverview(ov.data);
      setSales(sl.data);
      setOrders(od.data);
      setProducts(pr.data);
      setInventory(iv.data);
      setCustomers(cu.data);
      setPayments(py.data);
      setActivity(ac.data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard analytics');
    } finally {
      setLoading(false);
    }
  }, [range, interval, customStart, customEnd, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpis = overview?.kpis;

  return (
    <AdminLayout title="Dashboard Overview">
      <div className="space-y-6">
        {/* Date Range Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Date range"
              className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              aria-label="Chart interval"
              className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium"
            >
              <option value="day">Daily</option>
              <option value="week">Weekly</option>
              <option value="month">Monthly</option>
            </select>

            {range === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                />
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link to="/admin/reports">
              <Button variant="outline" size="sm">
                View Reports &amp; Export
              </Button>
            </Link>
          </div>
        </div>

        {loading && !kpis ? (
          <div className="py-16">
            <LoadingSpinner label="Loading live analytics..." />
          </div>
        ) : (
          <>
            {/* KPI Grid */}
            {kpis && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <KpiCard
                  label="Net Revenue (INR)"
                  value={formatPrice(kpis.totalRevenue)}
                  change={kpis.totalRevenueChange}
                  subtext={`Captured ${formatPrice(kpis.capturedRevenue)} • Refunds ${formatPrice(kpis.refunds)}`}
                />
                <KpiCard
                  label="Total Orders"
                  value={kpis.totalOrders}
                  change={kpis.totalOrdersChange}
                  subtext={`Pending: ${kpis.pendingOrders}`}
                />
                <KpiCard
                  label="Customers"
                  value={kpis.totalCustomers}
                  change={kpis.newCustomersChange}
                  subtext={`+${kpis.newCustomers} new in range`}
                />
                <KpiCard
                  label="Total Products"
                  value={kpis.totalProducts}
                  subtext={`Low stock: ${kpis.lowStockProducts} • Out: ${kpis.outOfStockProducts}`}
                />
                <KpiCard
                  label="Avg. Order Value"
                  value={formatPrice(kpis.averageOrderValue)}
                  subtext="Non-cancelled orders"
                />
                <KpiCard
                  label="Successful Payments"
                  value={kpis.successfulPayments}
                  subtext="Captured Razorpay transactions"
                />
                <KpiCard
                  label="Gross Sales"
                  value={formatPrice(kpis.grossSales)}
                  subtext={`Discounts: -${formatPrice(kpis.discounts)}`}
                />
                <KpiCard
                  label="Low-Stock Alerts"
                  value={kpis.lowStockProducts + kpis.outOfStockProducts}
                  subtext="Needs replenishment"
                />
              </div>
            )}

            {/* Sales Chart + Order Status Distribution */}
            <div className="grid gap-6 lg:grid-cols-3">
              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 lg:col-span-2">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Sales &amp; Order Trends
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Based on captured payments and non-cancelled orders
                    </p>
                  </div>
                  <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-default)] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setMetric('revenue')}
                      className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                        metric === 'revenue'
                          ? 'bg-[var(--color-primary)] text-white'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Revenue
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetric('orders')}
                      className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                        metric === 'orders'
                          ? 'bg-[var(--color-primary)] text-white'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Orders
                    </button>
                  </div>
                </div>
                <SalesTrendChart series={sales?.series || []} metric={metric} />
              </section>

              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Order Status
                  </h2>
                  <Link
                    to="/admin/orders"
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    Manage →
                  </Link>
                </div>
                <StatusDistributionChart items={orders?.distribution || []} />
              </section>
            </div>

            {/* Recent Orders + Payment Analytics */}
            <div className="grid gap-6 lg:grid-cols-3">
              <section className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Recent Orders
                  </h2>
                  <Link
                    to="/admin/orders"
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                {orders?.recentOrders?.length ? (
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-[var(--border-default)] text-[var(--text-muted)]">
                      <tr>
                        <th className="py-2 pr-3">Order</th>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Total</th>
                        <th className="py-2 pr-3">Payment</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-default)]">
                      {orders.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 pr-3 font-mono-num font-medium">
                            {o.orderNumber}
                          </td>
                          <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                            {o.user?.name || '—'}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-num font-semibold">
                            {formatPrice(o.totalAmount)}
                          </td>
                          <td className="py-2.5 pr-3">
                            <PaymentStatusBadge status={o.paymentStatus} />
                          </td>
                          <td className="py-2.5">
                            <OrderStatusBadge status={o.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="py-6 text-center text-xs text-[var(--text-muted)]">No orders yet.</p>
                )}
              </section>

              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Payment Status
                  </h2>
                  <Link
                    to="/admin/payments"
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    Payments →
                  </Link>
                </div>
                <StatusDistributionChart items={payments?.distribution || []} />
                {payments?.summary && (
                  <dl className="mt-4 space-y-1.5 border-t border-[var(--border-default)] pt-3 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-muted)]">Attempts</dt>
                      <dd className="font-mono-num font-medium">{payments.summary.totalAttempts}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-muted)]">Captured</dt>
                      <dd className="font-mono-num font-semibold text-[var(--color-success)]">
                        {formatPrice(payments.summary.capturedAmount)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-muted)]">Refunded</dt>
                      <dd className="font-mono-num font-medium">
                        {formatPrice(payments.summary.refundAmount)}
                      </dd>
                    </div>
                  </dl>
                )}
              </section>
            </div>

            {/* Top Products + Inventory Overview */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Top-Selling Products
                  </h2>
                  <Link
                    to="/admin/products"
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    Catalog →
                  </Link>
                </div>
                {products?.topProducts?.length ? (
                  <div className="space-y-3">
                    {products.topProducts.map((p) => (
                      <div key={p.productId} className="flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[var(--text-primary)]">{p.title}</p>
                          <p className="font-mono-num text-[var(--text-muted)]">
                            {p.sku} • Stock: {p.stockQuantity}
                          </p>
                        </div>
                        <div className="text-right font-mono-num">
                          <p className="font-semibold">{formatPrice(p.revenue)}</p>
                          <p className="text-[var(--text-muted)]">{p.unitsSold} sold</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                    No product sales recorded in this period.
                  </p>
                )}
              </section>

              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Inventory Overview
                  </h2>
                  <Link
                    to="/admin/inventory"
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    Inventory →
                  </Link>
                </div>
                {inventory?.summary && (
                  <div className="mb-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">Items</p>
                      <p className="font-mono-num font-bold">{inventory.summary.totalItems}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">Available</p>
                      <p className="font-mono-num font-bold">{inventory.summary.totalAvailableStock}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">Low Stock</p>
                      <p className="font-mono-num font-bold">{inventory.summary.lowStockCount}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">Out of Stock</p>
                      <p className="font-mono-num font-bold text-[var(--color-danger)]">
                        {inventory.summary.outOfStockCount}
                      </p>
                    </div>
                  </div>
                )}
                {inventory?.lowStockItems?.length ? (
                  <div className="space-y-2 text-xs">
                    {inventory.lowStockItems.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between rounded border border-[var(--border-default)] px-3 py-2"
                      >
                        <span className="truncate font-medium">{item.title}</span>
                        <span className="font-mono-num font-semibold text-amber-600 dark:text-amber-400">
                          {item.stockQuantity} left
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                    All products are above low-stock thresholds.
                  </p>
                )}
              </section>
            </div>

            {/* Customers + Recent Activity */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <h2 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">
                  Customer Highlights
                </h2>
                {customers?.summary && (
                  <div className="mb-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">Total</p>
                      <p className="font-mono-num font-bold">{customers.summary.totalCustomers}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">New</p>
                      <p className="font-mono-num font-bold">{customers.summary.newCustomers}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">Ordered</p>
                      <p className="font-mono-num font-bold">{customers.summary.customersWithOrders}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-subtle)] p-2.5">
                      <p className="text-[var(--text-muted)]">Repeat</p>
                      <p className="font-mono-num font-bold">{customers.summary.repeatCustomers}</p>
                    </div>
                  </div>
                )}
                {customers?.topCustomers?.length ? (
                  <div className="space-y-2 text-xs">
                    {customers.topCustomers.map((c) => (
                      <div key={c.userId} className="flex items-center justify-between py-1">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">{c.name}</p>
                          <p className="truncate text-[var(--text-muted)]">{c.email}</p>
                        </div>
                        <div className="text-right font-mono-num">
                          <p className="font-semibold">{formatPrice(c.totalSpent)}</p>
                          <p className="text-[var(--text-muted)]">{c.orderCount} orders</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                    No customer orders recorded yet.
                  </p>
                )}
              </section>

              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <h2 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">
                  Recent Activity
                </h2>
                {activity.length ? (
                  <ul className="max-h-72 space-y-2.5 overflow-y-auto text-xs">
                    {activity.map((ev) => (
                      <li
                        key={ev.id}
                        className="flex items-start justify-between gap-3 border-b border-[var(--border-default)] pb-2 last:border-b-0"
                      >
                        <Link
                          to={ev.link}
                          className="text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
                        >
                          {ev.description}
                        </Link>
                        <span className="shrink-0 font-mono-num text-[11px] text-[var(--text-muted)]">
                          {new Date(ev.timestamp).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                    No recorded activity yet.
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
