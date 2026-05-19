import api from './api';

/**
 * Hybrid Authentication Service
 * Auth0 + Backend entegrasyonu için
 */
export const hybridAuthService = {
  
  /**
   * Auth0 token'ını backend'e doğrula ve kullanıcı bilgilerini senkronize et
   */
  validateAuth0Token: async (auth0Token, auth0User) => {
    try {
      const response = await api.post('/auth/validate-auth0-token', {
        token: auth0Token,
        auth0User: auth0User
      });
      
      return response.data;
    } catch (error) {
      console.error('Auth0 token doğrulama hatası:', error);
      throw new Error('Token doğrulaması başarısız');
    }
  },

  /**
   * Kullanıcı bilgilerini backend'e senkronize et
   */
  syncUserWithBackend: async (auth0User, auth0Token) => {
    try {
      const userData = {
        auth0Id: auth0User.sub,
        email: auth0User.email,
        firstName: auth0User.given_name || auth0User.name?.split(' ')[0],
        lastName: auth0User.family_name || auth0User.name?.split(' ').slice(1).join(' '),
        picture: auth0User.picture,
        emailVerified: auth0User.email_verified,
        // Custom claims
        role: auth0User['https://koberp.com/roles']?.[0] || 'USER',
        department: auth0User['https://koberp.com/department'] || 'Genel',
        position: auth0User['https://koberp.com/position'] || 'Kullanıcı'
      };

      const response = await api.post('/auth/sync-user', userData, {
        headers: {
          'Authorization': `Bearer ${auth0Token}`
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('Kullanıcı senkronizasyon hatası:', error);
      throw error;
    }
  },

  /**
   * Backend'den kullanıcı profili al
   */
  getUserProfile: async (userId, auth0Token) => {
    try {
      const response = await api.get(`/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${auth0Token}`
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('Profil bilgisi alma hatası:', error);
      throw error;
    }
  },

  /**
   * Backend'de kullanıcı profili güncelle
   */
  updateUserProfile: async (userId, updateData, auth0Token) => {
    try {
      const response = await api.put(`/users/${userId}`, updateData, {
        headers: {
          'Authorization': `Bearer ${auth0Token}`
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('Profil güncelleme hatası:', error);
      throw error;
    }
  },

  /**
   * Backend'den kullanıcı yetkilerini kontrol et
   */
  checkUserPermissions: async (userId, auth0Token) => {
    try {
      const response = await api.get(`/auth/permissions/${userId}`, {
        headers: {
          'Authorization': `Bearer ${auth0Token}`
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('Yetki kontrolü hatası:', error);
      return { permissions: [], roles: ['USER'] }; // Fallback
    }
  },

  /**
   * Backend API çağrıları için hazır header'lar
   */
  getAuthHeaders: (auth0Token) => {
    return {
      'Authorization': `Bearer ${auth0Token}`,
      'Content-Type': 'application/json'
    };
  },

  /**
   * Token geçerliliğini kontrol et
   */
  isTokenValid: (token) => {
    if (!token) return false;
    
    try {
      // JWT token'ın payload'ını decode et (basit kontrol)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Math.floor(Date.now() / 1000);
      
      return payload.exp > currentTime;
    } catch (error) {
      return false;
    }
  }
};