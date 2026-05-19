import api from './api';

export const userService = {
  // Tüm kullanıcıları getir - GET /users
  getAllUsers: async () => {
    try {
      const response = await api.get('/users');
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcılar alınırken hata oluştu'
      );
    }
  },

  // ID ile kullanıcı getir - GET /users/{userId}
  getUserById: async (userId) => {
    try {
      const response = await api.get(`/users/${userId}`);
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı bilgileri alınırken hata oluştu'
      );
    }
  },

  // Mevcut kullanıcıyı getir - GET /users/me
  getCurrentUser: async () => {
    try {
      const response = await api.get('/users/me');
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı bilgileri alınırken hata oluştu'
      );
    }
  },

  // Username ile kullanıcı getir
  getUserByUsername: async (username) => {
    try {
      const response = await api.get(`/users/username/${username}`);
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı bulunamadı'
      );
    }
  },

  // Email ile kullanıcı getir
  getUserByEmail: async (email) => {
    try {
      const response = await api.get(`/users/email/${email}`);
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı bulunamadı'
      );
    }
  },

  // Kullanıcı oluştur
  createUser: async (userData) => {
    try {
      const response = await api.post('/users', userData);
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı oluşturulurken hata oluştu'
      );
    }
  },

  // Kullanıcı güncelle - PATCH /users/{userId}
  updateUser: async (userId, userData) => {
    try {
      const response = await api.patch(`/users/${userId}`, {
        username: userData.username,
        email: userData.email,
        givenName: userData.firstName,
        familyName: userData.lastName,
        picture: userData.picture,
        userMetadata: {
          phoneNumber: userData.phone,
          userTitle: userData.position
        }
      });
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı güncellenirken hata oluştu'
      );
    }
  },

  // Mevcut kullanıcıyı güncelle - PATCH /users/me
  updateCurrentUser: async (userData) => {
    try {
      const response = await api.patch('/users/me', {
        username: userData.username,
        email: userData.email,
        givenName: userData.firstName,
        familyName: userData.lastName,
        picture: userData.picture,
        userMetadata: {
          phoneNumber: userData.phone,
          userTitle: userData.position
        }
      });
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı güncellenirken hata oluştu'
      );
    }
  },

  // Kullanıcı sil
  deleteUser: async (userId) => {
    try {
      await api.delete(`/users/${userId}`);
      return { success: true, message: 'Kullanıcı başarıyla silindi' };
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kullanıcı silinirken hata oluştu'
      );
    }
  },

  // Şifre değiştir
  changePassword: async (userId, currentPassword, newPassword) => {
    try {
      const response = await api.put(`/users/${userId}/password`, {
        currentPassword,
        newPassword
      });
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Şifre değiştirilirken hata oluştu'
      );
    }
  }
};