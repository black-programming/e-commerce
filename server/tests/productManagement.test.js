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
const adminEmail = `pm.admin.${ts}@example.com`;
const customerEmail = `pm.cust.${ts}@example.com`;
const testPassword = 'Password@123';

let adminToken = '';
let customerToken = '';
let categoryId = '';
let productId = '';
let uploadedImageId = '';
let variantId = '';

// Minimal valid 1x1 PNG buffer (with PNG magic bytes 89 50 4E 47)
const VALID_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('Phase 6 Product Management, Images, Variants & Inventory Tests', () => {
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

    const custReg = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'PM Customer',
        email: customerEmail,
        password: testPassword,
        confirmPassword: testPassword,
      }),
    });
    customerToken = (await custReg.json()).data.accessToken;

    await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'PM Admin',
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
      body: JSON.stringify({ name: `PM Audio ${ts}` }),
    });
    categoryId = (await catRes.json()).data.id;
  });

  after(async () => {
    if (productId) {
      await prisma.product.deleteMany({ where: { id: productId } });
    }
    if (categoryId) {
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, customerEmail] } },
    });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it('1. Admin retrieves product stats; customer is rejected (403)', async () => {
    const custStats = await fetch(`${baseUrl}/admin/products/stats`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(custStats.status, 403);

    const adminStats = await fetch(`${baseUrl}/admin/products/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const body = await adminStats.json();
    assert.equal(adminStats.status, 200);
    assert.equal(typeof body.data.totalProducts, 'number');
  });

  it('2. Creates product with variants & initial inventory movement; strips costPrice publicly', async () => {
    const createRes = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: `Studio Monitor ${ts}`,
        sku: `PM-MON-${ts}`,
        shortDescription: 'Compact reference studio monitor.',
        description: 'Flat-response studio monitor speaker with balanced TRS inputs.',
        categoryId,
        price: 12999,
        compareAtPrice: 15999,
        costPrice: 8200,
        taxRate: 18,
        brand: 'Aurelia Pro',
        material: 'MDF Acoustic Cabinet',
        tags: ['studio', 'audio'],
        stockQuantity: 4,
        lowStockThreshold: 5,
        variants: [
          {
            name: 'Matte Black (Single)',
            sku: `PM-MON-BLK-${ts}`,
            price: 12999,
            stockQuantity: 4,
          },
        ],
      }),
    });

    const createBody = await createRes.json();
    assert.equal(createRes.status, 201);
    productId = createBody.data.id;
    assert.equal(createBody.data.variants.length, 1);
    assert.equal(createBody.data.costPrice, '8200');

    // Public GET must NOT expose costPrice
    const publicRes = await fetch(`${baseUrl}/products/${productId}`);
    const publicBody = await publicRes.json();
    assert.equal(publicRes.status, 200);
    assert.equal(publicBody.data.costPrice, undefined);
  });

  it('3. Validates image uploads (rejects fake PNG) and handles upload/replace/reorder/delete', async () => {
    // Disguised text file with image/png mime must be rejected by magic-byte check
    const fakeForm = new FormData();
    fakeForm.append('images', new Blob(['not-a-png'], { type: 'image/png' }), 'fake.png');
    const fakeRes = await fetch(`${baseUrl}/products/${productId}/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fakeForm,
    });
    assert.equal(fakeRes.status, 400);

    // Valid PNG upload
    const validForm = new FormData();
    validForm.append('images', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'test1.png');
    validForm.append('images', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'test2.png');

    const uploadRes = await fetch(`${baseUrl}/products/${productId}/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: validForm,
    });
    const uploadBody = await uploadRes.json();
    assert.equal(uploadRes.status, 201);
    assert.equal(uploadBody.data.length, 2);
    uploadedImageId = uploadBody.data[0].id;
    const secondImageId = uploadBody.data[1].id;

    // Reorder images (make second image primary)
    const reorderRes = await fetch(`${baseUrl}/products/${productId}/images/reorder`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        imageIds: [secondImageId, uploadedImageId],
        primaryImageId: secondImageId,
      }),
    });
    assert.equal(reorderRes.status, 200);

    // Replace image
    const replaceForm = new FormData();
    replaceForm.append('replaceImageId', uploadedImageId);
    replaceForm.append('images', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'rep.png');
    const replaceRes = await fetch(`${baseUrl}/products/${productId}/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: replaceForm,
    });
    assert.equal(replaceRes.status, 201);

    // Delete image
    const delImgRes = await fetch(`${baseUrl}/products/${productId}/images/${uploadedImageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delImgRes.status, 200);
  });

  it('4. Manages product variants (add, update, delete)', async () => {
    const addRes = await fetch(`${baseUrl}/products/${productId}/variants`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Studio White (Single)',
        sku: `PM-MON-WHT-${ts}`,
        price: 13499,
        stockQuantity: 6,
      }),
    });
    const addBody = await addRes.json();
    assert.equal(addRes.status, 201);
    variantId = addBody.data.id;

    const updRes = await fetch(`${baseUrl}/products/${productId}/variants/${variantId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ stockQuantity: 10 }),
    });
    assert.equal(updRes.status, 200);

    const delRes = await fetch(`${baseUrl}/products/${productId}/variants/${variantId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
  });

  it('5. Adjusts inventory, blocks negative stock, detects low stock, and records history', async () => {
    // Low stock detection (initial stock = 4 <= threshold 5)
    const lowRes = await fetch(`${baseUrl}/admin/inventory?stockStatus=low_stock`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const lowBody = await lowRes.json();
    assert.equal(lowRes.status, 200);
    assert.ok(lowBody.data.some((inv) => inv.productId === productId));

    // Reject negative resulting stock
    const negRes = await fetch(`${baseUrl}/admin/inventory/${productId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ adjustment: -10, type: 'CORRECTION', reason: 'Invalid' }),
    });
    assert.equal(negRes.status, 400);

    // Restock +10
    const restockRes = await fetch(`${baseUrl}/admin/inventory/${productId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        adjustment: 10,
        type: 'RESTOCK',
        reason: 'Supplier batch #12',
      }),
    });
    const restockBody = await restockRes.json();
    assert.equal(restockRes.status, 200);
    assert.equal(restockBody.data.stockQuantity, 14);

    // History contains INITIAL and RESTOCK
    const histRes = await fetch(`${baseUrl}/admin/inventory/${productId}/history`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const histBody = await histRes.json();
    assert.equal(histRes.status, 200);
    assert.ok(histBody.data.movements.length >= 2);
  });

  it('6. Toggles product status and soft-deletes product safely', async () => {
    const statusRes = await fetch(`${baseUrl}/products/${productId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive: false }),
    });
    const statusBody = await statusRes.json();
    assert.equal(statusRes.status, 200);
    assert.equal(statusBody.data.isActive, false);

    // Public list hides inactive product
    const publicList = await fetch(`${baseUrl}/products?q=Studio%20Monitor%20${ts}`);
    const publicListBody = await publicList.json();
    assert.equal(publicListBody.data.length, 0);

    const delRes = await fetch(`${baseUrl}/products/${productId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
  });
});
