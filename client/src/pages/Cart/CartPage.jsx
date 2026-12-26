import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MinusIcon, PlusIcon, ShoppingBagIcon, TrashIcon } from '../../assets/icons/Icons';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { MainLayout } from '../../layouts/MainLayout';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';

export function CartPage() {
  const { isAuthenticated } = useAuth();
  const {
    items,
    totalQuantity,
    subtotal,
    loading,
    error,
    pendingIds,
    refreshCart,
    updateItemQuantity,
    removeItem,
    clearAllItems,
  } = useCart();

  const [itemToRemove, setItemToRemove] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const navigate = useNavigate();

  const hasUnavailableItems = items.some((item) => !item.isAvailable || item.exceedsStock);

  const handleManualQtyChange = (item, rawValue) => {
    const parsed = parseInt(rawValue, 10);
    if (Number.isNaN(parsed) || parsed < 1) return;
    const clamped = Math.min(parsed, Math.max(1, item.product.stockQuantity));
    updateItemQuantity(item.id, clamped);
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Shopping Cart' }]} />

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Shopping Cart
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in your cart
              {!isAuthenticated && items.length > 0 && ' (Guest session — sign in to save permanently)'}
            </p>
          </div>

          {items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmClearOpen(true)}
            >
              Clear Cart
            </Button>
          )}
        </div>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={refreshCart}>
              Retry
            </Button>
          </div>
        )}

        {loading && items.length === 0 ? (
          <LoadingSpinner size="lg" label="Loading your cart..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBagIcon className="h-6 w-6" />}
            title="Your cart is empty"
            description="Looks like you haven't added any products yet. Explore our catalog to find something you love."
            actionLabel="Continue Shopping"
            onAction={() => navigate('/shop')}
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="space-y-4 lg:col-span-2">
              {items.map((item) => {
                const { product, quantity } = item;
                const isPending = pendingIds.has(item.id);
                const maxStock = product.stockQuantity ?? 0;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center"
                  >
                    <Link
                      to={`/product/${product.id}`}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[var(--bg-subtle)]"
                    >
                      <img
                        src={product.image || FALLBACK_PRODUCT_IMAGE}
                        alt={product.title}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                        }}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-medium text-[var(--text-muted)] uppercase">
                          {product.brand || 'Aurelia'}
                        </p>
                        {product.sku && (
                          <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                            • {product.sku}
                          </span>
                        )}
                      </div>

                      <Link
                        to={`/product/${product.id}`}
                        className="mt-0.5 block truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--color-primary)]"
                      >
                        {product.title}
                      </Link>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <p className="font-mono-num text-sm font-medium text-[var(--text-secondary)]">
                          {formatPrice(item.unitPrice)} each
                        </p>
                        <Badge
                          variant={
                            !item.isAvailable
                              ? 'danger'
                              : item.exceedsStock
                                ? 'warning'
                                : 'success'
                          }
                        >
                          {item.availabilityMessage}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)]">
                        <button
                          type="button"
                          onClick={() => updateItemQuantity(item.id, quantity - 1)}
                          disabled={quantity <= 1 || isPending || !item.isAvailable}
                          aria-label="Decrease quantity"
                          className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                        >
                          <MinusIcon className="h-3.5 w-3.5" />
                        </button>

                        <input
                          type="number"
                          min="1"
                          max={Math.max(1, maxStock)}
                          value={quantity}
                          disabled={isPending || !item.isAvailable}
                          onChange={(e) => handleManualQtyChange(item, e.target.value)}
                          aria-label={`Quantity for ${product.title}`}
                          className="font-mono-num w-11 bg-transparent text-center text-sm font-semibold text-[var(--text-primary)] focus:outline-none"
                        />

                        <button
                          type="button"
                          onClick={() => updateItemQuantity(item.id, quantity + 1)}
                          disabled={quantity >= maxStock || isPending || !item.isAvailable}
                          aria-label="Increase quantity"
                          className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                        >
                          <PlusIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="font-mono-num min-w-20 text-right text-sm font-bold text-[var(--text-primary)]">
                        {formatPrice(item.lineSubtotal)}
                      </p>

                      <button
                        type="button"
                        onClick={() => setItemToRemove(item)}
                        disabled={isPending}
                        aria-label={`Remove ${product.title}`}
                        className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--color-danger)] cursor-pointer"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cart Summary */}
            <aside className="h-fit rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Cart Summary</h2>

              <dl className="mt-5 space-y-3 border-t border-[var(--border-default)] pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Total Items</dt>
                  <dd className="font-mono-num font-medium">{totalQuantity}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Subtotal</dt>
                  <dd className="font-mono-num font-medium">{formatPrice(subtotal)}</dd>
                </div>
                <div className="flex justify-between border-t border-[var(--border-default)] pt-3 text-base font-bold text-[var(--text-primary)]">
                  <dt>Estimated Total</dt>
                  <dd className="font-mono-num">{formatPrice(subtotal)}</dd>
                </div>
              </dl>

              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Shipping and applicable taxes will be calculated at checkout.
              </p>

              {hasUnavailableItems && (
                <p className="mt-3 text-xs font-medium text-[var(--color-warning)]">
                  Please remove or adjust unavailable/over-stock items before checkout.
                </p>
              )}

              <div className="mt-6 space-y-2.5">
                <Link to="/checkout" className="block">
                  <Button size="lg" className="w-full" disabled={hasUnavailableItems}>
                    Proceed to Checkout
                  </Button>
                </Link>
                <Link to="/shop" className="block">
                  <Button variant="outline" size="md" className="w-full">
                    Continue Shopping
                  </Button>
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>

      <ConfirmationDialog
        isOpen={Boolean(itemToRemove)}
        onClose={() => setItemToRemove(null)}
        onConfirm={() => {
          if (itemToRemove) removeItem(itemToRemove.id);
        }}
        title="Remove Item"
        message={`Remove "${itemToRemove?.product?.title}" from your shopping cart?`}
        confirmLabel="Remove"
      />

      <ConfirmationDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={clearAllItems}
        title="Clear Shopping Cart"
        message="Remove all items from your shopping cart?"
        confirmLabel="Clear Cart"
      />
    </MainLayout>
  );
}
