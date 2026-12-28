import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_HISTORY = 12;

const PRODUCT_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
  inventory: { select: { stockQuantity: true, lowStockThreshold: true } },
};

export async function recordRecentlyViewed(userId, productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null, isActive: true },
    select: { id: true },
  });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  await prisma.recentlyViewed.upsert({
    where: { userId_productId: { userId, productId } },
    update: { viewedAt: new Date() },
    create: { userId, productId, viewedAt: new Date() },
  });

  // Trim older entries beyond MAX_HISTORY
  const oldEntries = await prisma.recentlyViewed.findMany({
    where: { userId },
    orderBy: { viewedAt: 'desc' },
    skip: MAX_HISTORY,
    select: { id: true },
  });
  if (oldEntries.length > 0) {
    await prisma.recentlyViewed.deleteMany({
      where: { id: { in: oldEntries.map((e) => e.id) } },
    });
  }

  return getRecentlyViewed(userId);
}

export async function getRecentlyViewed(userId) {
  const rows = await prisma.recentlyViewed.findMany({
    where: { userId, product: { deletedAt: null, isActive: true } },
    orderBy: { viewedAt: 'desc' },
    take: MAX_HISTORY,
    include: { product: { include: PRODUCT_INCLUDE } },
  });

  return rows.map((r) => ({
    ...r.product,
    price: Number(r.product.price),
    compareAtPrice: r.product.compareAtPrice !== null ? Number(r.product.compareAtPrice) : null,
    avgRating: Number(r.product.avgRating || 0),
    viewedAt: r.viewedAt,
  }));
}

export async function clearRecentlyViewed(userId) {
  await prisma.recentlyViewed.deleteMany({ where: { userId } });
  return [];
}

/**
 * Rule-based personalized recommendations using wishlist, purchase history, and best sellers.
 */
export async function getRecommendations({ userId = null, limit = 8, excludeId = null } = {}) {
  const collectedIds = new Set();
  if (excludeId) collectedIds.add(excludeId);
  const preferredCategories = new Set();

  if (userId) {
    const [wishlist, orders] = await Promise.all([
      prisma.wishlist.findUnique({
        where: { userId },
        include: { items: { include: { product: { select: { id: true, categoryId: true } } }, take: 10 } },
      }),
      prisma.orderItem.findMany({
        where: { order: { userId, status: { not: 'CANCELLED' } } },
        include: { product: { select: { id: true, categoryId: true } } },
        take: 10,
      }),
    ]);

    for (const item of wishlist?.items || []) {
      if (item.product?.categoryId) preferredCategories.add(item.product.categoryId);
    }
    for (const oi of orders || []) {
      if (oi.product?.categoryId) preferredCategories.add(oi.product.categoryId);
    }
  }

  let results = [];

  if (preferredCategories.size > 0) {
    const matched = await prisma.product.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        id: { notIn: Array.from(collectedIds) },
        categoryId: { in: Array.from(preferredCategories) },
        inventory: { stockQuantity: { gt: 0 } },
      },
      orderBy: [{ isFeatured: 'desc' }, { avgRating: 'desc' }],
      take: limit,
      include: PRODUCT_INCLUDE,
    });
    for (const p of matched) {
      collectedIds.add(p.id);
      results.push(p);
    }
  }

  if (results.length < limit) {
    const remaining = limit - results.length;
    const fallback = await prisma.product.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        id: { notIn: Array.from(collectedIds) },
        inventory: { stockQuantity: { gt: 0 } },
      },
      orderBy: [{ isFeatured: 'desc' }, { avgRating: 'desc' }, { createdAt: 'desc' }],
      take: remaining,
      include: PRODUCT_INCLUDE,
    });
    results = [...results, ...fallback];
  }

  return results.map((p) => ({
    ...p,
    price: Number(p.price),
    compareAtPrice: p.compareAtPrice !== null ? Number(p.compareAtPrice) : null,
    avgRating: Number(p.avgRating || 0),
  }));
}
