import api from './api';

// Wishlist
export async function getWishlist() {
  const { data } = await api.get('/wishlist');
  return data;
}

export async function addToWishlistApi(productId) {
  const { data } = await api.post('/wishlist/items', { productId });
  return data;
}

export async function removeFromWishlistApi(itemId) {
  const { data } = await api.delete(`/wishlist/items/${itemId}`);
  return data;
}

export async function clearWishlistApi() {
  const { data } = await api.delete('/wishlist');
  return data;
}

// Reviews
export async function getProductReviews(productId, params = {}) {
  const { data } = await api.get(`/products/${productId}/reviews`, { params });
  return data;
}

export async function createProductReview(productId, payload) {
  const { data } = await api.post(`/products/${productId}/reviews`, payload);
  return data;
}

export async function updateReviewApi(reviewId, payload) {
  const { data } = await api.put(`/reviews/${reviewId}`, payload);
  return data;
}

export async function deleteReviewApi(reviewId) {
  const { data } = await api.delete(`/reviews/${reviewId}`);
  return data;
}

// Admin Reviews
export async function getAdminReviews(params = {}) {
  const { data } = await api.get('/admin/reviews', { params });
  return data;
}

export async function updateAdminReviewStatus(reviewId, status) {
  const { data } = await api.patch(`/admin/reviews/${reviewId}/status`, { status });
  return data;
}

// Notifications
export async function getNotifications(params = {}) {
  const { data } = await api.get('/notifications', { params });
  return data;
}

export async function getUnreadNotificationCount() {
  const { data } = await api.get('/notifications/unread-count');
  return data;
}

export async function markNotificationRead(notificationId) {
  const { data } = await api.patch(`/notifications/${notificationId}/read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch('/notifications/read-all');
  return data;
}

export async function deleteNotificationApi(notificationId) {
  const { data } = await api.delete(`/notifications/${notificationId}`);
  return data;
}

// Recently Viewed
export async function getRecentlyViewedApi() {
  const { data } = await api.get('/recently-viewed');
  return data;
}

export async function recordRecentlyViewedApi(productId) {
  const { data } = await api.post(`/recently-viewed/${productId}`);
  return data;
}

export async function clearRecentlyViewedApi() {
  const { data } = await api.delete('/recently-viewed');
  return data;
}

// Recommendations
export async function getRecommendationsApi(params = {}) {
  const { data } = await api.get('/recommendations', { params });
  return data;
}
