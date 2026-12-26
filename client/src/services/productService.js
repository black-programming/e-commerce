import api from './api';

export async function getProducts(params = {}) {
  const response = await api.get('/products', { params });
  return response.data;
}

export async function searchProducts(query, params = {}) {
  const response = await api.get('/products/search', {
    params: { q: query, ...params },
  });
  return response.data;
}

export async function getProductById(id) {
  const response = await api.get(`/products/${id}`);
  return response.data;
}

export async function getProductBrands() {
  const response = await api.get('/products/brands');
  return response.data;
}

export async function getRelatedProducts(id, limit = 4) {
  const response = await api.get(`/products/${id}/related`, { params: { limit } });
  return response.data;
}

export async function getProductStats() {
  const response = await api.get('/admin/products/stats');
  return response.data;
}

export async function createProduct(payload) {
  const response = await api.post('/products', payload);
  return response.data;
}

export async function updateProduct(id, payload) {
  const response = await api.put(`/products/${id}`, payload);
  return response.data;
}

export async function updateProductStatus(id, isActive) {
  const response = await api.patch(`/products/${id}/status`, { isActive });
  return response.data;
}

export async function deleteProduct(id) {
  const response = await api.delete(`/products/${id}`);
  return response.data;
}

export async function uploadProductImages(id, formData) {
  const response = await api.post(`/products/${id}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function deleteProductImage(id, imageId) {
  const response = await api.delete(`/products/${id}/images/${imageId}`);
  return response.data;
}

export async function reorderProductImages(id, payload) {
  const response = await api.patch(`/products/${id}/images/reorder`, payload);
  return response.data;
}

export async function addProductVariant(id, payload) {
  const response = await api.post(`/products/${id}/variants`, payload);
  return response.data;
}

export async function updateProductVariant(id, variantId, payload) {
  const response = await api.put(`/products/${id}/variants/${variantId}`, payload);
  return response.data;
}

export async function deleteProductVariant(id, variantId) {
  const response = await api.delete(`/products/${id}/variants/${variantId}`);
  return response.data;
}

export async function getInventory(params = {}) {
  const response = await api.get('/admin/inventory', { params });
  return response.data;
}

export async function adjustInventory(productId, payload) {
  const response = await api.patch(`/admin/inventory/${productId}`, payload);
  return response.data;
}

export async function getInventoryHistory(productId) {
  const response = await api.get(`/admin/inventory/${productId}/history`);
  return response.data;
}
