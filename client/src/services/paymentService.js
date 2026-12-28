import api from './api';

export async function createPaymentOrder(orderId, idempotencyKey) {
  const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {};
  const { data } = await api.post('/payments/create-order', { orderId }, { headers });
  return data;
}

export async function verifyPayment(payload) {
  const { data } = await api.post('/payments/verify', payload);
  return data;
}

export async function recordPaymentFailure(payload) {
  const { data } = await api.post('/payments/failure', payload);
  return data;
}

export async function getMyPayments(params = {}) {
  const { data } = await api.get('/payments', { params });
  return data;
}

export async function getMyPaymentById(paymentId) {
  const { data } = await api.get(`/payments/${paymentId}`);
  return data;
}

export async function getOrderPaymentSummary(orderId) {
  const { data } = await api.get(`/orders/${orderId}/payment`);
  return data;
}
