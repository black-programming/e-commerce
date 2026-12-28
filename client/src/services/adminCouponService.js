import api from './api';

export async function getAdminCoupons() {
  const { data } = await api.get('/admin/coupons');
  return data;
}

export async function createAdminCoupon(payload) {
  const { data } = await api.post('/admin/coupons', payload);
  return data;
}

export async function updateAdminCoupon(id, payload) {
  const { data } = await api.patch(`/admin/coupons/${id}`, payload);
  return data;
}

export async function deleteAdminCoupon(id) {
  const { data } = await api.delete(`/admin/coupons/${id}`);
  return data;
}
