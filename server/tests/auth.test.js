process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

let app;
let disconnectDatabase;
let prisma;
let validateEnv;

let server;
let baseUrl;

const testEmail = `test.auth.${Date.now()}@example.com`;
const adminEmail = `test.admin.${Date.now()}@example.com`;
const initialPassword = 'Password@123';
const changedPassword = 'NewPassword@456';
const resetNewPassword = 'ResetPassword@789';

let accessToken = '';
let refreshCookie = '';
let rotatedRefreshCookie = '';

function extractRefreshCookie(res) {
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const raw = setCookies.find((c) => c.startsWith('refreshToken='));
  return raw ? raw.split(';')[0] : '';
}

describe('Phase 4 Authentication & Authorization Integration Tests', () => {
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
  });

  after(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [testEmail, adminEmail] } },
    });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it('1. Registers a new CUSTOMER user and hashes password', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Customer',
        email: testEmail,
        password: initialPassword,
        confirmPassword: initialPassword,
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.user.role, 'CUSTOMER');
    assert.equal(body.data.user.passwordHash, undefined);
    assert.ok(body.data.accessToken);

    accessToken = body.data.accessToken;
    refreshCookie = extractRefreshCookie(res);
    assert.ok(refreshCookie.startsWith('refreshToken='));

    const dbUser = await prisma.user.findUnique({ where: { email: testEmail } });
    assert.ok(dbUser.passwordHash.startsWith('$2'));
    assert.notEqual(dbUser.passwordHash, initialPassword);
  });

  it('2. Rejects duplicate email registration (409)', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: testEmail,
        password: initialPassword,
        confirmPassword: initialPassword,
      }),
    });
    assert.equal(res.status, 409);
  });

  it('3. Rejects public registration attempting to pass role=ADMIN', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Hacker',
        email: `hack.${Date.now()}@example.com`,
        password: initialPassword,
        confirmPassword: initialPassword,
        role: 'ADMIN',
      }),
    });
    assert.equal(res.status, 400);
  });

  it('4. Rejects incorrect password on login (401)', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword@1' }),
    });
    assert.equal(res.status, 401);
  });

  it('5. Logs in with valid credentials and sets HttpOnly cookie', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: initialPassword }),
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.ok(body.data.accessToken);
    accessToken = body.data.accessToken;
    refreshCookie = extractRefreshCookie(res);
    assert.ok(refreshCookie);
  });

  it('6. Retrieves authenticated user (/auth/me) and rejects unauthenticated (401)', async () => {
    const unauthRes = await fetch(`${baseUrl}/auth/me`);
    assert.equal(unauthRes.status, 401);

    const authRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const body = await authRes.json();
    assert.equal(authRes.status, 200);
    assert.equal(body.data.user.email, testEmail);
  });

  it('7. Rotates refresh token and rejects reuse of old refresh token', async () => {
    const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: refreshCookie },
    });
    const refreshBody = await refreshRes.json();
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshBody.data.accessToken);

    rotatedRefreshCookie = extractRefreshCookie(refreshRes);
    assert.ok(rotatedRefreshCookie);
    assert.notEqual(rotatedRefreshCookie, refreshCookie);
    accessToken = refreshBody.data.accessToken;

    // Reusing the old revoked refresh token must fail (401)
    const reuseRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: refreshCookie },
    });
    assert.equal(reuseRes.status, 401);
  });

  it('8. Re-authenticates, reads & updates user profile', async () => {
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: initialPassword }),
    });
    const loginBody = await loginRes.json();
    accessToken = loginBody.data.accessToken;
    refreshCookie = extractRefreshCookie(loginRes);

    const getRes = await fetch(`${baseUrl}/users/profile`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(getRes.status, 200);

    const putRes = await fetch(`${baseUrl}/users/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ name: 'Updated Customer', phone: '+91 9876543210' }),
    });
    const putBody = await putRes.json();
    assert.equal(putRes.status, 200);
    assert.equal(putBody.data.user.name, 'Updated Customer');
  });

  it('9. Enforces CUSTOMER vs ADMIN RBAC', async () => {
    const customerAdminCheck = await fetch(`${baseUrl}/auth/admin-check`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(customerAdminCheck.status, 403);

    // Create an ADMIN user directly in DB and verify ADMIN access
    await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Admin User',
        email: adminEmail,
        password: initialPassword,
        confirmPassword: initialPassword,
      }),
    });
    await prisma.user.update({ where: { email: adminEmail }, data: { role: 'ADMIN' } });

    const adminLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: initialPassword }),
    });
    const adminLoginBody = await adminLoginRes.json();

    const adminCheck = await fetch(`${baseUrl}/auth/admin-check`, {
      headers: { Authorization: `Bearer ${adminLoginBody.data.accessToken}` },
    });
    assert.equal(adminCheck.status, 200);
  });

  it('10. Changes password and logs out (revoking refresh token)', async () => {
    const changeRes = await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        currentPassword: initialPassword,
        newPassword: changedPassword,
        confirmPassword: changedPassword,
      }),
    });
    assert.equal(changeRes.status, 200);

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: changedPassword }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    accessToken = loginBody.data.accessToken;
    refreshCookie = extractRefreshCookie(loginRes);

    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: refreshCookie },
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutRefresh = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: refreshCookie },
    });
    assert.equal(afterLogoutRefresh.status, 401);
  });

  it('11. Handles forgot-password & single-use reset-password workflow', async () => {
    const forgotRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    });
    const forgotBody = await forgotRes.json();
    assert.equal(forgotRes.status, 200);
    const resetToken = forgotBody.data?.testResetToken;
    assert.ok(resetToken);

    const resetRes = await fetch(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: resetToken,
        password: resetNewPassword,
        confirmPassword: resetNewPassword,
      }),
    });
    assert.equal(resetRes.status, 200);

    // Reusing reset token must fail
    const reuseResetRes = await fetch(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: resetToken,
        password: resetNewPassword,
        confirmPassword: resetNewPassword,
      }),
    });
    assert.equal(reuseResetRes.status, 400);

    // Login with reset password succeeds
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: resetNewPassword }),
    });
    assert.equal(loginRes.status, 200);
  });

  it('12. Rejects inactive accounts (403)', async () => {
    await prisma.user.update({ where: { email: testEmail }, data: { isActive: false } });

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: resetNewPassword }),
    });
    assert.equal(loginRes.status, 403);
  });
});
