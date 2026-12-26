import api from './api';

export async function register(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data;
}

export async function login(payload) {
  const response = await api.post('/auth/login', payload);
  return response.data;
}

export async function logout() {
  const response = await api.post('/auth/logout');
  return response.data;
}

export async function refreshSession() {
  const response = await api.post('/auth/refresh');
  return response.data;
}

export async function getMe() {
  const response = await api.get('/auth/me');
  return response.data;
}

export async function forgotPassword(email) {
  const response = await api.post('/auth/forgot-password', { email });
  return response.data;
}

export async function resetPassword(payload) {
  const response = await api.post('/auth/reset-password', payload);
  return response.data;
}

export async function changePassword(payload) {
  const response = await api.post('/auth/change-password', payload);
  return response.data;
}

export async function getProfile() {
  const response = await api.get('/users/profile');
  return response.data;
}

export async function updateProfile(payload) {
  const response = await api.put('/users/profile', payload);
  return response.data;
}
