import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MinusIcon, PlusIcon, ShoppingBagIcon, StarIcon } from '../../assets/icons/Icons';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function QuickViewModal({ product, isOpen, onClose }) {
  const { addToCart, pendingIds } = useCart();
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  if (!product) return null;

  const isBusy = pendingIds.has(product.id);

  const handleAdd = async () => {
    const ok = await addToCart(product, quantity);
    if (ok) onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Quick View" maxWidth="max-w-2xl">
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="overflow-hidden rounded-[var(--radius-md)] bg-[var(--bg-subtle)]">
          <img
            src={product.image}
            alt={product.title}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
            }}
            className="aspect-square w-full object-cover"
          />
        </div>

        <div className="flex flex-col">
          <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
            {product.brand}
          </p>
          <h4 className="mt-1 text-lg font-bold text-[var(--text-primary)]">{product.title}</h4>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {product.rating > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            )}
            <Badge variant={product.inStock ? 'success' : 'danger'}>
              {product.inStock
                ? `In Stock (${product.stockQuantity} available)`
                : 'Out of Stock'}
            </Badge>
          </div>

          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <>
                <span className="font-mono-num text-sm text-[var(--text-muted)] line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
                <Badge variant="primary">Save {product.discountPercent}%</Badge>
              </>
            )}
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {product.shortDescription || product.description}
          </p>

          <div className="mt-5 flex items-center gap-3">
            <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={!product.inStock || quantity <= 1}
                aria-label="Decrease quantity"
                className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                <MinusIcon className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-num min-w-8 text-center text-sm font-semibold">
                {product.inStock ? quantity : 0}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                disabled={!product.inStock || quantity >= product.stockQuantity}
                aria-label="Increase quantity"
                className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                <PlusIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            <Button
              onClick={handleAdd}
              disabled={!product.inStock || isBusy}
              className="flex-1"
            >
              <ShoppingBagIcon className="h-4 w-4" />
              <span>{isBusy ? 'Adding...' : 'Add to Cart'}</span>
            </Button>
          </div>

          <Link
            to={`/product/${product.id}`}
            onClick={onClose}
            className="mt-4 text-center text-xs font-semibold text-[var(--color-primary)] hover:underline"
          >
            View Full Details →
          </Link>
        </div>
      </div>
    </Modal>
  );
}
