import bcrypt from 'bcryptjs';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { generateSecureToken, hashToken, parseDurationToMs } from '../utils/crypto.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { sendPasswordResetEmail } from '../utils/mailer.js';

const BCRYPT_SALT_ROUNDS = 12;

export function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role,
    isActive: user.isActive,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function createSessionTokens(user, meta = {}) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.refreshTokenExpiresIn));

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
      userAgent: meta.userAgent?.slice(0, 512) || null,
      ipAddress: meta.ipAddress?.slice(0, 64) || null,
    },
  });

  return { accessToken, refreshToken };
}

export async function registerUser({ name, email, password, phone }, meta = {}) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  // Always enforce CUSTOMER role on public registration
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      phone: phone || null,
      role: 'CUSTOMER',
    },
  });

  const tokens = await createSessionTokens(user, meta);
  return { user: sanitizeUser(user), ...tokens };
}

export async function loginUser({ email, password }, meta = {}) {
  const user = await prisma.user.findFirst({
    where: { email, deletedAt: null },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  }

  const tokens = await createSessionTokens(user, meta);
  return { user: sanitizeUser(user), ...tokens };
}

export async function refreshUserSession(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token missing.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash: incomingHash },
    include: { user: true },
  });

  if (!storedToken) {
    throw new ApiError(401, 'Refresh session not found.');
  }

  // Detect refresh token reuse and revoke all sessions for safety
  if (storedToken.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: storedToken.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new ApiError(401, 'Refresh token has been revoked. Please sign in again.');
  }

  if (storedToken.expiresAt <= new Date()) {
    throw new ApiError(401, 'Refresh token expired. Please sign in again.');
  }

  if (!storedToken.user || storedToken.user.deletedAt || !storedToken.user.isActive) {
    throw new ApiError(403, 'Account is inactive or unavailable.');
  }

  if (storedToken.userId !== decoded.sub) {
    throw new ApiError(401, 'Token subject mismatch.');
  }

  const newAccessToken = signAccessToken(storedToken.user);
  const newRefreshToken = signRefreshToken(storedToken.user);
  const newHash = hashToken(newRefreshToken);
  const newExpiresAt = new Date(Date.now() + parseDurationToMs(env.refreshTokenExpiresIn));

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: {
        revokedAt: new Date(),
        replacedByTokenHash: newHash,
      },
    }),
    prisma.refreshToken.create({
      data: {
        userId: storedToken.userId,
        tokenHash: newHash,
        expiresAt: newExpiresAt,
        userAgent: meta.userAgent?.slice(0, 512) || null,
        ipAddress: meta.ipAddress?.slice(0, 64) || null,
      },
    }),
  ]);

  return {
    user: sanitizeUser(storedToken.user),
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logoutUser(rawRefreshToken) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);

  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requestPasswordReset(email) {
  const user = await prisma.user.findFirst({
    where: { email, deletedAt: null, isActive: true },
  });

  // Always return neutral response regardless of whether user exists
  if (!user) {
    return { sent: true };
  }

  const rawResetToken = generateSecureToken(32);
  const tokenHash = hashToken(rawResetToken);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    }),
  ]);

  const resetUrl = `${env.appUrl}/reset-password?token=${rawResetToken}`;
  const mailResult = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
  });

  return {
    sent: true,
    ...(env.nodeEnv === 'test' ? { testResetToken: rawResetToken } : {}),
    devMode: mailResult.devMode,
  };
}

export async function resetPassword({ token, password }) {
  const tokenHash = hashToken(token);
  const resetRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt <= new Date()) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  if (!resetRecord.user || resetRecord.user.deletedAt || !resetRecord.user.isActive) {
    throw new ApiError(403, 'Account is inactive or unavailable.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetRecord.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetRecord.id },
      data: { usedAt: new Date() },
    }),
    // Revoke all active refresh sessions after password reset
    prisma.refreshToken.updateMany({
      where: { userId: resetRecord.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt || !user.isActive) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}
