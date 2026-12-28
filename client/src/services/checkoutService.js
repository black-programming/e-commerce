import api from './api';

export async function getShippingMethods() {
  const response = await api.get('/checkout/shipping-methods');
  return response.data;
}

export async function validateCheckout(payload) {
  const response = await api.post('/checkout/validate', payload);
  return response.data;
}
