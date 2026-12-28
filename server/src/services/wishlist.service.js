import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

const PRODUCT_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
  inventory: { select: { stockQuantity: true, lowStockThreshold: true } },
};

function serializeWishlistItem(item) {
  const p = item.product;
  return {
    id: item.id,
    productId: item.productId,
    createdAt: item.createdAt,
    product: p
      ? {
          id: p.id,
          title: p.title,
          slug: p.slug,
          sku: p.sku,
          price: Number(p.price),
          compareAtPrice: p.compareAtPrice !== null ? Number(p.compareAtPrice) : null,
          brand: p.brand,
          avgRating: Number(p.avgRating || 0),
          reviewCount: p.reviewCount || 0,
          isActive: p.isActive && !p.deletedAt,
          category: p.category,
          images: p.images,
          inventory: p.inventory,
        }
      : null,
  };
}

export async function getWishlist(userId) {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: 'desc' },
        include: { product: { include: PRODUCT_INCLUDE } },
      },
    },
  });

  if (!wishlist) {
    return { items: [], count: 0 };
  }

  const items = wishlist.items.map(serializeWishlistItem);
  return { items, count: items.length };
}

export async function addToWishlist(userId, productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    select: { id: true, title: true },
  });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const wishlist = await prisma.wishlist.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });

  const existing = await prisma.wishlistItem.findUnique({
    where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
  });

  if (!existing) {
    await prisma.wishlistItem.create({
      data: { wishlistId: wishlist.id, productId },
    });
  }

  return getWishlist(userId);
}

export async function removeWishlistItem(userId, itemId) {
  const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
  if (!wishlist) {
    throw new ApiError(404, 'Wishlist item not found');
  }

  const item = await prisma.wishlistItem.findFirst({
    where: { id: itemId, wishlistId: wishlist.id },
  });
  if (!item) {
    throw new ApiError(404, 'Wishlist item not found');
  }

  await prisma.wishlistItem.delete({ where: { id: item.id } });
  return getWishlist(userId);
}

export async function clearWishlist(userId) {
  const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
  if (wishlist) {
    await prisma.wishlistItem.deleteMany({ where: { wishlistId: wishlist.id } });
  }
  return { items: [], count: 0 };
}
