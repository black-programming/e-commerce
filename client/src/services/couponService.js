import api from './api';

export async function getAvailableCoupons() {
  const response = await api.get('/coupons/available');
  return response.data;
}

export async function validateCoupon(code) {
  const response = await api.post('/coupons/validate', { code });
  return response.data;
}
