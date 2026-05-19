import axios from 'axios';

const ADMIN_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const ADMIN_SECRET_KEY = 'koberp-admin-2024';

// Admin API için ayrı axios instance — Auth0 token'ı değil, X-Admin-Key kullanır
const adminApi = axios.create({
  baseURL: ADMIN_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'X-Admin-Key': ADMIN_SECRET_KEY,
  },
  timeout: 15000,
});

const ADMIN_BASE = '/admin';

export const adminService = {
  // Tüm kullanıcıları getir (şirketsizler dahil)
  listUsers: () => adminApi.get(`${ADMIN_BASE}/users`).then(r => r.data),

  // Yeni kullanıcı oluştur
  createUser: (data, companyId) => {
    const params = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
    return adminApi.post(`${ADMIN_BASE}/users${params}`, data).then(r => r.data);
  },

  // Kullanıcı rollerini güncelle
  updateUserRoles: (userId, roles) =>
    adminApi.patch(`${ADMIN_BASE}/users/${encodeURIComponent(userId)}/roles`, { roles }).then(r => r.data),

  // Kullanıcının şirketini güncelle
  updateUserCompany: (userId, companyId) =>
    adminApi.patch(`${ADMIN_BASE}/users/${encodeURIComponent(userId)}/company`, { companyId }).then(r => r.data),

  // Kullanıcıyı sil
  deleteUser: (userId) =>
    adminApi.delete(`${ADMIN_BASE}/users/${encodeURIComponent(userId)}`).then(r => r.data),

  // Mevcut rolleri getir
  getRoles: () => adminApi.get(`${ADMIN_BASE}/roles`).then(r => r.data),

  // Şirket işlemleri
  listCompanies: () => adminApi.get(`${ADMIN_BASE}/companies`).then(r => r.data),
  createCompany: (data) => adminApi.post(`${ADMIN_BASE}/companies`, data).then(r => r.data),
  deleteCompany: (id) => adminApi.delete(`${ADMIN_BASE}/companies/${encodeURIComponent(id)}`).then(r => r.data),
};
