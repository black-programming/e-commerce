import api from './api';

export async function getAdminPaymentStats() {
  const { data } = await api.get('/admin/payments/stats');
  return data;
}

export async function getAdminPayments(params = {}) {
  const { data } = await api.get('/admin/payments', { params });
  return data;
}

export async function getAdminPaymentById(paymentId) {
  const { data } = await api.get(`/admin/payments/${paymentId}`);
  return data;
}

export async function initiateAdminRefund(paymentId, payload = {}) {
  const { data } = await api.post(`/admin/payments/${paymentId}/refund`, payload);
  return data;
}
