import api from './api';

export async function getDashboardOverview(params = {}) {
  const { data } = await api.get('/admin/dashboard/overview', { params });
  return data;
}

export async function getSalesAnalytics(params = {}) {
  const { data } = await api.get('/admin/analytics/sales', { params });
  return data;
}

export async function getRevenueAnalytics(params = {}) {
  const { data } = await api.get('/admin/analytics/revenue', { params });
  return data;
}

export async function getOrderAnalytics(params = {}) {
  const { data } = await api.get('/admin/analytics/orders', { params });
  return data;
}

export async function getProductAnalytics(params = {}) {
  const { data } = await api.get('/admin/analytics/products', { params });
  return data;
}

export async function getInventoryAnalytics(params = {}) {
  const { data } = await api.get('/admin/analytics/inventory', { params });
  return data;
}

export async function getCustomerAnalytics(params = {}) {
  const { data } = await api.get('/admin/analytics/customers', { params });
  return data;
}

export async function getPaymentAnalytics(params = {}) {
  const { data } = await api.get('/admin/analytics/payments', { params });
  return data;
}

export async function getRecentActivity(limit = 12) {
  const { data } = await api.get('/admin/dashboard/recent-activity', { params: { limit } });
  return data;
}

export async function getReport(type, params = {}) {
  const { data } = await api.get(`/admin/reports/${type}`, { params });
  return data;
}

export async function downloadReportCsv(type, params = {}) {
  const response = await api.get(`/admin/reports/${type}`, {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `aurelia-${type}-report.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
