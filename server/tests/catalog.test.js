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
const adminEmail = `cat.admin.${ts}@example.com`;
const customerEmail = `cat.cust.${ts}@example.com`;
const testPassword = 'Password@123';

let adminToken = '';
let customerToken = '';
let createdCategoryId = '';
let createdProductId = '';

describe('Phase 5 Category & Product API Integration Tests', () => {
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

    // Register customer & admin test accounts
    const custReg = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Catalog Customer',
        email: customerEmail,
        password: testPassword,
        confirmPassword: testPassword,
      }),
    });
    const custBody = await custReg.json();
    customerToken = custBody.data.accessToken;

    await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Catalog Admin',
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
    const adminBody = await adminLogin.json();
    adminToken = adminBody.data.accessToken;
  });

  after(async () => {
    if (createdProductId) {
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
    if (createdCategoryId) {
      await prisma.category.deleteMany({ where: { id: createdCategoryId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, customerEmail] } },
    });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it('1. Rejects unauthenticated and customer category creation', async () => {
    const unauth = await fetch(`${baseUrl}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: `Unauth Cat ${ts}` }),
    });
    assert.equal(unauth.status, 401);

    const cust = await fetch(`${baseUrl}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ name: `Cust Cat ${ts}` }),
    });
    assert.equal(cust.status, 403);
  });

  it('2. Admin creates, lists, gets, and updates a category', async () => {
    const createRes = await fetch(`${baseUrl}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: `Test Gadgets ${ts}`,
        description: 'Integration test category',
      }),
    });
    const createBody = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(createBody.success, true);
    createdCategoryId = createBody.data.id;

    // Duplicate check
    const dupRes = await fetch(`${baseUrl}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: `Test Gadgets ${ts}` }),
    });
    assert.equal(dupRes.status, 409);

    const listRes = await fetch(`${baseUrl}/categories`);
    assert.equal(listRes.status, 200);

    const getRes = await fetch(`${baseUrl}/categories/${createdCategoryId}`);
    assert.equal(getRes.status, 200);

    const updateRes = await fetch(`${baseUrl}/categories/${createdCategoryId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ description: 'Updated test category description' }),
    });
    const updateBody = await updateRes.json();
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.data.description, 'Updated test category description');
  });

  it('3. Admin creates product, rejects customer product creation, and validates payloads', async () => {
    const custProd = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        title: 'Blocked Product',
        sku: `BLK-${ts}`,
        description: 'Should be rejected for customer role',
        categoryId: createdCategoryId,
        price: 999,
      }),
    });
    assert.equal(custProd.status, 403);

    const badPrice = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Invalid Price Product',
        sku: `INV-${ts}`,
        description: 'Negative price should be rejected',
        categoryId: createdCategoryId,
        price: -50,
      }),
    });
    assert.equal(badPrice.status, 400);

    const createRes = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: `Test Wireless Mouse ${ts}`,
        sku: `TST-MSE-${ts}`,
        description: 'Precision ergonomic wireless mouse for integration testing.',
        categoryId: createdCategoryId,
        price: 2499,
        compareAtPrice: 3499,
        brand: 'Aurelia Lab',
        stockQuantity: 15,
        isFeatured: true,
      }),
    });
    const createBody = await createRes.json();
    assert.equal(createRes.status, 201);
    createdProductId = createBody.data.id;
    assert.equal(createBody.data.inventory.stockQuantity, 15);
  });

  it('4. Public lists, searches, filters, sorts, and fetches product details', async () => {
    const listRes = await fetch(
      `${baseUrl}/products?category=${createdCategoryId}&minPrice=1000&maxPrice=5000&sort=price_asc&page=1&limit=5`
    );
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.success, true);
    assert.ok(listBody.pagination);
    assert.ok(listBody.data.some((p) => p.id === createdProductId));

    const searchRes = await fetch(`${baseUrl}/products/search?q=Wireless%20Mouse`);
    const searchBody = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.ok(searchBody.data.some((p) => p.id === createdProductId));

    const detailRes = await fetch(`${baseUrl}/products/${createdProductId}`);
    assert.equal(detailRes.status, 200);

    const badIdRes = await fetch(`${baseUrl}/products/not-a-uuid`);
    assert.equal(badIdRes.status, 400);
  });

  it('5. Blocks deleting category with active products, then deletes product and category cleanly', async () => {
    const blockedDel = await fetch(`${baseUrl}/categories/${createdCategoryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(blockedDel.status, 409);

    const updateProd = await fetch(`${baseUrl}/products/${createdProductId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ price: 2299, stockQuantity: 20 }),
    });
    const updateProdBody = await updateProd.json();
    assert.equal(updateProd.status, 200);
    assert.equal(updateProdBody.data.inventory.stockQuantity, 20);

    const delProd = await fetch(`${baseUrl}/products/${createdProductId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delProd.status, 200);

    const delCat = await fetch(`${baseUrl}/categories/${createdCategoryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delCat.status, 200);
  });
});
