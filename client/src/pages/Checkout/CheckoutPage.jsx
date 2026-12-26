import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckIcon, CreditCardIcon, MapPinIcon, TruckIcon } from '../../assets/icons/Icons';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useCart } from '../../context/CartContext';
import { MainLayout } from '../../layouts/MainLayout';
import { formatPrice } from '../../utils/formatters';
import { SAMPLE_ADDRESSES, SAMPLE_USER } from '../../utils/mockData';

export function CheckoutPage() {
  const { items: cartItems } = useCart();
  const [contact, setContact] = useState({
    email: SAMPLE_USER.email,
    phone: SAMPLE_USER.phone,
  });
  const [selectedAddressId, setSelectedAddressId] = useState(SAMPLE_ADDRESSES[0].id);
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [orderPlacedOpen, setOrderPlacedOpen] = useState(false);

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const shippingCost = shippingMethod === 'express' ? 199 : 0;
  const tax = Math.round(subtotal * 0.18);
  const grandTotal = subtotal + shippingCost + tax;

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    setOrderPlacedOpen(true);
  };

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

        <h1 className="mb-8 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Checkout
        </h1>

        <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* 1. Contact Information */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                1. Contact Information
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Input
                  label="Email Address"
                  type="email"
                  required
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  required
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                />
              </div>
            </section>

            {/* 2. Delivery Address */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                  <MapPinIcon className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>2. Delivery Address</span>
                </h2>
                <Link
                  to="/account/addresses"
                  className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                >
                  Manage addresses
                </Link>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {SAMPLE_ADDRESSES.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer rounded-[var(--radius-md)] border p-4 transition ${
                      selectedAddressId === addr.id
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/30'
                        : 'border-[var(--border-default)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                        {addr.label}
                      </span>
                      <input
                        type="radio"
                        name="deliveryAddress"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="accent-[var(--color-primary)]"
                      />
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                      {addr.fullName}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {addr.line1}, {addr.city}, {addr.state} – {addr.postalCode}
                    </p>
                  </label>
                ))}
              </div>
            </section>

            {/* 3. Shipping Method */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                <TruckIcon className="h-4 w-4 text-[var(--color-primary)]" />
                <span>3. Shipping Method</span>
              </h2>
              <div className="mt-4 space-y-3">
                {[
                  {
                    id: 'standard',
                    title: 'Standard Delivery (3–5 Business Days)',
                    priceLabel: 'Free',
                  },
                  {
                    id: 'express',
                    title: 'Express Air Delivery (1–2 Business Days)',
                    priceLabel: formatPrice(199),
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center justify-between rounded-[var(--radius-md)] border p-4 text-sm transition ${
                      shippingMethod === opt.id
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/30'
                        : 'border-[var(--border-default)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={shippingMethod === opt.id}
                        onChange={() => setShippingMethod(opt.id)}
                        className="accent-[var(--color-primary)]"
                      />
                      <span className="font-medium text-[var(--text-primary)]">{opt.title}</span>
                    </div>
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {opt.priceLabel}
                    </span>
                  </label>
                ))}
              </div>
            </section>

            {/* 4. Payment Method */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                <CreditCardIcon className="h-4 w-4 text-[var(--color-primary)]" />
                <span>4. Payment Method</span>
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { id: 'upi', label: 'UPI (GPay, PhonePe, Paytm)' },
                  { id: 'card', label: 'Credit / Debit Card' },
                  { id: 'netbanking', label: 'NetBanking' },
                  { id: 'cod', label: 'Cash on Delivery' },
                ].map((method) => (
                  <label
                    key={method.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] border p-3.5 text-sm transition ${
                      paymentMethod === method.id
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/30'
                        : 'border-[var(--border-default)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                      className="accent-[var(--color-primary)]"
                    />
                    <span className="font-medium text-[var(--text-primary)]">{method.label}</span>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Order Summary */}
          <aside className="h-fit rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Order Summary</h2>

            <div className="mt-4 space-y-3 border-b border-[var(--border-default)] pb-4">
              {cartItems.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text-primary)]">
                      {product.title || product.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">Qty: {quantity}</p>
                  </div>
                  <span className="font-mono-num shrink-0 font-medium">
                    {formatPrice(product.price * quantity)}
                  </span>
                </div>
              ))}
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Subtotal</dt>
                <dd className="font-mono-num">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Estimated GST (18%)</dt>
                <dd className="font-mono-num">{formatPrice(tax)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Shipping</dt>
                <dd className="font-mono-num">
                  {shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[var(--border-default)] pt-3 text-base font-bold text-[var(--text-primary)]">
                <dt>Total Payable</dt>
                <dd className="font-mono-num">{formatPrice(grandTotal)}</dd>
              </div>
            </dl>

            <Button type="submit" size="lg" className="mt-6 w-full" disabled={cartItems.length === 0}>
              Place Order
            </Button>
            <p className="mt-2.5 text-center text-xs text-[var(--text-muted)]">
              UI preview only — no real payment is processed in Phase 3.
            </p>
          </aside>
        </form>
      </div>

      <Modal
        isOpen={orderPlacedOpen}
        onClose={() => setOrderPlacedOpen(false)}
        title="Order Preview Confirmed"
        maxWidth="max-w-md"
      >
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckIcon className="h-6 w-6" />
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Checkout UI flow verified! Real Razorpay payments and order persistence will be wired in
            later backend phases.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/account/orders">
              <Button size="sm">View Sample Orders</Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => setOrderPlacedOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </MainLayout>
  );
}
