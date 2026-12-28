import { Link, useNavigate } from 'react-router-dom';
import { HeartIcon } from '../../assets/icons/Icons';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';
import { AccountShell } from './AccountShell';

export function WishlistPage() {
  const { wishlistItems, wishlistLoading, removeWishlistItemById, clearWishlist } = useStore();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const handleMoveToCart = async (item) => {
    if (!item.product?.isActive) return;
    await addToCart(item.product.id, 1);
    await removeWishlistItemById(item.id);
  };

  return (
    <AccountShell title="Wishlist">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Saved Wishlist ({wishlistItems.length})
          </h1>
          {wishlistItems.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearWishlist}>
              Clear Wishlist
            </Button>
          )}
        </div>

        {wishlistLoading ? (
          <LoadingSpinner label="Loading wishlist..." />
        ) : wishlistItems.length === 0 ? (
          <EmptyState
            icon={<HeartIcon className="h-6 w-6" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any product to save it here for later."
            actionLabel="Explore Catalog"
            onAction={() => navigate('/shop')}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wishlistItems.map((item) => {
              const p = item.product;
              const img = p?.images?.[0]?.url || FALLBACK_PRODUCT_IMAGE;
              const stock = p?.inventory?.stockQuantity ?? 0;
              return (
                <div
                  key={item.id}
                  className="flex flex-col rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
                >
                  <Link to={p ? `/product/${p.id}` : '/shop'} className="block">
                    <img
                      src={img}
                      alt={p?.title || 'Product'}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                      }}
                      className="h-44 w-full rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] object-cover"
                    />
                  </Link>
                  <div className="mt-3 flex-1">
                    <p className="font-semibold text-[var(--text-primary)] line-clamp-1">
                      {p?.title || 'Unavailable product'}
                    </p>
                    <p className="font-mono-num mt-1 text-sm font-bold">
                      {p ? formatPrice(p.price) : '—'}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {!p?.isActive
                        ? 'Currently unavailable'
                        : stock > 0
                          ? `In stock (${stock})`
                          : 'Out of stock'}
                    </p>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={!p?.isActive || stock <= 0}
                      onClick={() => handleMoveToCart(item)}
                    >
                      Move to Cart
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeWishlistItemById(item.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
