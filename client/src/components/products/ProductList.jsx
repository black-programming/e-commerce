import { Link } from 'react-router-dom';
import { EyeIcon, ShoppingBagIcon, StarIcon } from '../../assets/icons/Icons';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ProductEmptyState } from './ProductEmptyState';
import { ProductGridSkeleton } from './ProductSkeleton';

export function ProductList({
  products = [],
  loading = false,
  onQuickView,
  onResetFilters,
}) {
  const { addToCart, pendingIds } = useCart();

  if (loading) {
    return <ProductGridSkeleton count={4} />;
  }

  if (products.length === 0) {
    return <ProductEmptyState onAction={onResetFilters} />;
  }

  return (
    <div className="space-y-4">
      {products.map((product) => (
        <article
          key={product.id}
          className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 transition hover:shadow-[var(--shadow-sm)] sm:flex-row sm:items-center"
        >
          <Link
            to={`/product/${product.id}`}
            className="h-36 w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[var(--bg-subtle)] sm:h-32 sm:w-32"
          >
            <img
              src={product.image}
              alt={product.title}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
              }}
              className="h-full w-full object-cover"
            />
          </Link>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
                {product.brand}
              </span>
              <Badge variant={product.inStock ? 'success' : 'danger'}>
                {product.inStock ? 'In Stock' : 'Out of Stock'}
              </Badge>
              {product.discountPercent > 0 && (
                <Badge variant="primary">-{product.discountPercent}%</Badge>
              )}
            </div>

            <Link
              to={`/product/${product.id}`}
              className="block text-base font-semibold text-[var(--text-primary)] hover:text-[var(--color-primary)]"
            >
              {product.title}
            </Link>

            <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {product.shortDescription}
            </p>

            {product.rating > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                <span className="font-semibold">{product.rating.toFixed(1)}</span>
                <span className="text-[var(--text-muted)]">({product.reviewCount})</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
            <div className="text-left sm:text-right">
              <p className="font-mono-num text-lg font-bold text-[var(--text-primary)]">
                {formatPrice(product.price)}
              </p>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <p className="font-mono-num text-xs text-[var(--text-muted)] line-through">
                  {formatPrice(product.compareAtPrice)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {onQuickView && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onQuickView(product)}
                  aria-label={`Quick view ${product.title}`}
                >
                  <EyeIcon className="h-4 w-4" />
                </Button>
              )}
              <Button
                size="sm"
                disabled={!product.inStock || pendingIds.has(product.id)}
                onClick={() => addToCart(product, 1)}
              >
                <ShoppingBagIcon className="h-3.5 w-3.5" />
                <span>{product.inStock ? 'Add to Cart' : 'Out of Stock'}</span>
              </Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
