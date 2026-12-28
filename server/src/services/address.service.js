import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

function formatAddress(addr) {
  if (!addr) return null;
  return {
    id: addr.id,
    userId: addr.userId,
    fullName: addr.fullName,
    phone: addr.phone,
    phoneNumber: addr.phone,
    alternatePhoneNumber: addr.alternatePhoneNumber,
    addressLine1: addr.addressLine1,
    addressLine2: addr.addressLine2,
    landmark: addr.landmark,
    city: addr.city,
    state: addr.state,
    postalCode: addr.postalCode,
    country: addr.country,
    label: addr.label,
    addressType: addr.addressType,
    isDefault: addr.isDefault,
    createdAt: addr.createdAt,
    updatedAt: addr.updatedAt,
  };
}

export async function listAddresses(userId) {
  const rows = await prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
  });
  return rows.map(formatAddress);
}

export async function getAddressById(userId, addressId) {
  const addr = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });

  if (!addr) {
    throw new ApiError(404, 'Address not found.');
  }

  return formatAddress(addr);
}

export async function createAddress(userId, data) {
  const existingCount = await prisma.address.count({ where: { userId } });
  const shouldBeDefault = existingCount === 0 || data.isDefault === true;

  const queries = [];
  if (shouldBeDefault && existingCount > 0) {
    queries.push(
      prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      })
    );
  }

  queries.push(
    prisma.address.create({
      data: {
        userId,
        fullName: data.fullName,
        phone: data.phone,
        alternatePhoneNumber: data.alternatePhoneNumber ?? null,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2 ?? null,
        landmark: data.landmark ?? null,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country || 'India',
        label: data.label ?? null,
        addressType: data.addressType || 'HOME',
        isDefault: shouldBeDefault,
      },
    })
  );

  const results = await prisma.$transaction(queries);
  const created = results[results.length - 1];
  return formatAddress(created);
}

export async function updateAddress(userId, addressId, data) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new ApiError(404, 'Address not found.');
  }

  const queries = [];
  if (data.isDefault === true && !existing.isDefault) {
    queries.push(
      prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      })
    );
  }

  queries.push(
    prisma.address.update({
      where: { id: addressId },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.alternatePhoneNumber !== undefined
          ? { alternatePhoneNumber: data.alternatePhoneNumber }
          : {}),
        ...(data.addressLine1 !== undefined ? { addressLine1: data.addressLine1 } : {}),
        ...(data.addressLine2 !== undefined ? { addressLine2: data.addressLine2 } : {}),
        ...(data.landmark !== undefined ? { landmark: data.landmark } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.state !== undefined ? { state: data.state } : {}),
        ...(data.postalCode !== undefined ? { postalCode: data.postalCode } : {}),
        ...(data.country !== undefined ? { country: data.country } : {}),
        ...(data.label !== undefined ? { label: data.label } : {}),
        ...(data.addressType !== undefined ? { addressType: data.addressType } : {}),
        ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
      },
    })
  );

  const results = await prisma.$transaction(queries);
  const updated = results[results.length - 1];
  return formatAddress(updated);
}

export async function setDefaultAddress(userId, addressId) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new ApiError(404, 'Address not found.');
  }

  const [, updated] = await prisma.$transaction([
    prisma.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    }),
    prisma.address.update({
      where: { id: addressId },
      data: { isDefault: true },
    }),
  ]);

  return formatAddress(updated);
}

export async function deleteAddress(userId, addressId) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new ApiError(404, 'Address not found.');
  }

  await prisma.address.delete({ where: { id: addressId } });

  // Ensure another address becomes default if the default address was removed
  if (existing.isDefault) {
    const fallback = await prisma.address.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    if (fallback) {
      await prisma.address.update({
        where: { id: fallback.id },
        data: { isDefault: true },
      });
    }
  }
}
