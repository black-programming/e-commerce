import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

const CAPTURED_LIKE_STATUSES = ['CAPTURED', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'];

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function toYmd(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toMoney(val) {
  return Number(Number(val || 0).toFixed(2));
}

function calcPercentChange(current, previous) {
  if (!previous || previous <= 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

/**
 * Resolves a validated date range plus an equal-length previous comparison window.
 */
export function resolveDateRange({ range = '30d', startDate, endDate } = {}) {
  const now = new Date();
  let start;
  let end = endOfDay(now);

  if (range === 'custom' && startDate && endDate) {
    start = startOfDay(new Date(startDate));
    end = endOfDay(new Date(endDate));
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      throw new ApiError(400, 'Invalid custom date range');
    }
  } else if (range === 'today') {
    start = startOfDay(now);
  } else if (range === '7d') {
    start = startOfDay(new Date(now.getTime() - 6 * 86400000));
  } else if (range === '90d') {
    start = startOfDay(new Date(now.getTime() - 89 * 86400000));
  } else if (range === 'year') {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  } else {
    start = startOfDay(new Date(now.getTime() - 29 * 86400000));
  }

  const durationMs = end.getTime() - start.getTime() + 1;
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs + 1);

  return { range, start, end, prevStart, prevEnd };
}

function bucketKey(date, interval = 'day') {
  const d = new Date(date);
  if (interval === 'month') {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  if (interval === 'week') {
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    return toYmd(monday);
  }
  return toYmd(d);
}

/**
 * Safe CSV cell escaping including spreadsheet formula-injection neutralization.
 */
export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function rowsToCsv(columns, rows) {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key])).join(',')
  );
  return [header, ...lines].join('\r\n');
}

async function computeRevenueSummary(start, end) {
  const [orderAgg, paymentAgg, refundAgg] = await Promise.all([
    prisma.order.aggregate({
      where: {
        createdAt: { gte: start, lte: end },
        status: { not: 'CANCELLED' },
      },
      _count: { _all: true },
      _sum: {
        subtotal: true,
        discountAmount: true,
        taxAmount: true,
        shippingFee: true,
        totalAmount: true,
      },
    }),
    prisma.payment.aggregate({
      where: {
        createdAt: { gte: start, lte: end },
        status: { in: CAPTURED_LIKE_STATUSES },
      },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.refund.aggregate({
      where: {
        createdAt: { gte: start, lte: end },
        status: 'PROCESSED',
      },
      _sum: { amount: true },
    }),
  ]);

  const grossSales = toMoney(orderAgg._sum.subtotal);
  const discounts = toMoney(orderAgg._sum.discountAmount);
  const tax = toMoney(orderAgg._sum.taxAmount);
  const shipping = toMoney(orderAgg._sum.shippingFee);
  const capturedRevenue = toMoney(paymentAgg._sum.amount);
  const refunds = toMoney(refundAgg._sum.amount);
  const netRevenue = toMoney(Math.max(0, capturedRevenue - refunds));
  const successfulPayments = paymentAgg._count._all;
  const paidOrderCount = orderAgg._count._all;
  const averageOrderValue = paidOrderCount > 0 ? toMoney(Number(orderAgg._sum.totalAmount || 0) / paidOrderCount) : 0;

  return {
    grossSales,
    discounts,
    tax,
    shipping,
    capturedRevenue,
    refunds,
    netRevenue,
    successfulPayments,
    averageOrderValue,
  };
}

/**
 * 1. Dashboard Overview KPIs
 */
export async function getDashboardOverview(query = {}) {
  const { range, start, end, prevStart, prevEnd } = resolveDateRange(query);

  const [
    revCurrent,
    revPrev,
    totalOrders,
    prevOrders,
    pendingOrders,
    totalCustomers,
    newCustomers,
    prevNewCustomers,
    totalProducts,
    inventoryRows,
  ] = await Promise.all([
    computeRevenueSummary(start, end),
    computeRevenueSummary(prevStart, prevEnd),
    prisma.order.count({ where: { createdAt: { gte: start, lte: end } } }),
    prisma.order.count({ where: { createdAt: { gte: prevStart, lte: prevEnd } } }),
    prisma.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING'] } } }),
    prisma.user.count({ where: { role: 'CUSTOMER', deletedAt: null } }),
    prisma.user.count({
      where: { role: 'CUSTOMER', deletedAt: null, createdAt: { gte: start, lte: end } },
    }),
    prisma.user.count({
      where: { role: 'CUSTOMER', deletedAt: null, createdAt: { gte: prevStart, lte: prevEnd } },
    }),
    prisma.product.count({ where: { deletedAt: null } }),
    prisma.inventory.findMany({
      where: { product: { deletedAt: null } },
      select: { stockQuantity: true, lowStockThreshold: true },
    }),
  ]);

  let lowStockProducts = 0;
  let outOfStockProducts = 0;
  for (const inv of inventoryRows) {
    if (inv.stockQuantity <= 0) outOfStockProducts += 1;
    else if (inv.stockQuantity <= inv.lowStockThreshold) lowStockProducts += 1;
  }

  return {
    range: { label: range, startDate: start.toISOString(), endDate: end.toISOString() },
    currency: 'INR',
    kpis: {
      totalRevenue: revCurrent.netRevenue,
      totalRevenueChange: calcPercentChange(revCurrent.netRevenue, revPrev.netRevenue),
      grossSales: revCurrent.grossSales,
      discounts: revCurrent.discounts,
      refunds: revCurrent.refunds,
      capturedRevenue: revCurrent.capturedRevenue,
      totalOrders,
      totalOrdersChange: calcPercentChange(totalOrders, prevOrders),
      totalCustomers,
      newCustomers,
      newCustomersChange: calcPercentChange(newCustomers, prevNewCustomers),
      totalProducts,
      averageOrderValue: revCurrent.averageOrderValue,
      successfulPayments: revCurrent.successfulPayments,
      pendingOrders,
      lowStockProducts,
      outOfStockProducts,
    },
  };
}

/**
 * 2. Sales Trend Analytics (fills zero-sales days/buckets)
 */
export async function getSalesAnalytics(query = {}) {
  const { range, start, end } = resolveDateRange(query);
  const interval = query.interval || 'day';

  const [orders, payments, refunds] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: start, lte: end }, status: { not: 'CANCELLED' } },
      select: { createdAt: true, totalAmount: true },
    }),
    prisma.payment.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        status: { in: CAPTURED_LIKE_STATUSES },
      },
      select: { createdAt: true, amount: true },
    }),
    prisma.refund.findMany({
      where: { createdAt: { gte: start, lte: end }, status: 'PROCESSED' },
      select: { createdAt: true, amount: true },
    }),
  ]);

  const map = new Map();

  // Seed continuous buckets for daily interval (capped at 366 days)
  if (interval === 'day') {
    const cursor = new Date(start);
    let safety = 0;
    while (cursor <= end && safety < 366) {
      const key = toYmd(cursor);
      map.set(key, { date: key, revenue: 0, grossOrdersValue: 0, orders: 0, refunds: 0 });
      cursor.setDate(cursor.getDate() + 1);
      safety += 1;
    }
  }

  for (const o of orders) {
    const key = bucketKey(o.createdAt, interval);
    const entry = map.get(key) || { date: key, revenue: 0, grossOrdersValue: 0, orders: 0, refunds: 0 };
    entry.orders += 1;
    entry.grossOrdersValue = toMoney(entry.grossOrdersValue + Number(o.totalAmount));
    map.set(key, entry);
  }

  for (const p of payments) {
    const key = bucketKey(p.createdAt, interval);
    const entry = map.get(key) || { date: key, revenue: 0, grossOrdersValue: 0, orders: 0, refunds: 0 };
    entry.revenue = toMoney(entry.revenue + Number(p.amount));
    map.set(key, entry);
  }

  for (const r of refunds) {
    const key = bucketKey(r.createdAt, interval);
    const entry = map.get(key) || { date: key, revenue: 0, grossOrdersValue: 0, orders: 0, refunds: 0 };
    entry.refunds = toMoney(entry.refunds + Number(r.amount));
    map.set(key, entry);
  }

  const series = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    range: { label: range, interval, startDate: start.toISOString(), endDate: end.toISOString() },
    currency: 'INR',
    series,
  };
}

/**
 * 3. Revenue Breakdown Analytics
 */
export async function getRevenueAnalytics(query = {}) {
  const { range, start, end, prevStart, prevEnd } = resolveDateRange(query);
  const [current, previous] = await Promise.all([
    computeRevenueSummary(start, end),
    computeRevenueSummary(prevStart, prevEnd),
  ]);

  return {
    range: { label: range, startDate: start.toISOString(), endDate: end.toISOString() },
    currency: 'INR',
    current,
    previous,
    changePercent: {
      netRevenue: calcPercentChange(current.netRevenue, previous.netRevenue),
      grossSales: calcPercentChange(current.grossSales, previous.grossSales),
      capturedRevenue: calcPercentChange(current.capturedRevenue, previous.capturedRevenue),
    },
  };
}

/**
 * 4. Order Analytics
 */
export async function getOrderAnalytics(query = {}) {
  const { range, start, end } = resolveDateRange(query);
  const limit = Number(query.limit) || 8;

  const [statusGroups, recentOrders] = await Promise.all([
    prisma.order.groupBy({
      by: ['status'],
      where: { createdAt: { gte: start, lte: end } },
      _count: { _all: true },
    }),
    prisma.order.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        currency: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  const distribution = statusGroups.map((g) => ({
    status: g.status,
    count: g._count._all,
  }));
  const totalOrders = distribution.reduce((sum, item) => sum + item.count, 0);

  return {
    range: { label: range, startDate: start.toISOString(), endDate: end.toISOString() },
    totalOrders,
    distribution,
    recentOrders: recentOrders.map((o) => ({
      ...o,
      totalAmount: Number(o.totalAmount),
    })),
  };
}

/**
 * 5. Product Analytics
 */
export async function getProductAnalytics(query = {}) {
  const { start, end } = resolveDateRange(query);
  const limit = Number(query.limit) || 8;

  const [totalProducts, activeProducts, inactiveProducts, groupedItems, inventoryRows] =
    await Promise.all([
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.product.count({ where: { deletedAt: null, isActive: true } }),
      prisma.product.count({ where: { deletedAt: null, isActive: false } }),
      prisma.orderItem.groupBy({
        by: ['productId'],
        where: { order: { createdAt: { gte: start, lte: end }, status: { not: 'CANCELLED' } } },
        _sum: { quantity: true, lineTotal: true },
        orderBy: { _sum: { lineTotal: 'desc' } },
        take: limit,
      }),
      prisma.inventory.findMany({
        where: { product: { deletedAt: null } },
        include: {
          product: {
            select: {
              id: true,
              title: true,
              sku: true,
              images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1, select: { url: true } },
            },
          },
        },
      }),
    ]);

  const productIds = groupedItems.map((g) => g.productId);
  const productsMap = new Map();
  if (productIds.length > 0) {
    const prods = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        title: true,
        sku: true,
        inventory: { select: { stockQuantity: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1, select: { url: true } },
      },
    });
    for (const p of prods) productsMap.set(p.id, p);
  }

  const topProducts = groupedItems.map((g) => {
    const p = productsMap.get(g.productId);
    return {
      productId: g.productId,
      title: p?.title || 'Unknown Product',
      sku: p?.sku || '—',
      image: p?.images?.[0]?.url || null,
      unitsSold: Number(g._sum.quantity || 0),
      revenue: toMoney(g._sum.lineTotal),
      stockQuantity: p?.inventory?.stockQuantity ?? 0,
    };
  });

  const lowStock = [];
  let outOfStockCount = 0;
  let lowStockCount = 0;

  for (const inv of inventoryRows) {
    if (inv.stockQuantity <= 0) {
      outOfStockCount += 1;
      lowStock.push({
        productId: inv.productId,
        title: inv.product.title,
        sku: inv.product.sku,
        image: inv.product.images?.[0]?.url || null,
        stockQuantity: inv.stockQuantity,
        lowStockThreshold: inv.lowStockThreshold,
        status: 'OUT_OF_STOCK',
      });
    } else if (inv.stockQuantity <= inv.lowStockThreshold) {
      lowStockCount += 1;
      lowStock.push({
        productId: inv.productId,
        title: inv.product.title,
        sku: inv.product.sku,
        image: inv.product.images?.[0]?.url || null,
        stockQuantity: inv.stockQuantity,
        lowStockThreshold: inv.lowStockThreshold,
        status: 'LOW_STOCK',
      });
    }
  }

  return {
    counts: {
      totalProducts,
      activeProducts,
      inactiveProducts,
      outOfStockProducts: outOfStockCount,
      lowStockProducts: lowStockCount,
    },
    topProducts,
    lowStockProducts: lowStock.slice(0, limit),
  };
}

/**
 * 6. Inventory Analytics
 */
export async function getInventoryAnalytics(query = {}) {
  const limit = Number(query.limit) || 10;

  const [inventoryRows, recentMovements] = await Promise.all([
    prisma.inventory.findMany({
      where: { product: { deletedAt: null } },
      include: {
        product: { select: { id: true, title: true, sku: true } },
      },
    }),
    prisma.inventoryMovement.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, title: true, sku: true } },
      },
    }),
  ]);

  let totalAvailableStock = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const inv of inventoryRows) {
    totalAvailableStock += Math.max(0, inv.stockQuantity - inv.reservedQuantity);
    if (inv.stockQuantity <= 0) outOfStockCount += 1;
    else if (inv.stockQuantity <= inv.lowStockThreshold) lowStockCount += 1;
  }

  return {
    summary: {
      totalItems: inventoryRows.length,
      totalAvailableStock,
      lowStockCount,
      outOfStockCount,
    },
    lowStockItems: inventoryRows
      .filter((i) => i.stockQuantity <= i.lowStockThreshold)
      .sort((a, b) => a.stockQuantity - b.stockQuantity)
      .slice(0, limit)
      .map((i) => ({
        productId: i.productId,
        title: i.product.title,
        sku: i.product.sku,
        stockQuantity: i.stockQuantity,
        lowStockThreshold: i.lowStockThreshold,
      })),
    recentMovements: recentMovements.map((m) => ({
      id: m.id,
      productId: m.productId,
      productTitle: m.product.title,
      productSku: m.product.sku,
      type: m.type,
      changeAmount: m.changeAmount,
      previousQuantity: m.previousQuantity,
      newQuantity: m.newQuantity,
      reason: m.reason,
      createdAt: m.createdAt,
    })),
  };
}

/**
 * 7. Customer Analytics (safe projection — never exposes passwordHash or tokens)
 */
export async function getCustomerAnalytics(query = {}) {
  const { start, end } = resolveDateRange(query);
  const limit = Number(query.limit) || 8;

  const [totalCustomers, newCustomers, orderByCustomer, recentCustomers] = await Promise.all([
    prisma.user.count({ where: { role: 'CUSTOMER', deletedAt: null } }),
    prisma.user.count({
      where: { role: 'CUSTOMER', deletedAt: null, createdAt: { gte: start, lte: end } },
    }),
    prisma.order.groupBy({
      by: ['userId'],
      where: { status: { not: 'CANCELLED' } },
      _count: { _all: true },
      _sum: { totalAmount: true },
      orderBy: { _sum: { totalAmount: 'desc' } },
    }),
    prisma.user.findMany({
      where: { role: 'CUSTOMER', deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { id: true, name: true, email: true, isActive: true, createdAt: true },
    }),
  ]);

  const customersWithOrders = orderByCustomer.length;
  const repeatCustomers = orderByCustomer.filter((c) => c._count._all >= 2).length;
  const topUserIds = orderByCustomer.slice(0, limit).map((c) => c.userId);
  const userMap = new Map();
  if (topUserIds.length > 0) {
    const users = await prisma.user.findMany({
      where: { id: { in: topUserIds } },
      select: { id: true, name: true, email: true },
    });
    for (const u of users) userMap.set(u.id, u);
  }

  return {
    summary: {
      totalCustomers,
      newCustomers,
      customersWithOrders,
      repeatCustomers,
    },
    topCustomers: orderByCustomer.slice(0, limit).map((c) => {
      const u = userMap.get(c.userId);
      return {
        userId: c.userId,
        name: u?.name || 'Customer',
        email: u?.email || '—',
        orderCount: c._count._all,
        totalSpent: toMoney(c._sum.totalAmount),
      };
    }),
    recentCustomers,
  };
}

/**
 * 8. Payment Analytics
 */
export async function getPaymentAnalytics(query = {}) {
  const { range, start, end } = resolveDateRange(query);
  const limit = Number(query.limit) || 8;

  const [statusGroups, capturedAgg, refundAgg, recentPayments] = await Promise.all([
    prisma.payment.groupBy({
      by: ['status'],
      where: { createdAt: { gte: start, lte: end } },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: {
        createdAt: { gte: start, lte: end },
        status: { in: CAPTURED_LIKE_STATUSES },
      },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.refund.aggregate({
      where: { createdAt: { gte: start, lte: end }, status: 'PROCESSED' },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.payment.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        gatewayOrderId: true,
        gatewayPaymentId: true,
        amount: true,
        currency: true,
        method: true,
        status: true,
        createdAt: true,
        order: { select: { id: true, orderNumber: true } },
      },
    }),
  ]);

  const distribution = statusGroups.map((g) => ({
    status: g.status,
    count: g._count._all,
    amount: toMoney(g._sum.amount),
  }));
  const totalAttempts = distribution.reduce((s, d) => s + d.count, 0);

  return {
    range: { label: range, startDate: start.toISOString(), endDate: end.toISOString() },
    currency: 'INR',
    summary: {
      totalAttempts,
      successfulPayments: capturedAgg._count._all,
      capturedAmount: toMoney(capturedAgg._sum.amount),
      refundCount: refundAgg._count._all,
      refundAmount: toMoney(refundAgg._sum.amount),
    },
    distribution,
    recentPayments: recentPayments.map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
  };
}

/**
 * 9. Recent Activity Feed (aggregated from real recorded events)
 */
export async function getRecentActivity(limit = 15) {
  const perSource = Math.max(3, Math.ceil(limit / 3));

  const [orders, payments, users, movements, refunds] = await Promise.all([
    prisma.order.findMany({
      take: perSource,
      orderBy: { createdAt: 'desc' },
      select: { id: true, orderNumber: true, totalAmount: true, status: true, createdAt: true },
    }),
    prisma.payment.findMany({
      take: perSource,
      where: { status: 'CAPTURED' },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, gatewayPaymentId: true, amount: true, updatedAt: true, order: { select: { orderNumber: true } } },
    }),
    prisma.user.findMany({
      take: perSource,
      where: { role: 'CUSTOMER', deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, createdAt: true },
    }),
    prisma.inventoryMovement.findMany({
      take: perSource,
      orderBy: { createdAt: 'desc' },
      select: { id: true, type: true, changeAmount: true, createdAt: true, product: { select: { title: true } } },
    }),
    prisma.refund.findMany({
      take: perSource,
      orderBy: { createdAt: 'desc' },
      select: { id: true, gatewayRefundId: true, amount: true, status: true, createdAt: true },
    }),
  ]);

  const events = [
    ...orders.map((o) => ({
      id: `order-${o.id}`,
      type: 'ORDER_CREATED',
      description: `Order ${o.orderNumber} placed (₹${Number(o.totalAmount).toFixed(2)})`,
      link: '/admin/orders',
      timestamp: o.createdAt,
    })),
    ...payments.map((p) => ({
      id: `payment-${p.id}`,
      type: 'PAYMENT_CAPTURED',
      description: `Payment captured for ${p.order?.orderNumber || p.gatewayPaymentId} (₹${Number(p.amount).toFixed(2)})`,
      link: '/admin/payments',
      timestamp: p.updatedAt,
    })),
    ...users.map((u) => ({
      id: `user-${u.id}`,
      type: 'CUSTOMER_REGISTERED',
      description: `New customer registered: ${u.name}`,
      link: '/admin',
      timestamp: u.createdAt,
    })),
    ...movements.map((m) => ({
      id: `inv-${m.id}`,
      type: 'INVENTORY_MOVEMENT',
      description: `${m.product?.title || 'Product'}: ${m.type} (${m.changeAmount > 0 ? '+' : ''}${m.changeAmount})`,
      link: '/admin/inventory',
      timestamp: m.createdAt,
    })),
    ...refunds.map((r) => ({
      id: `refund-${r.id}`,
      type: 'REFUND_PROCESSED',
      description: `Refund ${r.gatewayRefundId} (${r.status}) — ₹${Number(r.amount).toFixed(2)}`,
      link: '/admin/payments',
      timestamp: r.createdAt,
    })),
  ];

  return events
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
}

/**
 * 10. Report Generator (JSON + safe CSV export)
 */
export async function generateReport(type, query = {}) {
  const { range, start, end } = resolveDateRange(query);

  let columns = [];
  let rows = [];
  let summary = {};

  if (type === 'sales') {
    const data = await getSalesAnalytics({ range, startDate: start.toISOString(), endDate: end.toISOString(), interval: 'day' });
    columns = [
      { key: 'date', label: 'Date' },
      { key: 'orders', label: 'Orders' },
      { key: 'grossOrdersValue', label: 'Gross Order Value (INR)' },
      { key: 'revenue', label: 'Captured Revenue (INR)' },
      { key: 'refunds', label: 'Refunds (INR)' },
    ];
    rows = data.series;
    summary = {
      totalDays: rows.length,
      totalOrders: rows.reduce((s, r) => s + r.orders, 0),
      totalRevenue: toMoney(rows.reduce((s, r) => s + r.revenue, 0)),
      totalRefunds: toMoney(rows.reduce((s, r) => s + r.refunds, 0)),
    };
  } else if (type === 'orders') {
    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: start, lte: end } },
      orderBy: { createdAt: 'desc' },
      select: {
        orderNumber: true,
        status: true,
        paymentStatus: true,
        subtotal: true,
        discountAmount: true,
        shippingFee: true,
        totalAmount: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
    });
    columns = [
      { key: 'orderNumber', label: 'Order Number' },
      { key: 'customer', label: 'Customer' },
      { key: 'status', label: 'Status' },
      { key: 'paymentStatus', label: 'Payment Status' },
      { key: 'totalAmount', label: 'Total (INR)' },
      { key: 'createdAt', label: 'Date' },
    ];
    rows = orders.map((o) => ({
      orderNumber: o.orderNumber,
      customer: o.user?.name || '—',
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalAmount: toMoney(o.totalAmount),
      createdAt: toYmd(o.createdAt),
    }));
    summary = {
      count: rows.length,
      totalValue: toMoney(rows.reduce((s, r) => s + r.totalAmount, 0)),
    };
  } else if (type === 'products') {
    const data = await getProductAnalytics({ range, startDate: start.toISOString(), endDate: end.toISOString(), limit: 100 });
    columns = [
      { key: 'title', label: 'Product' },
      { key: 'sku', label: 'SKU' },
      { key: 'unitsSold', label: 'Units Sold' },
      { key: 'revenue', label: 'Revenue (INR)' },
      { key: 'stockQuantity', label: 'Available Stock' },
    ];
    rows = data.topProducts;
    summary = data.counts;
  } else if (type === 'inventory') {
    const inv = await prisma.inventory.findMany({
      where: { product: { deletedAt: null } },
      include: { product: { select: { title: true, sku: true, isActive: true } } },
      orderBy: { stockQuantity: 'asc' },
    });
    columns = [
      { key: 'title', label: 'Product' },
      { key: 'sku', label: 'SKU' },
      { key: 'stockQuantity', label: 'Stock Quantity' },
      { key: 'lowStockThreshold', label: 'Low Stock Threshold' },
      { key: 'status', label: 'Stock Status' },
    ];
    rows = inv.map((i) => ({
      title: i.product.title,
      sku: i.product.sku,
      stockQuantity: i.stockQuantity,
      lowStockThreshold: i.lowStockThreshold,
      status: i.stockQuantity <= 0 ? 'OUT_OF_STOCK' : i.stockQuantity <= i.lowStockThreshold ? 'LOW_STOCK' : 'IN_STOCK',
    }));
    summary = {
      totalItems: rows.length,
      totalStock: rows.reduce((s, r) => s + r.stockQuantity, 0),
    };
  } else if (type === 'customers') {
    const users = await prisma.user.findMany({
      where: { role: 'CUSTOMER', deletedAt: null, createdAt: { gte: start, lte: end } },
      orderBy: { createdAt: 'desc' },
      select: { name: true, email: true, isActive: true, createdAt: true },
    });
    columns = [
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'isActive', label: 'Active' },
      { key: 'createdAt', label: 'Registered Date' },
    ];
    rows = users.map((u) => ({
      name: u.name,
      email: u.email,
      isActive: u.isActive ? 'Yes' : 'No',
      createdAt: toYmd(u.createdAt),
    }));
    summary = { newCustomers: rows.length };
  } else if (type === 'payments') {
    const payments = await prisma.payment.findMany({
      where: { createdAt: { gte: start, lte: end } },
      orderBy: { createdAt: 'desc' },
      select: {
        gatewayPaymentId: true,
        gatewayOrderId: true,
        amount: true,
        refundedAmount: true,
        currency: true,
        method: true,
        status: true,
        createdAt: true,
        order: { select: { orderNumber: true } },
      },
    });
    columns = [
      { key: 'reference', label: 'Payment Ref' },
      { key: 'orderNumber', label: 'Order Number' },
      { key: 'method', label: 'Method' },
      { key: 'status', label: 'Status' },
      { key: 'amount', label: 'Amount (INR)' },
      { key: 'refundedAmount', label: 'Refunded (INR)' },
      { key: 'createdAt', label: 'Date' },
    ];
    rows = payments.map((p) => ({
      reference: p.gatewayPaymentId || p.gatewayOrderId,
      orderNumber: p.order?.orderNumber || '—',
      method: p.method || '—',
      status: p.status,
      amount: toMoney(p.amount),
      refundedAmount: toMoney(p.refundedAmount),
      createdAt: toYmd(p.createdAt),
    }));
    summary = {
      totalPayments: rows.length,
      capturedTotal: toMoney(
        payments
          .filter((p) => CAPTURED_LIKE_STATUSES.includes(p.status))
          .reduce((s, p) => s + Number(p.amount), 0)
      ),
    };
  } else {
    throw new ApiError(400, 'Unsupported report type');
  }

  return {
    type,
    range: { label: range, startDate: start.toISOString(), endDate: end.toISOString() },
    columns,
    rows,
    summary,
    csv: query.format === 'csv' ? rowsToCsv(columns, rows) : undefined,
  };
}
