process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';

let app;
let disconnectDatabase;
let prisma;
let validateEnv;

let server;
let baseUrl;

const ts = Date.now();
const adminEmail = `ord.admin.${ts}@example.com`;
const userAEmail = `ord.a.${ts}@example.com`;
const userBEmail = `ord.b.${ts}@example.com`;
const testPassword = 'Password@123';

let adminToken = '';
let tokenA = '';
let tokenB = '';
let categoryId = '';
let productId = '';
let addrId = '';
let order1Id = '';
let order1Number = '';
let idempotencyKey1 = crypto.randomUUID();

describe('Phase 10 Order Management System Integration Tests', () => {
  before(async () => {
    ({ default: app } = await import('../src/app.js'));
    ({ disconnectDatabase, prisma } = await import('../src/config/db.js'));
    ({ validateEnv } = await import('../src/config/env.js'));
    validateEnv();

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });

    const regA = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Order User A',
        email: userAEmail,
        password: testPassword,
        confirmPassword: testPassword,
      }),
    });
    tokenA = (await regA.json()).data.accessToken;

    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Order User B',
        email: userBEmail,
        password: testPassword,
        confirmPassword: testPassword,
      }),
    });
    tokenB = (await regB.json()).data.accessToken;

    await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Order Admin',
        email: adminEmail,
        password: testPassword,
        confirmPassword: testPassword,
      }),
    });
    await prisma.user.update({ where: { email: adminEmail }, data: { role: 'ADMIN' } });
    const adminLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    });
    adminToken = (await adminLogin.json()).data.accessToken;

    const catRes = await fetch(`${baseUrl}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: `Orders Cat ${ts}` }),
    });
    categoryId = (await catRes.json()).data.id;

    const prodRes = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: `Order Test Headphones ${ts}`,
        sku: `ORD-HP-${ts}`,
        description: 'Product used to test atomic order creation and inventory.',
        categoryId,
        price: 2000,
        stockQuantity: 5,
      }),
    });
    productId = (await prodRes.json()).data.id;

    const addrRes = await fetch(`${baseUrl}/addresses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        fullName: 'Aarav Order',
        phoneNumber: '+91 9876543210',
        addressLine1: '10 MG Road, Bengaluru',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        addressType: 'HOME',
      }),
    });
    addrId = (await addrRes.json()).data.id;
  });

  after(async () => {
    if (order1Id) {
      await prisma.order.deleteMany({ where: { id: order1Id } });
    }
    if (productId) {
      await prisma.product.deleteMany({ where: { id: productId } });
    }
    if (categoryId) {
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, userAEmail, userBEmail] } },
    });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it('1. Rejects placing order with empty cart (400)', async () => {
    const res = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ addressId: addrId, shippingMethod: 'STANDARD' }),
    });
    assert.equal(res.status, 400);
  });

  it('2. Places order atomically, deducts stock, snapshots items/address, clears cart, and enforces idempotency', async () => {
    await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId, quantity: 2 }),
    });

    const placeRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
        'Idempotency-Key': idempotencyKey1,
      },
      body: JSON.stringify({ addressId: addrId, shippingMethod: 'EXPRESS' }),
    });
    const placeBody = await placeRes.json();
    assert.equal(placeRes.status, 201);
    assert.ok(placeBody.data.orderNumber.startsWith('ORD-'));
    // 2 * 2000 + 199 express = 4199
    assert.equal(placeBody.data.total, 4199);
    assert.equal(placeBody.data.items[0].productSku, `ORD-HP-${ts}`);
    assert.equal(placeBody.data.shippingAddress.fullName, 'Aarav Order');
    assert.equal(placeBody.data.inventoryDeducted, true);
    order1Id = placeBody.data.id;
    order1Number = placeBody.data.orderNumber;

    // Idempotent replay returns same order (200) without deducting stock again
    const replayRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
        'Idempotency-Key': idempotencyKey1,
      },
      body: JSON.stringify({ addressId: addrId, shippingMethod: 'EXPRESS' }),
    });
    const replayBody = await replayRes.json();
    assert.equal(replayRes.status, 200);
    assert.equal(replayBody.data.id, order1Id);

    // Inventory deducted once: 5 - 2 = 3
    const inv = await prisma.inventory.findUnique({ where: { productId } });
    assert.equal(inv.stockQuantity, 3);

    // Cart cleared
    const cartRes = await fetch(`${baseUrl}/cart`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal((await cartRes.json()).data.itemCount, 0);
  });

  it('3. Enforces ownership isolation & retrieves order history and tracking', async () => {
    const crossGet = await fetch(`${baseUrl}/orders/${order1Id}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossGet.status, 404);

    const listRes = await fetch(`${baseUrl}/orders?page=1&limit=10`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.ok(listBody.data.some((o) => o.orderNumber === order1Number));

    const trkRes = await fetch(`${baseUrl}/orders/${order1Id}/tracking`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const trkBody = await trkRes.json();
    assert.equal(trkRes.status, 200);
    assert.equal(trkBody.data.timeline.length, 7);
    assert.equal(trkBody.data.timeline[0].completed, true);
  });

  it('4. Admin manages order statuses, rejects invalid transitions, and retrieves stats', async () => {
    const custAdmin = await fetch(`${baseUrl}/admin/orders`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(custAdmin.status, 403);

    // Invalid jump: PENDING -> DELIVERED must fail (400)
    const badTrans = await fetch(`${baseUrl}/admin/orders/${order1Id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'DELIVERED' }),
    });
    assert.equal(badTrans.status, 400);

    // Valid: PENDING -> CONFIRMED
    const confirmRes = await fetch(`${baseUrl}/admin/orders/${order1Id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'CONFIRMED', note: 'Verified by admin' }),
    });
    assert.equal(confirmRes.status, 200);

    const statsRes = await fetch(`${baseUrl}/admin/orders/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(statsRes.status, 200);
  });

  it('5. Customer cancels order and restores deducted inventory exactly once', async () => {
    const cancelRes = await fetch(`${baseUrl}/orders/${order1Id}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ reason: 'Changed my mind' }),
    });
    const cancelBody = await cancelRes.json();
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelBody.data.status, 'CANCELLED');
    assert.equal(cancelBody.data.inventoryRestored, true);

    // Inventory restored: 3 + 2 = 5
    const inv = await prisma.inventory.findUnique({ where: { productId } });
    assert.equal(inv.stockQuantity, 5);

    // Second cancel must fail (400) — prevents double restoration
    const cancelAgain = await fetch(`${baseUrl}/orders/${order1Id}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ reason: 'Retry' }),
    });
    assert.equal(cancelAgain.status, 400);
  });
});
