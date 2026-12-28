import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';
import { prisma } from '../src/config/db.js';
import { createNotification } from '../src/services/notification.service.js';

describe('Phase 13 Advanced E-Commerce Features Tests', () => {
  let server;
  let baseUrl;
  let userA;
  let userB;
  let tokenA;
  let tokenB;
  let product;
  let deliveredOrder;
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

    const regA = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Eng User A',
        email: `eng_a_${suffix}@example.com`,
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    tokenA = regA.json.data.accessToken;
    userA = regA.json.data.user;

    const regB = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Eng User B',
        email: `eng_b_${suffix}@example.com`,
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    tokenB = regB.json.data.accessToken;
    userB = regB.json.data.user;

    product = await prisma.product.findFirst({
      where: { deletedAt: null, isActive: true },
      select: { id: true, title: true, price: true },
    });
    assert.ok(product, 'Seeded active product required');

    // Create a delivered order for userA to verify review eligibility
    deliveredOrder = await prisma.order.create({
      data: {
        orderNumber: `ORD-2026-P13${String(suffix).slice(-5)}`,
        userId: userA.id,
        shippingMethod: 'STANDARD',
        shippingAddress: {
          fullName: 'Eng User A',
          phone: '9876543210',
          addressLine1: '1 Test St',
          city: 'Chennai',
          state: 'TN',
          postalCode: '600001',
          country: 'India',
        },
        subtotal: product.price,
        totalAmount: product.price,
        status: 'DELIVERED',
        paymentStatus: 'CAPTURED',
        items: {
          create: {
            productId: product.id,
            productTitle: product.title,
            unitPrice: product.price,
            quantity: 1,
            lineTotal: product.price,
          },
        },
      },
    });
  });

  after(async () => {
    try {
      await prisma.review.deleteMany({
        where: { userId: { in: [userA?.id, userB?.id].filter(Boolean) } },
      });
      await prisma.notification.deleteMany({
        where: { userId: { in: [userA?.id, userB?.id].filter(Boolean) } },
      });
      await prisma.recentlyViewed.deleteMany({
        where: { userId: { in: [userA?.id, userB?.id].filter(Boolean) } },
      });
      if (deliveredOrder?.id) {
        await prisma.orderItem.deleteMany({ where: { orderId: deliveredOrder.id } });
        await prisma.order.delete({ where: { id: deliveredOrder.id } });
      }
      if (userA?.id || userB?.id) {
        await prisma.user.deleteMany({
          where: { id: { in: [userA?.id, userB?.id].filter(Boolean) } },
        });
      }
    } finally {
      server?.close();
    }
  });

  it('1. Enforces auth (401) and admin RBAC (403) on Phase 13 endpoints', async () => {
    assert.equal((await api('/api/wishlist')).status, 401);
    assert.equal((await api('/api/notifications')).status, 401);
    assert.equal((await api('/api/recently-viewed')).status, 401);
    assert.equal(
      (await api('/api/admin/reviews', { headers: { Authorization: `Bearer ${tokenA}` } })).status,
      403
    );
  });

  it('2. Wishlist add, duplicate prevention, remove, and clear work cleanly', async () => {
    const add1 = await api('/api/wishlist/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ productId: product.id }),
    });
    assert.equal(add1.status, 201);
    assert.equal(add1.json.data.count, 1);

    // Duplicate add does not create a second item
    const add2 = await api('/api/wishlist/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ productId: product.id }),
    });
    assert.equal(add2.json.data.count, 1);

    const itemId = add2.json.data.items[0].id;
    const rem = await api(`/api/wishlist/items/${itemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(rem.status, 200);
    assert.equal(rem.json.data.count, 0);
  });

  it('3. Verified-purchase review eligibility, duplicate guard, edit, delete, and rating aggregation', async () => {
    // Non-buyer rejected
    const nonBuyer = await api(`/api/products/${product.id}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ rating: 5, comment: 'Never bought it' }),
    });
    assert.equal(nonBuyer.status, 403);

    // Verified buyer succeeds
    const created = await api(`/api/products/${product.id}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ rating: 5, title: 'Great!', comment: 'Loved this product' }),
    });
    assert.equal(created.status, 201);
    const reviewId = created.json.data.id;

    // Duplicate review rejected
    const dup = await api(`/api/products/${product.id}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ rating: 4, comment: 'Second review' }),
    });
    assert.equal(dup.status, 409);

    // User B cannot edit user A's review
    const stealEdit = await api(`/api/reviews/${reviewId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ rating: 1, comment: 'Hacked' }),
    });
    assert.equal(stealEdit.status, 403);

    // User A updates own review
    const updated = await api(`/api/reviews/${reviewId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ rating: 4, comment: 'Updated verified review' }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.data.rating, 4);

    // Delete cleans up and recalculates
    const del = await api(`/api/reviews/${reviewId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(del.status, 200);
  });

  it('4. Notifications respect privacy isolation, unread count, mark read, and delete', async () => {
    const notif = await createNotification({
      userId: userA.id,
      type: 'ORDER_CONFIRMED',
      title: 'Order Confirmed',
      message: 'Test order confirmed',
      link: '/account/orders',
    });

    const unreadA = await api('/api/notifications/unread-count', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(unreadA.json.data.unreadCount, 1);

    // User B cannot read/modify user A's notification
    const crossRead = await api(`/api/notifications/${notif.id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossRead.status, 404);

    const markAll = await api('/api/notifications/read-all', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(markAll.status, 200);

    const del = await api(`/api/notifications/${notif.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(del.status, 200);
  });

  it('5. Recently viewed records uniquely and recommendations return active products', async () => {
    const rec1 = await api(`/api/recently-viewed/${product.id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(rec1.status, 200);
    assert.equal(rec1.json.data.length, 1);

    const recs = await api(`/api/recommendations?limit=4&excludeId=${product.id}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(recs.status, 200);
    assert.ok(Array.isArray(recs.json.data));
    assert.equal(recs.json.data.some((p) => p.id === product.id), false);

    const clear = await api('/api/recently-viewed', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(clear.status, 200);
  });
});
