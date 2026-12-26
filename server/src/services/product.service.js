import { deleteCloudinaryAsset, uploadImageBuffer } from '../config/cloudinary.js';
import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/slug.js';

const PRODUCT_INCLUDE = {
  category: {
    select: { id: true, name: true, slug: true, isActive: true },
  },
  images: {
    orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
  },
  variants: {
    orderBy: { createdAt: 'asc' },
  },
  inventory: {
    select: { id: true, stockQuantity: true, reservedQuantity: true, lowStockThreshold: true },
  },
};

function sanitizeProductForRole(product, isAdmin) {
  if (isAdmin || !product) return product;
  const { costPrice, ...publicFields } = product;
  return publicFields;
}

function buildSortOrder(sort) {
  switch (sort) {
    case 'relevance':
      return [{ isFeatured: 'desc' }, { avgRating: 'desc' }, { createdAt: 'desc' }];
    case 'price_asc':
      return { price: 'asc' };
    case 'price_desc':
      return { price: 'desc' };
    case 'name_asc':
      return { title: 'asc' };
    case 'name_desc':
      return { title: 'desc' };
    case 'rating':
      return { avgRating: 'desc' };
    case 'oldest':
      return { createdAt: 'asc' };
    case 'newest':
    default:
      return { createdAt: 'desc' };
  }
}

export async function listProducts(query, { isAdmin = false } = {}) {
  const {
    q,
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    featured,
    status,
    stockStatus,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = query;

  const searchTerm = q || search;

  let activeFilter = { isActive: true };
  if (isAdmin) {
    if (status === 'all') activeFilter = {};
    else if (status === 'inactive') activeFilter = { isActive: false };
    else if (status === 'active') activeFilter = { isActive: true };
  }

  let stockFilter = {};
  if (inStock === 'true' || stockStatus === 'in_stock') {
    stockFilter = { inventory: { is: { stockQuantity: { gt: 0 } } } };
  } else if (stockStatus === 'out_of_stock') {
    stockFilter = { inventory: { is: { stockQuantity: { lte: 0 } } } };
  }

  const brandList = brand
    ? brand
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean)
    : [];

  const where = {
    deletedAt: null,
    ...activeFilter,
    ...stockFilter,
    ...(featured === 'true' ? { isFeatured: true } : {}),
    ...(minRating !== undefined ? { avgRating: { gte: minRating } } : {}),
    ...(brandList.length === 1
      ? { brand: { equals: brandList[0], mode: 'insensitive' } }
      : brandList.length > 1
        ? {
            OR: brandList.map((b) => ({ brand: { equals: b, mode: 'insensitive' } })),
          }
        : {}),
    ...(minPrice !== undefined || maxPrice !== undefined
      ? {
          price: {
            ...(minPrice !== undefined ? { gte: minPrice } : {}),
            ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
          },
        }
      : {}),
    ...(!isAdmin
      ? {
          category: {
            is: {
              deletedAt: null,
              isActive: true,
              ...(category
                ? {
                    OR: [
                      { slug: category },
                      ...(category.match(/^[0-9a-f-]{36}$/i) ? [{ id: category }] : []),
                    ],
                  }
                : {}),
            },
          },
        }
      : category
        ? {
            category: {
              is: {
                deletedAt: null,
                OR: [
                  { slug: category },
                  ...(category.match(/^[0-9a-f-]{36}$/i) ? [{ id: category }] : []),
                ],
              },
            },
          }
        : {}),
    ...(searchTerm
      ? {
          OR: [
            { title: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
            { shortDescription: { contains: searchTerm, mode: 'insensitive' } },
            { brand: { contains: searchTerm, mode: 'insensitive' } },
            { sku: { contains: searchTerm, mode: 'insensitive' } },
            { material: { contains: searchTerm, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  // Handle low_stock threshold comparison cleanly
  if (stockStatus === 'low_stock') {
    const allMatched = await prisma.product.findMany({
      where,
      include: PRODUCT_INCLUDE,
      orderBy: buildSortOrder(sort),
    });
    const lowStockItems = allMatched.filter(
      (p) =>
        p.inventory &&
        p.inventory.stockQuantity > 0 &&
        p.inventory.stockQuantity <= p.inventory.lowStockThreshold
    );
    const total = lowStockItems.length;
    return {
      items: lowStockItems
        .slice(skip, skip + limit)
        .map((item) => sanitizeProductForRole(item, isAdmin)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: PRODUCT_INCLUDE,
      orderBy: buildSortOrder(sort),
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: items.map((item) => sanitizeProductForRole(item, isAdmin)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getProductById(id, { isAdmin = false } = {}) {
  const product = await prisma.product.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(isAdmin ? {} : { isActive: true, category: { is: { deletedAt: null, isActive: true } } }),
    },
    include: {
      ...PRODUCT_INCLUDE,
      _count: {
        select: {
          reviews: { where: { deletedAt: null } },
          orderItems: true,
        },
      },
    },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  return sanitizeProductForRole(product, isAdmin);
}

export async function getAvailableBrands() {
  const rows = await prisma.product.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      brand: { not: null },
      category: { is: { deletedAt: null, isActive: true } },
    },
    distinct: ['brand'],
    select: { brand: true },
    orderBy: { brand: 'asc' },
  });

  return rows.map((r) => r.brand).filter(Boolean);
}

export async function getRelatedProducts(id, { limit = 4 } = {}) {
  const product = await prisma.product.findFirst({
    where: { id, deletedAt: null, isActive: true },
    select: { id: true, categoryId: true, brand: true },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const related = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      deletedAt: null,
      isActive: true,
      category: { is: { deletedAt: null, isActive: true } },
      OR: [
        { categoryId: product.categoryId },
        ...(product.brand ? [{ brand: product.brand }] : []),
      ],
    },
    include: PRODUCT_INCLUDE,
    orderBy: [{ isFeatured: 'desc' }, { avgRating: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  });

  return related.map((item) => sanitizeProductForRole(item, false));
}

export async function getProductStats() {
  const [totalProducts, activeProducts, inactiveProducts, inventories] = await Promise.all([
    prisma.product.count({ where: { deletedAt: null } }),
    prisma.product.count({ where: { deletedAt: null, isActive: true } }),
    prisma.product.count({ where: { deletedAt: null, isActive: false } }),
    prisma.inventory.findMany({
      where: { product: { is: { deletedAt: null } } },
      select: { stockQuantity: true, lowStockThreshold: true },
    }),
  ]);

  let outOfStockProducts = 0;
  let lowStockProducts = 0;

  for (const inv of inventories) {
    if (inv.stockQuantity <= 0) {
      outOfStockProducts += 1;
    } else if (inv.stockQuantity <= inv.lowStockThreshold) {
      lowStockProducts += 1;
    }
  }

  return {
    totalProducts,
    activeProducts,
    inactiveProducts,
    outOfStockProducts,
    lowStockProducts,
  };
}

export async function createProduct(data, adminUserId) {
  const category = await prisma.category.findFirst({
    where: { id: data.categoryId, deletedAt: null },
  });

  if (!category) {
    throw new ApiError(404, 'Target category not found.');
  }

  const slug = data.slug ? slugify(data.slug) : slugify(data.title);

  const duplicate = await prisma.product.findFirst({
    where: { OR: [{ slug }, { sku: data.sku }] },
  });

  if (duplicate) {
    throw new ApiError(409, 'A product with this SKU or slug already exists.');
  }

  const initialStock = data.stockQuantity ?? 0;

  const created = await prisma.$transaction(
    async (tx) => {
      const product = await tx.product.create({
        data: {
          categoryId: data.categoryId,
          title: data.title,
          slug,
          sku: data.sku,
          shortDescription: data.shortDescription ?? null,
          description: data.description,
          price: data.price,
          compareAtPrice: data.compareAtPrice ?? null,
          costPrice: data.costPrice ?? null,
          taxRate: data.taxRate ?? 0,
          brand: data.brand ?? null,
          weight: data.weight ?? null,
          dimensions: data.dimensions ?? null,
          material: data.material ?? null,
          tags: data.tags ?? [],
          attributes: data.attributes ?? undefined,
          isFeatured: data.isFeatured ?? false,
          isActive: data.isActive ?? true,
          inventory: {
            create: {
              stockQuantity: initialStock,
              lowStockThreshold: data.lowStockThreshold ?? 5,
            },
          },
          ...(data.variants && data.variants.length > 0
            ? {
                variants: {
                  create: data.variants.map((v) => ({
                    name: v.name,
                    sku: v.sku,
                    options: v.options ?? undefined,
                    price: v.price,
                    stockQuantity: v.stockQuantity ?? 0,
                    isAvailable: v.isAvailable ?? true,
                    imageUrl: v.imageUrl ?? null,
                  })),
                },
              }
            : {}),
        },
        include: PRODUCT_INCLUDE,
      });

      if (product.inventory) {
        await tx.inventoryMovement.create({
          data: {
            inventoryId: product.inventory.id,
            productId: product.id,
            changeAmount: initialStock,
            previousQuantity: 0,
            newQuantity: initialStock,
            type: 'INITIAL',
            reason: 'Initial stock on product creation',
            createdBy: adminUserId || null,
          },
        });
      }

      return product;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return created;
}

export async function updateProduct(id, data, adminUserId) {
  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: { inventory: true },
  });

  if (!existing) {
    throw new ApiError(404, 'Product not found.');
  }

  if (data.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, deletedAt: null },
    });
    if (!category) {
      throw new ApiError(404, 'Target category not found.');
    }
  }

  const nextPrice = data.price !== undefined ? data.price : Number(existing.price);
  const nextCompareAt =
    data.compareAtPrice !== undefined
      ? data.compareAtPrice
      : existing.compareAtPrice !== null
        ? Number(existing.compareAtPrice)
        : null;

  if (nextCompareAt !== null && nextCompareAt < nextPrice) {
    throw new ApiError(400, 'compareAtPrice must be greater than or equal to price.');
  }

  const nextSlug = data.slug ? slugify(data.slug) : undefined;

  const productUpdateData = {
    ...(data.title !== undefined ? { title: data.title } : {}),
    ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
    ...(data.sku !== undefined ? { sku: data.sku } : {}),
    ...(data.shortDescription !== undefined ? { shortDescription: data.shortDescription } : {}),
    ...(data.description !== undefined ? { description: data.description } : {}),
    ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
    ...(data.price !== undefined ? { price: data.price } : {}),
    ...(data.compareAtPrice !== undefined ? { compareAtPrice: data.compareAtPrice } : {}),
    ...(data.costPrice !== undefined ? { costPrice: data.costPrice } : {}),
    ...(data.taxRate !== undefined ? { taxRate: data.taxRate } : {}),
    ...(data.brand !== undefined ? { brand: data.brand } : {}),
    ...(data.weight !== undefined ? { weight: data.weight } : {}),
    ...(data.dimensions !== undefined ? { dimensions: data.dimensions } : {}),
    ...(data.material !== undefined ? { material: data.material } : {}),
    ...(data.tags !== undefined ? { tags: data.tags } : {}),
    ...(data.attributes !== undefined ? { attributes: data.attributes } : {}),
    ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
    ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
  };

  if (data.stockQuantity !== undefined || data.lowStockThreshold !== undefined) {
    const prevQty = existing.inventory?.stockQuantity ?? 0;
    const nextQty = data.stockQuantity !== undefined ? data.stockQuantity : prevQty;

    const batchQueries = [
      prisma.inventory.upsert({
        where: { productId: id },
        update: {
          ...(data.stockQuantity !== undefined ? { stockQuantity: data.stockQuantity } : {}),
          ...(data.lowStockThreshold !== undefined
            ? { lowStockThreshold: data.lowStockThreshold }
            : {}),
        },
        create: {
          productId: id,
          stockQuantity: nextQty,
          lowStockThreshold: data.lowStockThreshold ?? 5,
        },
      }),
      prisma.product.update({
        where: { id },
        data: productUpdateData,
        include: PRODUCT_INCLUDE,
      }),
    ];

    if (existing.inventory && nextQty !== prevQty) {
      batchQueries.push(
        prisma.inventoryMovement.create({
          data: {
            inventoryId: existing.inventory.id,
            productId: id,
            changeAmount: nextQty - prevQty,
            previousQuantity: prevQty,
            newQuantity: nextQty,
            type: 'ADJUSTMENT',
            reason: 'Updated via product edit form',
            createdBy: adminUserId || null,
          },
        })
      );
    }

    const [, updatedProduct] = await prisma.$transaction(batchQueries);
    return updatedProduct;
  }

  return prisma.product.update({
    where: { id },
    data: productUpdateData,
    include: PRODUCT_INCLUDE,
  });
}

export async function updateProductStatus(id, isActive) {
  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
  });

  if (!existing) {
    throw new ApiError(404, 'Product not found.');
  }

  return prisma.product.update({
    where: { id },
    data: { isActive },
    include: PRODUCT_INCLUDE,
  });
}

export async function deleteProduct(id) {
  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: {
      images: true,
      _count: { select: { orderItems: true } },
    },
  });

  if (!existing) {
    throw new ApiError(404, 'Product not found.');
  }

  // Always soft-delete to preserve order references & audit integrity
  await prisma.product.update({
    where: { id },
    data: {
      isActive: false,
      deletedAt: new Date(),
    },
  });

  // Clean up Cloudinary assets only if no historical order references exist
  if (existing._count.orderItems === 0 && existing.images.length > 0) {
    await Promise.all(existing.images.map((img) => deleteCloudinaryAsset(img.publicId)));
  }
}

export async function uploadProductImages(productId, files, { replaceImageId, makePrimary } = {}) {
  if (!files || files.length === 0) {
    throw new ApiError(400, 'Please select at least one image file to upload.');
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    include: { images: { orderBy: { sortOrder: 'asc' } } },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  // Handle single-image replacement safely
  if (replaceImageId) {
    const targetImage = product.images.find((img) => img.id === replaceImageId);
    if (!targetImage) {
      throw new ApiError(404, 'Image to replace was not found.');
    }

    const uploaded = await uploadImageBuffer(files[0].buffer, {
      folder: `ecommerce/products/${productId}`,
    });

    const updated = await prisma.productImage.update({
      where: { id: replaceImageId },
      data: {
        url: uploaded.url,
        publicId: uploaded.publicId,
      },
    });

    await deleteCloudinaryAsset(targetImage.publicId);
    return [updated];
  }

  const uploadedAssets = await Promise.all(
    files.map((file) =>
      uploadImageBuffer(file.buffer, { folder: `ecommerce/products/${productId}` })
    )
  );

  const hasExistingPrimary = product.images.some((img) => img.isPrimary);
  const startOrder = product.images.length;

  const createdImages = await prisma.$transaction(
    async (tx) => {
      if (makePrimary && hasExistingPrimary) {
        await tx.productImage.updateMany({
          where: { productId },
          data: { isPrimary: false },
        });
      }

      const results = [];
      for (let i = 0; i < uploadedAssets.length; i += 1) {
        const asset = uploadedAssets[i];
        const isPrimary = makePrimary ? i === 0 : !hasExistingPrimary && i === 0;
        const img = await tx.productImage.create({
          data: {
            productId,
            url: asset.url,
            publicId: asset.publicId,
            altText: product.title,
            isPrimary,
            sortOrder: startOrder + i,
          },
        });
        results.push(img);
      }
      return results;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return createdImages;
}

export async function deleteProductImage(productId, imageId) {
  const image = await prisma.productImage.findFirst({
    where: { id: imageId, productId },
  });

  if (!image) {
    throw new ApiError(404, 'Product image not found.');
  }

  await prisma.productImage.delete({ where: { id: imageId } });
  await deleteCloudinaryAsset(image.publicId);

  if (image.isPrimary) {
    const nextFirst = await prisma.productImage.findFirst({
      where: { productId },
      orderBy: { sortOrder: 'asc' },
    });
    if (nextFirst) {
      await prisma.productImage.update({
        where: { id: nextFirst.id },
        data: { isPrimary: true },
      });
    }
  }
}

export async function reorderProductImages(productId, { imageIds, primaryImageId }) {
  const existing = await prisma.productImage.findMany({
    where: { productId },
  });

  if (existing.length === 0) {
    throw new ApiError(404, 'No images found for this product.');
  }

  const existingIds = new Set(existing.map((img) => img.id));
  for (const id of imageIds) {
    if (!existingIds.has(id)) {
      throw new ApiError(400, `Image ID ${id} does not belong to this product.`);
    }
  }

  const queries = imageIds.map((id, idx) =>
    prisma.productImage.update({
      where: { id },
      data: {
        sortOrder: idx,
        ...(primaryImageId ? { isPrimary: id === primaryImageId } : {}),
      },
    })
  );

  await prisma.$transaction(queries);

  return prisma.productImage.findMany({
    where: { productId },
    orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
  });
}

export async function createProductVariant(productId, data) {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  return prisma.productVariant.create({
    data: {
      productId,
      name: data.name,
      sku: data.sku,
      options: data.options ?? undefined,
      price: data.price,
      stockQuantity: data.stockQuantity ?? 0,
      isAvailable: data.isAvailable ?? true,
      imageUrl: data.imageUrl ?? null,
    },
  });
}

export async function updateProductVariant(productId, variantId, data) {
  const existing = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
  });

  if (!existing) {
    throw new ApiError(404, 'Product variant not found.');
  }

  return prisma.productVariant.update({
    where: { id: variantId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.sku !== undefined ? { sku: data.sku } : {}),
      ...(data.options !== undefined ? { options: data.options } : {}),
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...(data.stockQuantity !== undefined ? { stockQuantity: data.stockQuantity } : {}),
      ...(data.isAvailable !== undefined ? { isAvailable: data.isAvailable } : {}),
      ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
    },
  });
}

export async function deleteProductVariant(productId, variantId) {
  const existing = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
  });

  if (!existing) {
    throw new ApiError(404, 'Product variant not found.');
  }

  await prisma.productVariant.delete({ where: { id: variantId } });
}
