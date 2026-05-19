import axios from 'axios';

// Backend API base URL - Backend endpoint'leri direkt root'ta (/user)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// Axios instance oluştur
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 saniye timeout
});

// Request interceptor - Her istekte token ve company ID ekle
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log(`🔐 API İsteği: ${config.method.toUpperCase()} ${config.url}`);
      console.log(`🔑 Token: ${token.substring(0, 30)}...`);
    } else {
      console.warn('⚠️ Token bulunamadı! API isteği token olmadan gönderiliyor.');
    }

    // X-Company-Id header'ını ekle
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        if (user.companyId) {
          config.headers['X-Company-Id'] = user.companyId;
        }
      }
    } catch (e) {
      // user parse edilemezse sessizce geç
    }

    return config;
  },
  (error) => {
    console.error('❌ Request interceptor hatası:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - Hata yönetimi
api.interceptors.response.use(
  (response) => {
    console.log(`✅ API Yanıt: ${response.config.url} - Status: ${response.status}`);
    return response;
  },
  (error) => {
    console.error(`❌ API Hatası: ${error.config?.url} - Status: ${error.response?.status}`);
    
    if (error.response?.status === 401) {
      console.error('❌ 401 Unauthorized - Token geçersiz veya süresi dolmuş');
      console.error('Yanıt:', error.response?.data);
      
      // Unauthorized - Token süresi dolmuş veya geçersiz
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Sadece Auth0 logout'a yönlendir, otomatik login sayfasına gitme
      console.log('🔄 Yeniden giriş yapmanız gerekiyor...');
      
      // Auth0 logout yapacak şekilde
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_BASE_URL };