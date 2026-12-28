import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';
import { prisma } from '../src/config/db.js';
import {
  escapeCsvCell,
  generateReport,
  getCustomerAnalytics,
  getDashboardOverview,
  getInventoryAnalytics,
  getOrderAnalytics,
  getPaymentAnalytics,
  getProductAnalytics,
  getRecentActivity,
  getRevenueAnalytics,
  getSalesAnalytics,
  resolveDateRange,
  rowsToCsv,
} from '../src/services/analytics.service.js';

describe('Phase 12 Admin Dashboard & Business Analytics Tests', () => {
  let server;
  let baseUrl;
  let customerToken;
  let customerUser;
  const suffix = Date.now();

  async function api(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  }

  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Analytics Customer',
        email: `analytics_cust_${suffix}@example.com`,
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    customerToken = reg.json.data.accessToken;
    customerUser = reg.json.data.user;
  });

  after(async () => {
    try {
      if (customerUser?.id) {
        await prisma.user.deleteMany({ where: { id: customerUser.id } });
      }
    } finally {
      server?.close();
    }
  });

  it('1. Rejects unauthenticated (401) and customer (403) access to analytics/report APIs', async () => {
    const unauth = await api('/api/admin/dashboard/overview');
    assert.equal(unauth.status, 401);

    const forbidOv = await api('/api/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(forbidOv.status, 403);

    const forbidSales = await api('/api/admin/analytics/sales', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(forbidSales.status, 403);

    const forbidReport = await api('/api/admin/reports/sales?format=csv', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(forbidReport.status, 403);
  });

  it('2. Safely escapes CSV cells including formula-injection neutralization', () => {
    assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
    assert.equal(escapeCsvCell('+cmd'), "'+cmd");
    assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');
    const csv = rowsToCsv(
      [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }],
      [{ a: 'ok', b: '=1+1' }]
    );
    assert.equal(csv, "A,B\r\nok,'=1+1");
  });

  it('3. Resolves supported date ranges and rejects inverted custom range', () => {
    const r7 = resolveDateRange({ range: '7d' });
    assert.ok(r7.start < r7.end);
    assert.ok(r7.prevEnd < r7.start);

    assert.throws(() =>
      resolveDateRange({
        range: 'custom',
        startDate: '2026-12-20',
        endDate: '2026-12-01',
      })
    );
  });

  it('4. Computes live dashboard overview, revenue, sales series (with zero-sales days), and activity', async () => {
    const ov = await getDashboardOverview({ range: '7d' });
    assert.equal(ov.currency, 'INR');
    assert.equal(typeof ov.kpis.totalRevenue, 'number');
    assert.equal(typeof ov.kpis.totalOrders, 'number');
    assert.equal(typeof ov.kpis.totalCustomers, 'number');
    assert.equal(typeof ov.kpis.totalProducts, 'number');

    const sales = await getSalesAnalytics({ range: '7d', interval: 'day' });
    assert.ok(sales.series.length >= 7);
    assert.ok(sales.series.every((p) => typeof p.revenue === 'number' && typeof p.orders === 'number'));

    const rev = await getRevenueAnalytics({ range: '30d' });
    assert.equal(typeof rev.current.netRevenue, 'number');

    const activity = await getRecentActivity(10);
    assert.ok(Array.isArray(activity));
  });

  it('5. Computes order, product, inventory, customer (no passwordHash), and payment analytics', async () => {
    const [orders, products, inventory, customers, payments] = await Promise.all([
      getOrderAnalytics({ range: '30d' }),
      getProductAnalytics({ range: '30d' }),
      getInventoryAnalytics({ limit: 5 }),
      getCustomerAnalytics({ range: '30d' }),
      getPaymentAnalytics({ range: '30d' }),
    ]);

    assert.ok(Array.isArray(orders.distribution));
    assert.equal(typeof products.counts.totalProducts, 'number');
    assert.equal(typeof inventory.summary.totalItems, 'number');
    assert.equal(typeof customers.summary.totalCustomers, 'number');
    for (const c of customers.recentCustomers) {
      assert.equal('passwordHash' in c, false);
    }
    assert.equal(typeof payments.summary.capturedAmount, 'number');
  });

  it('6. Generates sales report JSON and CSV matching analytics rules', async () => {
    const report = await generateReport('sales', { range: '7d', format: 'csv' });
    assert.equal(report.type, 'sales');
    assert.ok(report.rows.length >= 7);
    assert.ok(typeof report.csv === 'string' && report.csv.startsWith('Date,Orders,'));
  });
});
