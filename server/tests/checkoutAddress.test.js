process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

let app;
let disconnectDatabase;
let prisma;
let validateEnv;

let server;
let baseUrl;

const ts = Date.now();
const adminEmail = `chk.admin.${ts}@example.com`;
const userAEmail = `chk.a.${ts}@example.com`;
const userBEmail = `chk.b.${ts}@example.com`;
const testPassword = 'Password@123';

let adminToken = '';
let tokenA = '';
let tokenB = '';
let categoryId = '';
let productId = '';
let addr1Id = '';
let addr2Id = '';
let validCouponCode = `SAVE10_${ts}`;
let expiredCouponCode = `EXP_${ts}`;
let inactiveCouponCode = `INA_${ts}`;
let highMinCouponCode = `BIG_${ts}`;

describe('Phase 9 Address, Coupon, Shipping & Checkout Validation Tests', () => {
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
        name: 'Checkout User A',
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
        name: 'Checkout User B',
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
        name: 'Checkout Admin',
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
      body: JSON.stringify({ name: `Checkout Cat ${ts}` }),
    });
    categoryId = (await catRes.json()).data.id;

    const prodRes = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: `Checkout Item ${ts}`,
        sku: `CHK-ITM-${ts}`,
        description: 'Product used to test checkout validation calculations.',
        categoryId,
        price: 1500,
        stockQuantity: 10,
      }),
    });
    productId = (await prodRes.json()).data.id;

    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    await prisma.coupon.createMany({
      data: [
        {
          code: validCouponCode,
          discountType: 'PERCENTAGE',
          discountValue: 10,
          minOrderAmount: 500,
          maxDiscountAmount: 200,
          startsAt: yesterday,
          expiresAt: nextMonth,
          isActive: true,
        },
        {
          code: expiredCouponCode,
          discountType: 'FIXED',
          discountValue: 100,
          minOrderAmount: 0,
          startsAt: twoDaysAgo,
          expiresAt: yesterday,
          isActive: true,
        },
        {
          code: inactiveCouponCode,
          discountType: 'FIXED',
          discountValue: 100,
          minOrderAmount: 0,
          startsAt: yesterday,
          expiresAt: nextMonth,
          isActive: false,
        },
        {
          code: highMinCouponCode,
          discountType: 'FIXED',
          discountValue: 500,
          minOrderAmount: 10000,
          startsAt: yesterday,
          expiresAt: nextMonth,
          isActive: true,
        },
      ],
    });
  });

  after(async () => {
    await prisma.coupon.deleteMany({
      where: {
        code: {
          in: [validCouponCode, expiredCouponCode, inactiveCouponCode, highMinCouponCode],
        },
      },
    });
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

  it('1. Rejects unauthenticated address access (401)', async () => {
    const res = await fetch(`${baseUrl}/addresses`);
    assert.equal(res.status, 401);
  });

  it('2. Creates, lists, updates, sets default, and isolates addresses by owner', async () => {
    const create1 = await fetch(`${baseUrl}/addresses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        fullName: 'Aarav Mehta',
        phoneNumber: '+91 9876543210',
        addressLine1: '42 Indiranagar 12th Main',
        landmark: 'Near Metro Station',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        addressType: 'HOME',
      }),
    });
    const b1 = await create1.json();
    assert.equal(create1.status, 201);
    assert.equal(b1.data.isDefault, true);
    addr1Id = b1.data.id;

    // Cross-user access blocked
    const crossRead = await fetch(`${baseUrl}/addresses/${addr1Id}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossRead.status, 404);

    // Second address becomes default when requested
    const create2 = await fetch(`${baseUrl}/addresses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        fullName: 'Aarav Office',
        phoneNumber: '+91 9876500000',
        addressLine1: 'Level 7 Orion Tech Park',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560103',
        addressType: 'WORK',
        isDefault: true,
      }),
    });
    const b2 = await create2.json();
    assert.equal(create2.status, 201);
    addr2Id = b2.data.id;
    assert.equal(b2.data.isDefault, true);

    const upd = await fetch(`${baseUrl}/addresses/${addr1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ landmark: 'Opposite Park' }),
    });
    assert.equal(upd.status, 200);

    const setDef = await fetch(`${baseUrl}/addresses/${addr1Id}/default`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const setDefBody = await setDef.json();
    assert.equal(setDef.status, 200);
    assert.equal(setDefBody.data.isDefault, true);
  });

  it('3. Rejects empty cart checkout validation (400)', async () => {
    const res = await fetch(`${baseUrl}/checkout/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ addressId: addr1Id, shippingMethod: 'STANDARD' }),
    });
    assert.equal(res.status, 400);
  });

  it('4. Validates coupons (valid, expired, inactive, min-order, invalid)', async () => {
    // Add 1 unit (₹1500) to cart
    await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId, quantity: 1 }),
    });

    const validRes = await fetch(`${baseUrl}/coupons/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ code: validCouponCode }),
    });
    const validBody = await validRes.json();
    assert.equal(validRes.status, 200);
    assert.equal(validBody.data.discount, 150);

    const expRes = await fetch(`${baseUrl}/coupons/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ code: expiredCouponCode }),
    });
    assert.equal(expRes.status, 400);

    const inaRes = await fetch(`${baseUrl}/coupons/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ code: inactiveCouponCode }),
    });
    assert.equal(inaRes.status, 400);

    const minRes = await fetch(`${baseUrl}/coupons/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ code: highMinCouponCode }),
    });
    assert.equal(minRes.status, 400);

    const badRes = await fetch(`${baseUrl}/coupons/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ code: 'NONEXISTENT' }),
    });
    assert.equal(badRes.status, 404);
  });

  it('5. Computes authoritative checkout summary without creating orders or deducting stock', async () => {
    const stdRes = await fetch(`${baseUrl}/checkout/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        addressId: addr1Id,
        shippingMethod: 'STANDARD',
        couponCode: validCouponCode,
      }),
    });
    const stdBody = await stdRes.json();
    assert.equal(stdRes.status, 200);
    // Subtotal 1500 - 150 discount = 1350 (< 1999 threshold -> STANDARD fee 99) -> 1449
    assert.equal(stdBody.data.subtotal, 1500);
    assert.equal(stdBody.data.discount, 150);
    assert.equal(stdBody.data.shippingFee, 99);
    assert.equal(stdBody.data.total, 1449);
    assert.equal(stdBody.data.currency, 'INR');

    const expRes = await fetch(`${baseUrl}/checkout/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        addressId: addr1Id,
        shippingMethod: 'EXPRESS',
      }),
    });
    const expBody = await expRes.json();
    assert.equal(expRes.status, 200);
    assert.equal(expBody.data.shippingFee, 199);
    assert.equal(expBody.data.total, 1699);

    // Ensure stock was NOT deducted
    const inv = await prisma.inventory.findUnique({ where: { productId } });
    assert.equal(inv.stockQuantity, 10);

    // Delete default address promotes remaining address
    const delRes = await fetch(`${baseUrl}/addresses/${addr1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(delRes.status, 200);

    const remaining = await prisma.address.findUnique({ where: { id: addr2Id } });
    assert.equal(remaining.isDefault, true);
  });
});
