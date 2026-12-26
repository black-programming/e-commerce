import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckIcon, EyeIcon, ShoppingBagIcon, StarIcon } from '../../assets/icons/Icons';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';
import { Badge } from '../ui/Badge';

export const ProductCard = memo(function ProductCard({ product, onQuickView }) {
  const { addToCart, pendingIds } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const isBusy = pendingIds.has(product.id);

  const handleAdd = async () => {
    const ok = await addToCart(product, 1);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1100);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]">
      <div className="relative aspect-square overflow-hidden bg-[var(--bg-subtle)]">
        <Link to={`/product/${product.id}`} className="block h-full w-full">
          <img
            src={product.image}
            alt={product.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.discountPercent > 0 && (
            <Badge variant="primary">-{product.discountPercent}%</Badge>
          )}
          {!product.inStock && <Badge variant="danger">Out of Stock</Badge>}
        </div>

        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.title}`}
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/90 text-[var(--text-secondary)] backdrop-blur-xs transition hover:text-[var(--color-primary)] cursor-pointer"
          >
            <EyeIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
            {product.brand}
          </p>
          {product.isLowStock && (
            <span className="text-[11px] font-medium text-[var(--color-warning)]">
              Only {product.stockQuantity} left
            </span>
          )}
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold text-[var(--text-primary)] transition hover:text-[var(--color-primary)]"
        >
          {product.title}
        </Link>

        {product.rating > 0 ? (
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <StarIcon className="h-3.5 w-3.5 text-amber-500" />
            <span className="font-semibold text-[var(--text-primary)]">
              {product.rating.toFixed(1)}
            </span>
            <span className="text-[var(--text-muted)]">({product.reviewCount})</span>
          </div>
        ) : (
          <p className="mt-2 text-xs text-[var(--text-muted)]">{product.categoryName}</p>
        )}

        <div className="mt-auto pt-4">
          <div className="mb-3 flex items-baseline gap-2">
            <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="font-mono-num text-xs text-[var(--text-muted)] line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.inStock || isBusy}
            className={`flex w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
              justAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--color-primary)] hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <CheckIcon className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : !product.inStock ? (
              <span>Out of Stock</span>
            ) : (
              <>
                <ShoppingBagIcon className="h-3.5 w-3.5" />
                <span>{isBusy ? 'Adding...' : 'Add to Cart'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
});
