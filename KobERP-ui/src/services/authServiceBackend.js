import api from './api';

/**
 * Auth Service - Backend Auth0 Integration
 * Spring Boot Backend API ile entegrasyon
 */
export const authService = {
  
  /**
   * Login/Sync - Kullanıcıyı backend'e kaydeder veya günceller
   * POST /api/auth/login
   */
  loginSync: async (token) => {
    try {
      const response = await api.post('/auth/login', null, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Login/Sync hatası:', error);
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı senkronizasyonu başarısız'
      );
    }
  },

  /**
   * Get Current User - Giriş yapmış kullanıcının bilgilerini getirir
   * GET /api/auth/me
   */
  getCurrentUser: async () => {
    try {
      const response = await api.get('/auth/me');
      return response.data;
    } catch (error) {
      console.error('Kullanıcı bilgisi alma hatası:', error);
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı bilgileri alınamadı'
      );
    }
  },

  /**
   * Update Current User - Giriş yapmış kullanıcının bilgilerini günceller
   * PUT /api/auth/me
   */
  updateCurrentUser: async (userData) => {
    try {
      const response = await api.put('/auth/me', userData);
      return response.data;
    } catch (error) {
      console.error('Kullanıcı güncelleme hatası:', error);
      throw new Error(
        error.response?.data?.message || 
        'Profil güncellenemedi'
      );
    }
  },

  /**
   * Validate Token - Token'ın geçerliliğini kontrol eder
   * GET /api/auth/validate
   */
  validateToken: async () => {
    try {
      const response = await api.get('/auth/validate');
      return response.data;
    } catch (error) {
      console.error('Token doğrulama hatası:', error);
      throw new Error(
        error.response?.data?.message || 
        'Token doğrulaması başarısız'
      );
    }
  },

  /**
   * Logout - Local storage'ı temizle
   */
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  /**
   * Get Token - LocalStorage'dan token al
   */
  getToken: () => {
    return localStorage.getItem('token');
  },

  /**
   * Get User - LocalStorage'dan user al
   */
  getUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  /**
   * Check Authentication - Kullanıcı giriş yapmış mı?
   */
  isAuthenticated: () => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    return !!(token && user);
  }
};

export default authService;
