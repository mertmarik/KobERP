import api from './api';

// Demo mode flag - backend hazır olmadığında true yapın
const DEMO_MODE = false;

// Demo kullanıcı verileri
const DEMO_USERS = [
  {
    id: 1,
    email: 'admin@admin.com',
    username: 'admin',
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN',
    password: 'admin123' // Demo için plaintext
  },
  {
    id: 2,
    email: 'user@demo.com',
    username: 'demo',
    firstName: 'Demo',
    lastName: 'User',
    role: 'USER',
    password: 'demo123'
  }
];

export const authService = {
  // Login
  login: async (email, password) => {
    if (DEMO_MODE) {
      // Demo mode - local authentication
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          const user = DEMO_USERS.find(u => 
            u.email === email && u.password === password
          );
          
          if (user) {
            const { password, ...userWithoutPassword } = user;
            const response = {
              token: 'demo-jwt-token-' + user.id,
              user: userWithoutPassword
            };
            
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));
            resolve(response);
          } else {
            reject(new Error('Geçersiz e-posta veya şifre'));
          }
        }, 1000); // Simulate API delay
      });
    }

    try {
      const response = await api.post('/auth/login', {
        email,
        password
      });
      
      if (response.data && response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Giriş yaparken bir hata oluştu'
      );
    }
  },

  // Register
  register: async (userData) => {
    if (DEMO_MODE) {
      // Demo mode - simulate registration
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          // Check if email already exists
          const existingUser = DEMO_USERS.find(u => u.email === userData.email);
          if (existingUser) {
            reject(new Error('Bu e-posta adresi zaten kullanımda'));
            return;
          }

          const newUser = {
            id: DEMO_USERS.length + 1,
            ...userData,
            role: userData.role || 'USER'
          };
          
          DEMO_USERS.push(newUser);
          resolve({ message: 'Kullanıcı başarıyla oluşturuldu', user: newUser });
        }, 1500);
      });
    }

    try {
      const response = await api.post('/users', userData);
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Kayıt yaparken bir hata oluştu'
      );
    }
  },

  // Get Profile
  getProfile: async (userId) => {
    if (DEMO_MODE) {
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          const user = DEMO_USERS.find(u => u.id === parseInt(userId));
          if (user) {
            const { password, ...userWithoutPassword } = user;
            resolve(userWithoutPassword);
          } else {
            reject(new Error('Kullanıcı bulunamadı'));
          }
        }, 500);
      });
    }

    try {
      const response = await api.get(`/auth/profile/${userId}`);
      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 
        'Profil bilgileri alınırken hata oluştu'
      );
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Get current user from localStorage
  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    return !!(token && user);
  },

  // Get token
  getToken: () => {
    return localStorage.getItem('token');
  }
};