process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

let app;
let disconnectDatabase;
let validateEnv;

let server;
let baseUrl;
let sampleProductId = '';

describe('Phase 7 Storefront Catalog, Search, Filter & Related API Tests', () => {
  before(async () => {
    ({ default: app } = await import('../src/app.js'));
    ({ disconnectDatabase } = await import('../src/config/db.js'));
    ({ validateEnv } = await import('../src/config/env.js'));
    validateEnv();

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it('1. Lists active seeded products with pagination metadata', async () => {
    const res = await fetch(`${baseUrl}/products?page=1&limit=4&sort=relevance`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
    assert.ok(body.pagination.total >= body.data.length);
    assert.equal(body.data[0].costPrice, undefined);
    sampleProductId = body.data[0].id;
  });

  it('2. Lists distinct active brands (/api/products/brands)', async () => {
    const res = await fetch(`${baseUrl}/products/brands`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
  });

  it('3. Filters by category slug, brand, price range, and inStock together', async () => {
    const res = await fetch(
      `${baseUrl}/products?category=electronics&brand=Aurelia%20Audio&minPrice=1000&maxPrice=20000&inStock=true&sort=price_asc`
    );
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.ok(body.data.length >= 1);
    for (const p of body.data) {
      assert.equal(p.category.slug, 'electronics');
      assert.equal(p.brand, 'Aurelia Audio');
      assert.ok(Number(p.price) >= 1000 && Number(p.price) <= 20000);
      assert.ok(p.inventory.stockQuantity > 0);
    }
  });

  it('4. Searches products (/api/products/search) and sorts by name_asc', async () => {
    const searchRes = await fetch(`${baseUrl}/products/search?q=Keyboard`);
    const searchBody = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.ok(searchBody.data.some((p) => p.title.includes('Keyboard')));

    const sortRes = await fetch(`${baseUrl}/products?sort=name_asc&limit=5`);
    const sortBody = await sortRes.json();
    assert.equal(sortRes.status, 200);
    assert.ok(sortBody.data.length > 1);
  });

  it('5. Fetches product details, related products (excluding self), and handles invalid IDs', async () => {
    const detailRes = await fetch(`${baseUrl}/products/${sampleProductId}`);
    assert.equal(detailRes.status, 200);

    const relatedRes = await fetch(`${baseUrl}/products/${sampleProductId}/related?limit=4`);
    const relatedBody = await relatedRes.json();
    assert.equal(relatedRes.status, 200);
    assert.ok(Array.isArray(relatedBody.data));
    assert.ok(!relatedBody.data.some((p) => p.id === sampleProductId));

    const badRes = await fetch(`${baseUrl}/products/invalid-id-123`);
    assert.equal(badRes.status, 400);

    const missingRes = await fetch(
      `${baseUrl}/products/00000000-0000-4000-8000-000000000000`
    );
    assert.equal(missingRes.status, 404);
  });
});
