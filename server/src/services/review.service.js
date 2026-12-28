import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Recalculates product avgRating & reviewCount from APPROVED, non-deleted reviews using DB aggregation.
 */
async function recalculateProductRating(productId, tx = prisma) {
  const agg = await tx.review.aggregate({
    where: { productId, status: 'APPROVED', deletedAt: null },
    _avg: { rating: true },
    _count: { _all: true },
  });
  const avgRating = Number((agg._avg.rating || 0).toFixed(2));
  const reviewCount = agg._count._all;

  await tx.product.update({
    where: { id: productId },
    data: { avgRating, reviewCount },
  });
  return { avgRating, reviewCount };
}

export async function getProductReviews(productId, query = {}) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const orderBy =
    query.sort === 'oldest'
      ? { createdAt: 'asc' }
      : query.sort === 'highest'
        ? { rating: 'desc' }
        : query.sort === 'lowest'
          ? { rating: 'asc' }
          : { createdAt: 'desc' };

  const where = { productId, status: 'APPROVED', deletedAt: null };

  const [reviews, total, ratingGroups, agg] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    }),
    prisma.review.count({ where }),
    prisma.review.groupBy({
      by: ['rating'],
      where,
      _count: { _all: true },
    }),
    prisma.review.aggregate({
      where,
      _avg: { rating: true },
      _count: { _all: true },
    }),
  ]);

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const match = ratingGroups.find((g) => g.rating === stars);
    return { stars, count: match ? match._count._all : 0 };
  });

  return {
    items: reviews,
    summary: {
      avgRating: Number((agg._avg.rating || 0).toFixed(2)),
      totalReviews: agg._count._all,
      distribution,
    },
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function createReview(userId, productId, { rating, title, comment }) {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    select: { id: true },
  });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  // Verified purchase check: must have a DELIVERED order containing this product
  const deliveredPurchase = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: { userId, status: 'DELIVERED' },
    },
    select: { id: true },
  });

  if (!deliveredPurchase) {
    throw new ApiError(
      403,
      'Only customers who have purchased and received this product can submit a review.'
    );
  }

  const existing = await prisma.review.findUnique({
    where: { productId_userId: { productId, userId } },
  });
  if (existing && !existing.deletedAt) {
    throw new ApiError(409, 'You have already reviewed this product.');
  }

  return prisma.$transaction(async (tx) => {
    const review = existing
      ? await tx.review.update({
          where: { id: existing.id },
          data: {
            rating,
            title: title || null,
            comment,
            status: 'APPROVED',
            isVerifiedPurchase: true,
            deletedAt: null,
          },
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        })
      : await tx.review.create({
          data: {
            productId,
            userId,
            rating,
            title: title || null,
            comment,
            status: 'APPROVED',
            isVerifiedPurchase: true,
          },
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        });

    await recalculateProductRating(productId, tx);
    return review;
  }, { maxWait: 10000, timeout: 20000 });
}

export async function updateReview(userId, reviewId, payload) {
  const existing = await prisma.review.findFirst({
    where: { id: reviewId, deletedAt: null },
  });
  if (!existing) {
    throw new ApiError(404, 'Review not found');
  }
  if (existing.userId !== userId) {
    throw new ApiError(403, 'You can only edit your own reviews');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.review.update({
      where: { id: reviewId },
      data: {
        ...(payload.rating !== undefined ? { rating: payload.rating } : {}),
        ...(payload.title !== undefined ? { title: payload.title || null } : {}),
        ...(payload.comment !== undefined ? { comment: payload.comment } : {}),
      },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });
    await recalculateProductRating(existing.productId, tx);
    return updated;
  }, { maxWait: 10000, timeout: 20000 });
}

export async function deleteReview(userId, role, reviewId) {
  const existing = await prisma.review.findFirst({
    where: { id: reviewId, deletedAt: null },
  });
  if (!existing) {
    throw new ApiError(404, 'Review not found');
  }
  if (existing.userId !== userId && role !== 'ADMIN') {
    throw new ApiError(403, 'You can only delete your own reviews');
  }

  return prisma.$transaction(async (tx) => {
    await tx.review.update({
      where: { id: reviewId },
      data: { deletedAt: new Date(), status: 'HIDDEN' },
    });
    await recalculateProductRating(existing.productId, tx);
    return { id: reviewId, deleted: true };
  }, { maxWait: 10000, timeout: 20000 });
}

export async function listAdminReviews(query = {}) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where = {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { title: { contains: query.search, mode: 'insensitive' } },
            { comment: { contains: query.search, mode: 'insensitive' } },
            { product: { title: { contains: query.search, mode: 'insensitive' } } },
            { user: { name: { contains: query.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [items, total, approved, pending, hidden] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        product: { select: { id: true, title: true, sku: true } },
      },
    }),
    prisma.review.count({ where }),
    prisma.review.count({ where: { deletedAt: null, status: 'APPROVED' } }),
    prisma.review.count({ where: { deletedAt: null, status: 'PENDING' } }),
    prisma.review.count({ where: { deletedAt: null, status: 'HIDDEN' } }),
  ]);

  return {
    items,
    stats: { total: approved + pending + hidden, approved, pending, hidden },
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function updateReviewStatus(reviewId, status) {
  const existing = await prisma.review.findFirst({
    where: { id: reviewId, deletedAt: null },
  });
  if (!existing) {
    throw new ApiError(404, 'Review not found');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.review.update({
      where: { id: reviewId },
      data: { status },
      include: {
        user: { select: { id: true, name: true, email: true } },
        product: { select: { id: true, title: true, sku: true } },
      },
    });
    await recalculateProductRating(existing.productId, tx);
    return updated;
  }, { maxWait: 10000, timeout: 20000 });
}
