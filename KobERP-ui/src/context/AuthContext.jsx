import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const {
    isAuthenticated: auth0IsAuthenticated,
    isLoading: auth0IsLoading,
    user: auth0User,
    loginWithRedirect,
    logout: auth0Logout,
    getAccessTokenSilently,
    error: auth0Error
  } = useAuth0();

  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [accessToken, setAccessToken] = useState(null);

  // Auth0 user'ı local user formatına çevir
  useEffect(() => {
    if (auth0IsAuthenticated && auth0User) {
      const roles = auth0User['https://koberp.com/roles'] || [];
      const companyId = auth0User['https://koberp.com/companyId'] || 'default';
      const formattedUser = {
        id: auth0User.sub,
        email: auth0User.email,
        username: auth0User.nickname || auth0User.email?.split('@')[0],
        firstName: auth0User.given_name || auth0User.name?.split(' ')[0] || 'Kullanıcı',
        lastName: auth0User.family_name || auth0User.name?.split(' ').slice(1).join(' ') || '',
        role: roles[0] || 'USER',
        roles: roles,
        companyId: companyId,
        picture: auth0User.picture,
        emailVerified: auth0User.email_verified,
        // İsteğe bağlı alanlar
        phone: auth0User.phone_number,
        bio: auth0User['https://koberp.com/bio'] || '',
        department: auth0User['https://koberp.com/department'] || 'Genel',
        position: auth0User['https://koberp.com/position'] || 'Kullanıcı',
        location: auth0User['https://koberp.com/location'] || 'İstanbul, Türkiye',
        joinDate: auth0User.created_at || new Date().toISOString().split('T')[0]
      };
      
      setUser(formattedUser);
      localStorage.setItem('user', JSON.stringify(formattedUser));
    } else {
      setUser(null);
      localStorage.removeItem('user');
      setAccessToken(null);
    }
    
    setIsLoading(auth0IsLoading);
  }, [auth0IsAuthenticated, auth0User, auth0IsLoading]);

  // Access token'ı al ve backend'e login isteği gönder
  useEffect(() => {
    const getToken = async () => {
      if (auth0IsAuthenticated && auth0User) {
        try {
          // Auth0Provider'da tanımlanan scope ve audience ile token al
          console.log('🔑 Token alınıyor... Audience:', import.meta.env.VITE_AUTH0_AUDIENCE);
          const token = await getAccessTokenSilently({
            authorizationParams: {
              audience: import.meta.env.VITE_AUTH0_AUDIENCE,
            }
          });
          
          console.log('✅ Token alındı:', token.substring(0, 50) + '...');
          setAccessToken(token);
          localStorage.setItem('token', token);
          
          // Backend'e login/sync isteği gönder
          await syncUserWithBackend(token);
        } catch (error) {
          console.error('❌ Access token hatası:', error);
          console.error('Hata detayı:', error.message);
          
          // Fallback: audience ile tekrar dene (cache'i zorla yenile)
          if (error.message?.includes('audience') || error.message?.includes('consent') || error.message?.includes('Refresh Token') || error.message?.includes('login_required')) {
            console.log('🔄 Token yenileniyor (ignoreCache)...');
            try {
              const token = await getAccessTokenSilently({
                authorizationParams: {
                  audience: import.meta.env.VITE_AUTH0_AUDIENCE,
                },
                cacheMode: 'off',
              });
              console.log('✅ Token alındı (fallback):', token.substring(0, 50) + '...');
              setAccessToken(token);
              localStorage.setItem('token', token);
              await syncUserWithBackend(token);
            } catch (retryError) {
              console.error('❌ Token alınamadı, yeniden giriş gerekli:', retryError.message);
            }
          }
        }
      }
    };

    if (auth0IsAuthenticated && auth0User && !auth0IsLoading) {
      getToken();
    }
  }, [auth0IsAuthenticated, auth0User, auth0IsLoading, getAccessTokenSilently]);

  // Backend ile kullanıcıyı senkronize et - GET /user
  const syncUserWithBackend = async (token) => {
    if (!import.meta.env.VITE_API_BASE_URL) {
      console.warn('⚠️ API_BASE_URL tanımlanmamış, backend senkronizasyonu atlanıyor');
      return;
    }

    const apiUrl = `${import.meta.env.VITE_API_BASE_URL}/user`;
    console.log('🔍 Backend API isteği gönderiliyor:', apiUrl);
    console.log('🔑 Token:', token ? token.substring(0, 30) + '...' : 'YOK');

    try {
      // GET /user - Kullanıcı profilini backend'den çek
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📡 Backend response status:', response.status);

      if (response.ok) {
        const backendUser = await response.json();
        console.log('✅ Backend kullanıcı profili alındı:', backendUser);
        
        // Backend'den gelen kullanıcı bilgilerini state'e ekle
        setUser(prevUser => ({
          ...prevUser,
          // Backend'den gelen veriler
          id: backendUser.userId,
          dbId: backendUser.userId,
          email: backendUser.email,
          username: backendUser.username || prevUser.username,
          firstName: backendUser.givenName || prevUser.firstName,
          lastName: backendUser.familyName || prevUser.lastName,
          picture: backendUser.picture || prevUser.picture,
          emailVerified: backendUser.emailVerified,
          phoneVerified: backendUser.phoneVerified,
          // User metadata - Yeni format
          phone: backendUser.userMetadata?.phoneNumber,
          position: backendUser.userMetadata?.userTitle,
          location: backendUser.userMetadata?.location,
          department: backendUser.userMetadata?.department,
          bio: backendUser.userMetadata?.aboutMe,
          // Timestamps
          createdAt: backendUser.createdAt,
          updatedAt: backendUser.updatedAt,
          lastLogin: backendUser.lastLogin,
          // Sync durumu
          backendSynced: true,
          lastSynced: new Date().toISOString()
        }));
        
        console.log('✅ Kullanıcı bilgileri backend ile senkronize edildi');
      } else {
        const errorText = await response.text();
        console.warn('⚠️ Backend profil alma başarısız:', response.status, errorText);
      }
    } catch (error) {
      console.warn('⚠️ Backend bağlantısı kurulamadı:', error.message);
      // Backend offline olsa da uygulama çalışmaya devam etsin
    }
  };

  // Error handling
  useEffect(() => {
    if (auth0Error) {
      setError(auth0Error.message);
    } else {
      setError(null);
    }
  }, [auth0Error]);

  // Login function
  const login = async () => {
    setError(null);
    try {
      await loginWithRedirect({
        appState: {
          returnTo: '/dashboard'
        }
      });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAccessToken(null);
    auth0Logout({
      logoutParams: {
        returnTo: window.location.origin + '/login'
      }
    });
  };

  // Update user profile - PATCH /user
  const updateUserProfile = async (userData) => {
    try {
      if (!accessToken) {
        throw new Error('Access token bulunamadı');
      }

      if (!import.meta.env.VITE_API_BASE_URL) {
        // Backend yoksa sadece local state güncelle
        console.warn('⚠️ API_BASE_URL tanımlanmamış, sadece local güncelleme yapılıyor');
        const updatedUser = { ...user, ...userData };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        return updatedUser;
      }

      // Backend'e profil güncelleme isteği - PATCH /user
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/user`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: userData.username,
          email: userData.email,
          givenName: userData.firstName,
          familyName: userData.lastName,
          picture: userData.picture,
          userMetadata: {
            phoneNumber: userData.phone,
            userTitle: userData.position,
            location: userData.location,
            department: userData.department,
            aboutMe: userData.bio
          }
        })
      });

      if (response.ok) {
        const updatedBackendUser = await response.json();
        console.log('✅ Profil backend\'de güncellendi:', updatedBackendUser);
        
        // Backend'den gelen güncel bilgilerle user state'ini güncelle
        const mergedUser = {
          ...user,
          id: updatedBackendUser.userId,
          dbId: updatedBackendUser.userId,
          email: updatedBackendUser.email,
          username: updatedBackendUser.username,
          firstName: updatedBackendUser.givenName,
          lastName: updatedBackendUser.familyName,
          picture: updatedBackendUser.picture,
          phone: updatedBackendUser.userMetadata?.phoneNumber,
          position: updatedBackendUser.userMetadata?.userTitle,
          location: updatedBackendUser.userMetadata?.location,
          department: updatedBackendUser.userMetadata?.department,
          bio: updatedBackendUser.userMetadata?.aboutMe,
          emailVerified: updatedBackendUser.emailVerified,
          phoneVerified: updatedBackendUser.phoneVerified,
          updatedAt: updatedBackendUser.updatedAt,
          backendSynced: true
        };
        
        setUser(mergedUser);
        localStorage.setItem('user', JSON.stringify(mergedUser));
        return mergedUser;
      } else {
        const errorText = await response.text();
        console.error('❌ Profil güncelleme hatası:', response.status, errorText);
        throw new Error('Profil güncellenirken bir hata oluştu');
      }
    } catch (error) {
      console.error('❌ Profil güncelleme hatası:', error);
      setError('Profil güncellenirken bir hata oluştu: ' + error.message);
      throw error;
    }
  };

  // Clear error
  const clearError = () => {
    setError(null);
  };

  const value = {
    // State
    user,
    isAuthenticated: auth0IsAuthenticated,
    isLoading,
    error,
    accessToken,
    
    // Actions
    login,
    logout,
    updateUserProfile,
    clearError,
    
    // Auth0 specific
    getAccessTokenSilently
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};