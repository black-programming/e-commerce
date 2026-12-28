import { useState } from 'react';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import {
  createPaymentOrder,
  recordPaymentFailure,
  verifyPayment,
} from '../../services/paymentService';
import { formatPrice } from '../../utils/formatters';
import { loadRazorpayScript } from '../../utils/razorpay';

export function PayNowButton({
  orderId,
  orderNumber,
  amount,
  isRetry = false,
  onSuccess,
  onError,
  disabled = false,
  className = '',
}) {
  const { user } = useAuth();
  const { showToast } = useStore();
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (loading || disabled) return;
    setLoading(true);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout. Check your internet connection.');
      }

      const idempotencyKey = `pay_${orderId}_${Date.now()}`;
      const orderRes = await createPaymentOrder(orderId, idempotencyKey);
      const data = orderRes.data;
      const publicKey = data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;

      if (!publicKey) {
        throw new Error('Razorpay public key is not configured.');
      }

      const options = {
        key: publicKey,
        amount: data.amountPaise,
        currency: data.currency || 'INR',
        name: 'Aurelia Store',
        description: `Payment for Order ${data.orderNumber || orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          try {
            const verifyRes = await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            showToast('Payment verified successfully');
            if (onSuccess) await onSuccess(verifyRes.data);
          } catch (verifyErr) {
            const msg = verifyErr.message || 'Payment verification failed.';
            showToast(msg);
            if (onError) onError(msg);
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await recordPaymentFailure({
                razorpay_order_id: data.razorpayOrderId,
                reason: 'Customer closed Razorpay checkout window',
                status: 'CANCELLED',
              });
            } catch {
              // Non-blocking audit update
            }
            setLoading(false);
            showToast('Payment window dismissed. You can retry anytime.');
            if (onError) onError('Payment cancelled before completion.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (response) => {
        const desc = response?.error?.description || 'Payment failed at gateway';
        try {
          await recordPaymentFailure({
            razorpay_order_id: data.razorpayOrderId,
            razorpay_payment_id: response?.error?.metadata?.payment_id,
            reason: desc,
            status: 'FAILED',
          });
        } catch {
          // Non-blocking audit update
        }
        setLoading(false);
        showToast(desc);
        if (onError) onError(desc);
      });

      rzp.open();
    } catch (err) {
      const msg = err.message || 'Unable to start payment';
      showToast(msg);
      if (onError) onError(msg);
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handlePay}
      disabled={disabled || loading}
      isLoading={loading}
      className={className}
    >
      {isRetry
        ? `Retry Payment (${formatPrice(amount)})`
        : `Pay Now (${formatPrice(amount)})`}
    </Button>
  );
}
