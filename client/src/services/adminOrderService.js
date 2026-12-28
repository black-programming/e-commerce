import api from './api';

export async function getAdminOrderStats() {
  const response = await api.get('/admin/orders/stats');
  return response.data;
}

export async function getAdminOrders(params = {}) {
  const response = await api.get('/admin/orders', { params });
  return response.data;
}

export async function getAdminOrderById(id) {
  const response = await api.get(`/admin/orders/${id}`);
  return response.data;
}

export async function updateAdminOrderStatus(id, payload) {
  const response = await api.patch(`/admin/orders/${id}/status`, payload);
  return response.data;
}
