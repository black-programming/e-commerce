import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { sanitizeUser } from './auth.service.js';

export async function getUserProfile(userId) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
  });

  if (!user) {
    throw new ApiError(404, 'User profile not found.');
  }

  return sanitizeUser(user);
}

export async function updateUserProfile(userId, data) {
  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  return sanitizeUser(updated);
}
