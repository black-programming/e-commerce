import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

export async function listInventory({ q, stockStatus = 'all', page = 1, limit = 12 }) {
  const where = {
    product: {
      is: {
        deletedAt: null,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { sku: { contains: q, mode: 'insensitive' } },
                { brand: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
    },
    ...(stockStatus === 'out_of_stock' ? { stockQuantity: { lte: 0 } } : {}),
    ...(stockStatus === 'in_stock' ? { stockQuantity: { gt: 0 } } : {}),
  };

  const skip = (page - 1) * limit;

  // For low_stock we compare stockQuantity <= lowStockThreshold across records
  if (stockStatus === 'low_stock') {
    const allItems = await prisma.inventory.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            title: true,
            sku: true,
            price: true,
            isActive: true,
            category: { select: { id: true, name: true } },
            images: { where: { isPrimary: true }, take: 1 },
          },
        },
      },
      orderBy: { stockQuantity: 'asc' },
    });

    const lowStock = allItems.filter(
      (item) => item.stockQuantity > 0 && item.stockQuantity <= item.lowStockThreshold
    );
    const total = lowStock.length;
    return {
      items: lowStock.slice(skip, skip + limit),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const [items, total] = await Promise.all([
    prisma.inventory.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            title: true,
            sku: true,
            price: true,
            isActive: true,
            category: { select: { id: true, name: true } },
            images: { where: { isPrimary: true }, take: 1 },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.inventory.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function adjustInventory(productId, data, adminUserId) {
  const existing = await prisma.inventory.findUnique({
    where: { productId },
    include: { product: { select: { id: true, deletedAt: true } } },
  });

  if (!existing || existing.product?.deletedAt) {
    throw new ApiError(404, 'Inventory record for this product was not found.');
  }

  const previousQuantity = existing.stockQuantity;
  let newQuantity = previousQuantity;

  if (data.stockQuantity !== undefined) {
    newQuantity = data.stockQuantity;
  } else if (data.adjustment !== undefined) {
    newQuantity = previousQuantity + data.adjustment;
  }

  if (newQuantity < 0) {
    throw new ApiError(
      400,
      `Stock quantity cannot be negative (current: ${previousQuantity}, resulting: ${newQuantity}).`
    );
  }

  const changeAmount = newQuantity - previousQuantity;

  const queries = [
    prisma.inventory.update({
      where: { productId },
      data: {
        stockQuantity: newQuantity,
        ...(data.lowStockThreshold !== undefined
          ? { lowStockThreshold: data.lowStockThreshold }
          : {}),
      },
      include: {
        product: { select: { id: true, title: true, sku: true } },
      },
    }),
  ];

  if (changeAmount !== 0) {
    queries.push(
      prisma.inventoryMovement.create({
        data: {
          inventoryId: existing.id,
          productId,
          changeAmount,
          previousQuantity,
          newQuantity,
          type: data.type || 'ADJUSTMENT',
          reason: data.reason || null,
          createdBy: adminUserId || null,
        },
      })
    );
  }

  const [updatedInventory] = await prisma.$transaction(queries);
  return updatedInventory;
}

export async function getInventoryHistory(productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    select: { id: true, title: true, sku: true },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const movements = await prisma.inventoryMovement.findMany({
    where: { productId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return { product, movements };
}
