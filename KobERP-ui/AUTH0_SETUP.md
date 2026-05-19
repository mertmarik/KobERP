# Auth0 Setup Guide

Bu rehber, KobERP uygulamasında Auth0 entegrasyonunu yapılandırmanız için gerekli adımları içerir.

## 🔧 Auth0 Dashboard Setup

### 1. Auth0 Hesabı Oluşturun
- [Auth0](https://auth0.com) sitesinde ücretsiz hesap oluşturun
- Tenant (kiracı) adınızı belirleyin (örn: `koberp-dev`)

### 2. Application Oluşturun
1. Auth0 Dashboard'da **Applications** > **Create Application**
2. Application adı: `KobERP React App`
3. Application type: **Single Page Applications (SPA)** seçin
4. **Create** butonuna tıklayın

### 3. Application Settings
**Settings** sekmesinde aşağıdaki alanları doldurun:

#### Allowed Callback URLs
```
http://localhost:5173,
http://localhost:5173/dashboard,
https://yourdomain.com,
https://yourdomain.com/dashboard
```

#### Allowed Logout URLs
```
http://localhost:5173/login,
https://yourdomain.com/login
```

#### Allowed Web Origins
```
http://localhost:5173,
https://yourdomain.com
```

#### Allowed Origins (CORS)
```
http://localhost:5173,
https://yourdomain.com
```

### 4. API Oluşturun (İsteğe Bağlı)
Backend API'niz varsa:
1. **APIs** > **Create API**
2. Name: `KobERP API`
3. Identifier: `https://api.koberp.com`
4. Signing Algorithm: `RS256`

## 📝 Environment Configuration

`.env` dosyanızı aşağıdaki bilgilerle güncelleyin:

```env
# Auth0 Configuration
VITE_AUTH0_DOMAIN=your-tenant.auth0.com
VITE_AUTH0_CLIENT_ID=your-application-client-id
VITE_AUTH0_REDIRECT_URI=http://localhost:5173
VITE_AUTH0_AUDIENCE=https://api.koberp.com

# API Configuration
VITE_API_BASE_URL=http://localhost:8080/api
```

### Bilgileri Auth0'dan Alma:
1. **Domain**: Auth0 Dashboard > Applications > Settings > Domain
2. **Client ID**: Auth0 Dashboard > Applications > Settings > Client ID
3. **Audience**: Auth0 Dashboard > APIs > Your API > Identifier

## 🎨 Customization (İsteğe Bağlı)

### Login/Signup Ekranını Özelleştirme
1. Auth0 Dashboard > **Branding** > **Universal Login**
2. **Customize Login Page** toggle'ını açın
3. HTML/CSS ile özelleştirin
4. Logo ve renkleri ayarlayın

### User Metadata
Kullanıcı profil bilgilerini genişletmek için:
1. Auth0 Dashboard > **Actions** > **Flows** > **Login**
2. Custom Action oluşturun:

```javascript
exports.onExecutePostLogin = async (event, api) => {
  const namespace = 'https://koberp.com';
  
  if (event.authorization) {
    // Custom claims ekle
    api.idToken.setCustomClaim(`${namespace}/roles`, event.user.app_metadata?.roles || ['USER']);
    api.idToken.setCustomClaim(`${namespace}/department`, event.user.app_metadata?.department || 'Genel');
    api.idToken.setCustomClaim(`${namespace}/position`, event.user.app_metadata?.position || 'Kullanıcı');
  }
};
```

## 🚀 Test Etme

1. Uygulamanızı başlatın: `npm run dev`
2. `http://localhost:5173` adresine gidin
3. **Auth0 ile Güvenli Giriş** butonuna tıklayın
4. Auth0 login ekranı açılacak
5. Yeni hesap oluşturun veya mevcut hesapla giriş yapın

## 🔒 Güvenlik Best Practices

1. **Production** ortamında HTTPS kullanın
2. **Allowed URLs**'leri production domain'lerinizle güncelleyin
3. **Environment variables**'ları güvenli tutun
4. **Rate limiting** ve **brute force protection** aktif edin
5. **Multi-factor authentication** etkinleştirin

## 🐛 Troubleshooting

### Yaygın Hatalar:

#### 1. "Callback URL Mismatch"
- Auth0 Dashboard'da **Allowed Callback URLs**'yi kontrol edin
- URL'lerin tam olarak eşleştiğinden emin olun

#### 2. "Origin Not Allowed"
- **Allowed Web Origins** ayarlarını kontrol edin
- CORS hatası alıyorsanız **Allowed Origins**'i kontrol edin

#### 3. "Invalid Audience"
- API kullanıyorsanız **audience** parametresinin doğru olduğundan emin olun
- API kullanmıyorsanız `VITE_AUTH0_AUDIENCE` değişkenini kaldırın

## 📞 Destek

Auth0 ile ilgili sorunlar için:
- [Auth0 Community](https://community.auth0.com)
- [Auth0 Documentation](https://auth0.com/docs)
- [Auth0 Support](https://support.auth0.com)

## 🎯 Üretim Ortamı

Production'a geçerken:
1. `.env.production` dosyası oluşturun
2. Production domain'lerini Auth0'a ekleyin
3. HTTPS sertifikalarını yapılandırın
4. CDN ve caching stratejilerini planlayın