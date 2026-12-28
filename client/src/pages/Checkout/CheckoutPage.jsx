import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckIcon,
  MapPinIcon,
  PlusIcon,
  ShoppingBagIcon,
  TruckIcon,
} from '../../assets/icons/Icons';
import { AddressModal } from '../../components/address/AddressModal';
import { AddressSelector } from '../../components/address/AddressSelector';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Modal } from '../../components/ui/Modal';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import {
  createAddress,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from '../../services/addressService';
import { getShippingMethods, validateCheckout } from '../../services/checkoutService';
import { validateCoupon } from '../../services/couponService';
import { placeOrder } from '../../services/orderService';
import { MainLayout } from '../../layouts/MainLayout';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';

export function CheckoutPage() {
  const { items: cartItems, loading: cartLoading, refreshCart } = useCart();
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [shippingMethods, setShippingMethods] = useState([]);
  const [shippingMethod, setShippingMethod] = useState('STANDARD');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [summary, setSummary] = useState(null);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState('');

  const [loadingInit, setLoadingInit] = useState(true);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  const handlePlaceOrder = async () => {
    if (!summary || placingOrder) return;
    setPlacingOrder(true);
    setValidationError('');
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      const res = await placeOrder(
        {
          addressId: selectedAddressId,
          shippingMethod,
          couponCode: appliedCouponCode || null,
        },
        idempotencyKey
      );
      await refreshCart();
      showToast(`Order ${res.data.orderNumber} placed!`);
      setReviewOpen(false);
      navigate(`/account/orders/${res.data.id}`);
    } catch (err) {
      setValidationError(err.message || 'Unable to place order.');
      setReviewOpen(false);
    } finally {
      setPlacingOrder(false);
    }
  };

  const loadInitialData = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [addrRes, shipRes] = await Promise.all([getAddresses(), getShippingMethods()]);
      const addrList = addrRes.data || [];
      setAddresses(addrList);
      setShippingMethods(shipRes.data || []);

      const defaultAddr = addrList.find((a) => a.isDefault) || addrList[0];
      if (defaultAddr) {
        setSelectedAddressId((prev) => prev || defaultAddr.id);
      }
    } catch (err) {
      setValidationError(err.message || 'Unable to load checkout details.');
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Recalculate authoritative backend checkout summary whenever address, shipping, or coupon changes
  const runCheckoutValidation = useCallback(async () => {
    if (!selectedAddressId || cartItems.length === 0) {
      setSummary(null);
      return;
    }

    setValidating(true);
    setValidationError('');
    try {
      const res = await validateCheckout({
        addressId: selectedAddressId,
        shippingMethod,
        couponCode: appliedCouponCode || null,
      });
      setSummary(res.data);
    } catch (err) {
      setSummary(null);
      setValidationError(err.message || 'Checkout validation failed.');
    } finally {
      setValidating(false);
    }
  }, [selectedAddressId, shippingMethod, appliedCouponCode, cartItems.length]);

  useEffect(() => {
    runCheckoutValidation();
  }, [runCheckoutValidation]);

  const handleSaveAddress = async (payload) => {
    setSavingAddress(true);
    try {
      let saved;
      if (editingAddress) {
        const res = await updateAddress(editingAddress.id, payload);
        saved = res.data;
        showToast('Address updated');
      } else {
        const res = await createAddress(payload);
        saved = res.data;
        showToast('Address added');
      }
      setAddressModalOpen(false);
      setEditingAddress(null);
      await loadInitialData();
      if (saved?.id) setSelectedAddressId(saved.id);
    } catch (err) {
      showToast(err.message || 'Failed to save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      await setDefaultAddress(addressId);
      showToast('Default address updated');
      await loadInitialData();
    } catch (err) {
      showToast(err.message || 'Failed to update default address');
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setCouponError('');
    setValidatingCoupon(true);
    try {
      await validateCoupon(code);
      setAppliedCouponCode(code);
      showToast(`Coupon "${code}" applied`);
    } catch (err) {
      setCouponError(err.message || 'Invalid coupon code.');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode('');
    setCouponInput('');
    setCouponError('');
  };

  if (cartLoading || loadingInit) {
    return (
      <MainLayout hideAnnouncement>
        <div className="mx-auto max-w-7xl px-4 py-16">
          <LoadingSpinner size="lg" label="Loading checkout..." />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout hideAnnouncement>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Cart', to: '/cart' },
            { label: 'Checkout' },
          ]}
        />

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Checkout
          </h1>
          <Link to="/cart" className="text-sm font-medium text-[var(--color-primary)] hover:underline">
            ← Return to Cart
          </Link>
        </div>

        {cartItems.length === 0 ? (
          <EmptyState
            icon={<ShoppingBagIcon className="h-6 w-6" />}
            title="Your cart is empty"
            description="Add items to your cart before proceeding to checkout."
            actionLabel="Browse Shop"
            onAction={() => navigate('/shop')}
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              {validationError && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  {validationError}
                </div>
              )}

              {/* Section A: Delivery Address */}
              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                    <MapPinIcon className="h-4 w-4 text-[var(--color-primary)]" />
                    <span>1. Delivery Address</span>
                  </h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingAddress(null);
                      setAddressModalOpen(true);
                    }}
                  >
                    <PlusIcon className="h-4 w-4" />
                    <span>Add Address</span>
                  </Button>
                </div>

                <AddressSelector
                  addresses={addresses}
                  selectedId={selectedAddressId}
                  onSelect={setSelectedAddressId}
                  onEdit={(addr) => {
                    setEditingAddress(addr);
                    setAddressModalOpen(true);
                  }}
                  onSetDefault={handleSetDefault}
                  onAddNew={() => {
                    setEditingAddress(null);
                    setAddressModalOpen(true);
                  }}
                />
              </section>

              {/* Section B: Delivery Method */}
              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
                <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                  <TruckIcon className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>2. Delivery Method</span>
                </h2>

                <div className="space-y-3">
                  {shippingMethods.map((method) => {
                    const isSelected = shippingMethod === method.id;
                    const priceLabel =
                      method.freeAbove !== null &&
                      summary &&
                      summary.subtotal - summary.discount >= method.freeAbove
                        ? 'Free'
                        : formatPrice(method.baseFee);

                    return (
                      <label
                        key={method.id}
                        className={`flex cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-md)] border p-4 text-sm transition ${
                          isSelected
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/30'
                            : 'border-[var(--border-default)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="shippingMethod"
                            checked={isSelected}
                            onChange={() => setShippingMethod(method.id)}
                            className="mt-0.5 accent-[var(--color-primary)]"
                          />
                          <div>
                            <p className="font-semibold text-[var(--text-primary)]">
                              {method.name}
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              {method.description} • {method.estimatedDays}
                              {method.freeAbove !== null
                                ? ` • Free above ${formatPrice(method.freeAbove)}`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-num shrink-0 font-semibold text-[var(--text-primary)]">
                          {priceLabel}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* Coupon Section */}
              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
                <h2 className="mb-3 text-base font-semibold text-[var(--text-primary)]">
                  3. Apply Coupon (Optional)
                </h2>
                {appliedCouponCode ? (
                  <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm dark:border-emerald-800 dark:bg-emerald-950/40">
                    <span className="font-medium text-emerald-800 dark:text-emerald-200">
                      Applied: <strong className="font-mono-num">{appliedCouponCode}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs font-semibold text-[var(--color-danger)] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value);
                        if (couponError) setCouponError('');
                      }}
                      placeholder="Enter coupon code"
                      aria-label="Coupon code"
                      className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      disabled={validatingCoupon || !couponInput.trim()}
                    >
                      {validatingCoupon ? 'Checking...' : 'Apply'}
                    </Button>
                  </form>
                )}
                {couponError && (
                  <p className="mt-2 text-xs text-[var(--color-danger)]">{couponError}</p>
                )}
              </section>
            </div>

            {/* Section C: Order Summary */}
            <aside className="h-fit rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">Order Summary</h2>
                {validating && <Badge>Validating...</Badge>}
              </div>

              <div className="mt-4 space-y-3 border-b border-[var(--border-default)] pb-4">
                {(summary?.items || cartItems).map((item) => {
                  const title = item.title || item.product?.title;
                  const img = item.image || item.product?.image || FALLBACK_PRODUCT_IMAGE;
                  const lineTotal = item.lineSubtotal;
                  return (
                    <div
                      key={item.cartItemId || item.id}
                      className="flex items-center gap-3 text-sm"
                    >
                      <img
                        src={img}
                        alt={title}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                        }}
                        className="h-11 w-11 shrink-0 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-[var(--text-primary)]">{title}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Qty: {item.quantity} × {formatPrice(item.unitPrice)}
                        </p>
                      </div>
                      <span className="font-mono-num shrink-0 font-medium">
                        {formatPrice(lineTotal)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {summary ? (
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[var(--text-secondary)]">Subtotal</dt>
                    <dd className="font-mono-num">{formatPrice(summary.subtotal)}</dd>
                  </div>
                  {summary.discount > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-secondary)]">
                        Discount ({summary.appliedCoupon?.code})
                      </dt>
                      <dd className="font-mono-num font-medium text-[var(--color-success)]">
                        -{formatPrice(summary.discount)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[var(--text-secondary)]">
                      Shipping ({summary.shippingMethod?.name})
                    </dt>
                    <dd className="font-mono-num">
                      {summary.shippingFee === 0 ? 'Free' : formatPrice(summary.shippingFee)}
                    </dd>
                  </div>
                  {summary.tax > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-secondary)]">
                        Tax ({summary.taxRatePercent}%)
                      </dt>
                      <dd className="font-mono-num">{formatPrice(summary.tax)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[var(--border-default)] pt-3 text-base font-bold text-[var(--text-primary)]">
                    <dt>Estimated Payable</dt>
                    <dd className="font-mono-num">{formatPrice(summary.total)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-4 text-xs text-[var(--text-muted)]">
                  Select a delivery address to compute your verified checkout summary.
                </p>
              )}

              <Button
                size="lg"
                className="mt-6 w-full"
                disabled={!summary || validating || Boolean(validationError)}
                onClick={() => setReviewOpen(true)}
              >
                Review &amp; Confirm Checkout
              </Button>
              <p className="mt-2.5 text-center text-xs text-[var(--text-muted)]">
                Prices, discounts, and shipping are verified by the server.
              </p>
            </aside>
          </div>
        )}
      </div>

      {/* Add / Edit Address Modal */}
      <AddressModal
        isOpen={addressModalOpen}
        onClose={() => {
          setAddressModalOpen(false);
          setEditingAddress(null);
        }}
        initialAddress={editingAddress}
        onSubmit={handleSaveAddress}
        submitting={savingAddress}
      />

      {/* Order Confirmation Preview Modal (No order created in Phase 9) */}
      <Modal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Checkout Validation Complete"
        maxWidth="max-w-lg"
      >
        {summary && (
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="text-xs leading-relaxed">
                Your address, cart availability, shipping method, and pricing have been verified by
                the backend. Order creation and Razorpay payment processing will be enabled in the
                next phase.
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] p-3.5">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">
                Delivery Address
              </p>
              <p className="mt-1 font-semibold text-[var(--text-primary)]">
                {summary.address.fullName}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {summary.address.addressLine1}, {summary.address.city}, {summary.address.state} –{' '}
                {summary.address.postalCode}
              </p>
            </div>

            <div className="flex justify-between border-t border-[var(--border-default)] pt-3 text-base font-bold">
              <span>Verified Total ({summary.currency})</span>
              <span className="font-mono-num">{formatPrice(summary.total)}</span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setReviewOpen(false)}>
                Edit Checkout
              </Button>
              <Button size="sm" disabled={placingOrder} onClick={handlePlaceOrder}>
                {placingOrder ? 'Placing Order...' : 'Place Order'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </MainLayout>
  );
}
