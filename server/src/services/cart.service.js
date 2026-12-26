import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

const CART_INCLUDE = {
  items: {
    orderBy: { createdAt: 'asc' },
    include: {
      product: {
        select: {
          id: true,
          title: true,
          slug: true,
          sku: true,
          brand: true,
          price: true,
          compareAtPrice: true,
          isActive: true,
          deletedAt: true,
          category: {
            select: { id: true, name: true, slug: true, isActive: true, deletedAt: true },
          },
          images: {
            orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
            take: 1,
            select: { id: true, url: true, altText: true },
          },
          inventory: {
            select: { stockQuantity: true, lowStockThreshold: true },
          },
        },
      },
    },
  },
};

function toPaise(decimalVal) {
  return Math.round(Number(decimalVal || 0) * 100);
}

function fromPaise(paise) {
  return Number((paise / 100).toFixed(2));
}

function formatCartResponse(cart) {
  let subtotalPaise = 0;
  let totalQuantity = 0;

  const formattedItems = cart.items.map((item) => {
    const prod = item.product;
    const stockQuantity = prod.inventory?.stockQuantity ?? 0;
    const categoryActive =
      prod.category && prod.category.isActive && !prod.category.deletedAt;
    const isProductActive = Boolean(prod.isActive && !prod.deletedAt && categoryActive);
    const isAvailable = isProductActive && stockQuantity > 0;
    const exceedsStock = isAvailable && item.quantity > stockQuantity;

    const unitPricePaise = toPaise(prod.price);
    const lineSubtotalPaise = isAvailable ? unitPricePaise * item.quantity : 0;

    if (isAvailable) {
      subtotalPaise += lineSubtotalPaise;
      totalQuantity += item.quantity;
    }

    let availabilityMessage = 'In Stock';
    if (!isProductActive) availabilityMessage = 'Product is no longer available';
    else if (stockQuantity <= 0) availabilityMessage = 'Out of Stock';
    else if (exceedsStock) availabilityMessage = `Only ${stockQuantity} left in stock`;

    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: fromPaise(unitPricePaise),
      lineSubtotal: fromPaise(lineSubtotalPaise),
      isAvailable,
      exceedsStock,
      availabilityMessage,
      product: {
        id: prod.id,
        title: prod.title,
        slug: prod.slug,
        sku: prod.sku,
        brand: prod.brand,
        price: fromPaise(unitPricePaise),
        compareAtPrice:
          prod.compareAtPrice !== null && prod.compareAtPrice !== undefined
            ? fromPaise(toPaise(prod.compareAtPrice))
            : null,
        image: prod.images?.[0]?.url || null,
        stockQuantity,
        categoryName: prod.category?.name || null,
      },
    };
  });

  return {
    id: cart.id,
    items: formattedItems,
    itemCount: formattedItems.length,
    totalQuantity,
    subtotal: fromPaise(subtotalPaise),
  };
}

async function getOrCreateUserCart(userId) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: CART_INCLUDE,
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: CART_INCLUDE,
    });
  }

  return cart;
}

export async function getCart(userId) {
  const cart = await getOrCreateUserCart(userId);
  return formatCartResponse(cart);
}

export async function addCartItem(userId, { productId, quantity }) {
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      deletedAt: null,
      isActive: true,
      category: { is: { deletedAt: null, isActive: true } },
    },
    include: { inventory: true },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found or currently unavailable.');
  }

  const availableStock = product.inventory?.stockQuantity ?? 0;
  if (availableStock <= 0) {
    throw new ApiError(400, `"${product.title}" is currently out of stock.`);
  }

  const cart = await getOrCreateUserCart(userId);
  const existingItem = cart.items.find((item) => item.productId === productId);
  const nextQuantity = existingItem ? existingItem.quantity + quantity : quantity;

  if (nextQuantity > availableStock) {
    throw new ApiError(
      400,
      `Only ${availableStock} unit(s) of "${product.title}" available in stock.`
    );
  }

  await prisma.cartItem.upsert({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
    update: { quantity: nextQuantity },
    create: {
      cartId: cart.id,
      productId,
      quantity: nextQuantity,
    },
  });

  const updated = await getOrCreateUserCart(userId);
  return formatCartResponse(updated);
}

export async function updateCartItemQuantity(userId, itemId, { quantity }) {
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      cart: true,
      product: {
        include: { inventory: true, category: true },
      },
    },
  });

  if (!item || item.cart.userId !== userId) {
    throw new ApiError(404, 'Cart item not found.');
  }

  const prod = item.product;
  const categoryActive = prod.category && prod.category.isActive && !prod.category.deletedAt;
  if (!prod.isActive || prod.deletedAt || !categoryActive) {
    throw new ApiError(400, 'This product is no longer available.');
  }

  const availableStock = prod.inventory?.stockQuantity ?? 0;
  if (availableStock <= 0) {
    throw new ApiError(400, `"${prod.title}" is currently out of stock.`);
  }

  if (quantity > availableStock) {
    throw new ApiError(
      400,
      `Only ${availableStock} unit(s) of "${prod.title}" available in stock.`
    );
  }

  await prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity },
  });

  const updated = await getOrCreateUserCart(userId);
  return formatCartResponse(updated);
}

export async function removeCartItem(userId, itemId) {
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true },
  });

  if (!item || item.cart.userId !== userId) {
    throw new ApiError(404, 'Cart item not found.');
  }

  await prisma.cartItem.delete({ where: { id: itemId } });

  const updated = await getOrCreateUserCart(userId);
  return formatCartResponse(updated);
}

export async function clearCart(userId) {
  const cart = await getOrCreateUserCart(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  const updated = await getOrCreateUserCart(userId);
  return formatCartResponse(updated);
}

export async function mergeGuestCart(userId, guestItems = []) {
  const cart = await getOrCreateUserCart(userId);

  if (!guestItems || guestItems.length === 0) {
    return { cart: formatCartResponse(cart), mergedCount: 0, skippedItems: [] };
  }

  // Deduplicate incoming guest items by productId
  const requestedMap = new Map();
  for (const entry of guestItems) {
    requestedMap.set(
      entry.productId,
      (requestedMap.get(entry.productId) || 0) + entry.quantity
    );
  }

  const productIds = Array.from(requestedMap.keys());
  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      deletedAt: null,
      isActive: true,
      category: { is: { deletedAt: null, isActive: true } },
    },
    include: { inventory: true },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));
  const existingMap = new Map(cart.items.map((i) => [i.productId, i]));

  const skippedItems = [];
  const operations = [];

  for (const [productId, guestQty] of requestedMap.entries()) {
    const product = productMap.get(productId);
    const availableStock = product?.inventory?.stockQuantity ?? 0;

    if (!product || availableStock <= 0) {
      skippedItems.push({ productId, reason: 'Unavailable or out of stock' });
      continue;
    }

    const existing = existingMap.get(productId);
    const combinedQty = Math.min((existing?.quantity || 0) + guestQty, availableStock);

    operations.push(
      prisma.cartItem.upsert({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId,
          },
        },
        update: { quantity: combinedQty },
        create: {
          cartId: cart.id,
          productId,
          quantity: combinedQty,
        },
      })
    );
  }

  if (operations.length > 0) {
    await prisma.$transaction(operations);
  }

  const updated = await getOrCreateUserCart(userId);
  return {
    cart: formatCartResponse(updated),
    mergedCount: operations.length,
    skippedItems,
  };
}
