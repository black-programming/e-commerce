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
const adminEmail = `cart.admin.${ts}@example.com`;
const customerAEmail = `cart.custA.${ts}@example.com`;
const customerBEmail = `cart.custB.${ts}@example.com`;
const testPassword = 'Password@123';

let adminToken = '';
let tokenA = '';
let tokenB = '';
let categoryId = '';
let product1Id = '';
let product2Id = '';
let inactiveProductId = '';
let cartItem1Id = '';

describe('Phase 8 Shopping Cart API Integration Tests', () => {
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
        name: 'Customer A',
        email: customerAEmail,
        password: testPassword,
        confirmPassword: testPassword,
      }),
    });
    tokenA = (await regA.json()).data.accessToken;

    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Customer B',
        email: customerBEmail,
        password: testPassword,
        confirmPassword: testPassword,
      }),
    });
    tokenB = (await regB.json()).data.accessToken;

    await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Cart Admin',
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
      body: JSON.stringify({ name: `Cart Cat ${ts}` }),
    });
    categoryId = (await catRes.json()).data.id;

    const p1Res = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: `Cart Item One ${ts}`,
        sku: `CRT-ONE-${ts}`,
        description: 'First test product for shopping cart.',
        categoryId,
        price: 1000.5,
        stockQuantity: 5,
      }),
    });
    product1Id = (await p1Res.json()).data.id;

    const p2Res = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: `Cart Item Two ${ts}`,
        sku: `CRT-TWO-${ts}`,
        description: 'Second test product for shopping cart.',
        categoryId,
        price: 499.25,
        stockQuantity: 3,
      }),
    });
    product2Id = (await p2Res.json()).data.id;

    const p3Res = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: `Cart Inactive ${ts}`,
        sku: `CRT-INA-${ts}`,
        description: 'Inactive product should not be added to cart.',
        categoryId,
        price: 250,
        stockQuantity: 10,
        isActive: false,
      }),
    });
    inactiveProductId = (await p3Res.json()).data.id;
  });

  after(async () => {
    const ids = [product1Id, product2Id, inactiveProductId].filter(Boolean);
    if (ids.length > 0) {
      await prisma.product.deleteMany({ where: { id: { in: ids } } });
    }
    if (categoryId) {
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, customerAEmail, customerBEmail] } },
    });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it('1. Rejects unauthenticated cart access (401)', async () => {
    const res = await fetch(`${baseUrl}/cart`);
    assert.equal(res.status, 401);
  });

  it('2. Adds item, increments existing item, and adds second product with exact decimal totals', async () => {
    const add1 = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId: product1Id, quantity: 2 }),
    });
    const b1 = await add1.json();
    assert.equal(add1.status, 200);
    assert.equal(b1.data.totalQuantity, 2);
    assert.equal(b1.data.subtotal, 2001);
    cartItem1Id = b1.data.items[0].id;

    // Add same product again -> quantity becomes 3 (no duplicate row)
    const addAgain = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId: product1Id, quantity: 1 }),
    });
    const bAgain = await addAgain.json();
    assert.equal(addAgain.status, 200);
    assert.equal(bAgain.data.itemCount, 1);
    assert.equal(bAgain.data.totalQuantity, 3);
    assert.equal(bAgain.data.subtotal, 3001.5);

    // Add second product
    const add2 = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId: product2Id, quantity: 2 }),
    });
    const b2 = await add2.json();
    assert.equal(add2.status, 200);
    assert.equal(b2.data.itemCount, 2);
    assert.equal(b2.data.totalQuantity, 5);
    assert.equal(b2.data.subtotal, 4000); // 3001.5 + 998.5
  });

  it('3. Rejects invalid quantities, stock overflow, and inactive products', async () => {
    const zeroQty = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId: product1Id, quantity: 0 }),
    });
    assert.equal(zeroQty.status, 400);

    // product1 has stock=5, already 3 in cart -> adding 3 more exceeds stock
    const overStock = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId: product1Id, quantity: 3 }),
    });
    assert.equal(overStock.status, 400);

    const inactiveRes = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ productId: inactiveProductId, quantity: 1 }),
    });
    assert.equal(inactiveRes.status, 404);
  });

  it('4. Updates quantity, blocks cross-user cart modification, and reflects DB price changes', async () => {
    // Customer B cannot modify Customer A's cart item
    const crossUser = await fetch(`${baseUrl}/cart/items/${cartItem1Id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({ quantity: 1 }),
    });
    assert.equal(crossUser.status, 404);

    // Update quantity to 4
    const upd = await fetch(`${baseUrl}/cart/items/${cartItem1Id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ quantity: 4 }),
    });
    const updBody = await upd.json();
    assert.equal(upd.status, 200);
    assert.equal(updBody.data.totalQuantity, 6);

    // Admin updates product1 price -> GET /api/cart reflects new authoritative price
    await fetch(`${baseUrl}/products/${product1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ price: 1200 }),
    });

    const getRes = await fetch(`${baseUrl}/cart`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const getBody = await getRes.json();
    assert.equal(getRes.status, 200);
    // 4 * 1200 + 2 * 499.25 = 4800 + 998.5 = 5798.5
    assert.equal(getBody.data.subtotal, 5798.5);
  });

  it('5. Removes item, clears cart, and merges guest cart safely', async () => {
    const delItem = await fetch(`${baseUrl}/cart/items/${cartItem1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const delBody = await delItem.json();
    assert.equal(delItem.status, 200);
    assert.equal(delBody.data.itemCount, 1);

    const clearRes = await fetch(`${baseUrl}/cart`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const clearBody = await clearRes.json();
    assert.equal(clearRes.status, 200);
    assert.equal(clearBody.data.itemCount, 0);
    assert.equal(clearBody.data.subtotal, 0);

    // Merge guest cart (includes valid + inactive product + over-stock clamping)
    const mergeRes = await fetch(`${baseUrl}/cart/merge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        items: [
          { productId: product1Id, quantity: 10 }, // clamped to stock=5
          { productId: inactiveProductId, quantity: 1 }, // skipped
        ],
      }),
    });
    const mergeBody = await mergeRes.json();
    assert.equal(mergeRes.status, 200);
    assert.equal(mergeBody.data.mergedCount, 1);
    assert.equal(mergeBody.data.skippedItems.length, 1);
    assert.equal(mergeBody.data.cart.totalQuantity, 5);
  });
});
