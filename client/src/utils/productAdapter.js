import fallbackSvg from '../assets/images/headphones.svg';
import { getDiscountPercent } from './formatters';

export const FALLBACK_PRODUCT_IMAGE = fallbackSvg;

/**
 * Normalizes a backend Prisma Product record into a consistent storefront UI model.
 */
export function adaptProduct(raw) {
  if (!raw) return null;

  const price = Number(raw.price || 0);
  const compareAtPrice =
    raw.compareAtPrice !== null && raw.compareAtPrice !== undefined
      ? Number(raw.compareAtPrice)
      : null;

  const images = Array.isArray(raw.images) ? raw.images : [];
  const primaryImage = images.find((img) => img.isPrimary)?.url || images[0]?.url || FALLBACK_PRODUCT_IMAGE;
  const gallery = images.length > 0 ? images.map((img) => img.url) : [FALLBACK_PRODUCT_IMAGE];

  const stockQuantity = raw.inventory?.stockQuantity ?? 0;
  const lowStockThreshold = raw.inventory?.lowStockThreshold ?? 5;

  const specs = [];
  if (raw.brand) specs.push({ label: 'Brand', value: raw.brand });
  if (raw.sku) specs.push({ label: 'SKU', value: raw.sku });
  if (raw.material) specs.push({ label: 'Material', value: raw.material });
  if (raw.weight) specs.push({ label: 'Weight', value: raw.weight });
  if (raw.dimensions) specs.push({ label: 'Dimensions', value: raw.dimensions });

  if (raw.attributes && typeof raw.attributes === 'object') {
    for (const [key, value] of Object.entries(raw.attributes)) {
      if (value !== null && value !== undefined && value !== '') {
        specs.push({ label: key, value: String(value) });
      }
    }
  }

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    sku: raw.sku,
    brand: raw.brand || 'Aurelia',
    category: raw.category || null,
    categoryName: raw.category?.name || 'Uncategorized',
    categorySlug: raw.category?.slug || '',
    price,
    compareAtPrice,
    discountPercent: getDiscountPercent(price, compareAtPrice),
    rating: Number(raw.avgRating || 0),
    reviewCount: Number(raw.reviewCount || 0),
    stockQuantity,
    lowStockThreshold,
    inStock: stockQuantity > 0,
    isLowStock: stockQuantity > 0 && stockQuantity <= lowStockThreshold,
    isFeatured: Boolean(raw.isFeatured),
    isActive: Boolean(raw.isActive),
    image: primaryImage,
    gallery,
    shortDescription: raw.shortDescription || raw.description?.slice(0, 140) || '',
    description: raw.description || '',
    specs,
    variants: Array.isArray(raw.variants) ? raw.variants : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
  };
}
