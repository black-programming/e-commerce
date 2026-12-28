import api from './api';

export async function placeOrder(payload, idempotencyKey) {
  const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {};
  const response = await api.post('/orders', payload, { headers });
  return response.data;
}

export async function getMyOrders(params = {}) {
  const response = await api.get('/orders', { params });
  return response.data;
}

export async function getOrderById(id) {
  const response = await api.get(`/orders/${id}`);
  return response.data;
}

export async function getOrderTracking(id) {
  const response = await api.get(`/orders/${id}/tracking`);
  return response.data;
}

export async function cancelOrder(id, reason) {
  const response = await api.post(`/orders/${id}/cancel`, { reason });
  return response.data;
}

export async function requestOrderReturn(id, reason) {
  const response = await api.post(`/orders/${id}/return`, { reason });
  return response.data;
}
