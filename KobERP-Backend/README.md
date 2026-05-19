# Mizan User Service

Spring Boot tabanlı kullanıcı yönetim servisi. Auth0 entegrasyonu ile kimlik doğrulama ve kullanıcı profili yönetimi sağlar.

## 🚀 Özellikler

- **Auth0 Entegrasyonu**: OAuth2/JWT tabanlı kimlik doğrulama
- **User Profile Yönetimi**: Kullanıcı profil bilgilerini görüntüleme ve güncelleme
- **RESTful API**: CRUD operasyonları için REST API endpoint'leri
- **Swagger Dokümantasyonu**: OpenAPI 3.0 ile API dokümantasyonu
- **Reactive Programming**: WebFlux ve Reactor ile asenkron işlemler
- **Exception Handling**: Merkezi hata yönetimi
- **Security**: JWT doğrulama ve role-based access control
- **Docker Support**: Docker ve Docker Compose desteği

## 📋 Gereksinimler

- Java 17+
- Maven 3.9+
- Auth0 Hesabı
- Docker (opsiyonel)

## 🛠️ Kurulum

### 1. Projeyi Klonlayın

```bash
git clone <repository-url>
cd mizan-user-service
```

### 2. Auth0 Yapılandırması

Auth0 Dashboard'dan aşağıdaki bilgileri alın:

- Domain
- Client ID
- Client Secret
- API Audience
- Management API Audience

### 3. Environment Variables

`src/main/resources/application.properties` dosyasını düzenleyin veya environment variables kullanın:

```properties
AUTH0_DOMAIN=your-tenant.auth0.com
AUTH0_AUDIENCE=https://your-api-identifier
AUTH0_CLIENT_ID=your-client-id
AUTH0_CLIENT_SECRET=your-client-secret
AUTH0_MANAGEMENT_AUDIENCE=https://your-tenant.auth0.com/api/v2/
```

### 4. Uygulamayı Çalıştırın

#### Maven ile:

```bash
./mvnw spring-boot:run
```

#### Docker ile:

```bash
docker-compose up -d
```

## 📚 API Endpoints

### User Profile

| Method | Endpoint | Açıklama | Auth |
|--------|----------|----------|------|
| GET | `/api/v1/users/me` | Mevcut kullanıcının profilini getir | Required |
| PATCH | `/api/v1/users/me` | Mevcut kullanıcının profilini güncelle | Required |
| GET | `/api/v1/users/{userId}` | Belirli kullanıcının profilini getir | Required + Scope |
| PATCH | `/api/v1/users/{userId}` | Belirli kullanıcının profilini güncelle | Required + Scope |

### Swagger UI

Uygulama çalıştıktan sonra aşağıdaki URL'den API dokümantasyonuna erişebilirsiniz:

```
http://localhost:8080/swagger-ui.html
```

## 🏗️ Proje Yapısı

```
src/
├── main/
│   ├── java/
│   │   └── com/mizan/
│   │       ├── MizanApplication.java
│   │       │
│   │       ├── common/
│   │       │   ├── config/          # Yapılandırma sınıfları
│   │       │   ├── exception/       # Exception handler'lar
│   │       │   └── util/            # Utility sınıfları
│   │       │
│   │       └── user/
│   │           ├── client/          # Auth0 client
│   │           ├── controller/      # REST controllers
│   │           ├── dto/             # Data Transfer Objects
│   │           ├── mapper/          # DTO mappers
│   │           └── service/         # Business logic
│   │
│   └── resources/
│       └── application.properties
│
└── test/
    └── java/
```

## 🔑 Auth0 Scopes

Servis aşağıdaki scope'ları kullanır:

- `read:users` - Kullanıcı bilgilerini okuma
- `update:users` - Kullanıcı bilgilerini güncelleme

## 🧪 Test

```bash
./mvnw test
```

## 📦 Build

```bash
./mvnw clean package
```

## 🐳 Docker

### Image Build

```bash
docker build -t mizan-user-service:latest .
```

### Container Çalıştırma

```bash
docker run -p 8080:8080 \
  -e AUTH0_DOMAIN=your-tenant.auth0.com \
  -e AUTH0_AUDIENCE=your-audience \
  -e AUTH0_CLIENT_ID=your-client-id \
  -e AUTH0_CLIENT_SECRET=your-client-secret \
  mizan-user-service:latest
```

## 🔧 Yapılandırma

### CORS

CORS ayarları `CorsConfig.java` dosyasında yapılandırılabilir:

```java
configuration.setAllowedOrigins(Arrays.asList("http://localhost:3000"));
```

### Security

Security ayarları `SecurityConfig.java` dosyasında yapılandırılabilir.

### Cache

Auth0 Management API token'ı cache'lenir. Cache ayarları `application.properties` dosyasında yapılandırılabilir.

## 📝 Lisans

Bu proje Apache 2.0 lisansı altında lisanslanmıştır.

## 👥 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Değişikliklerinizi commit edin (`git commit -m 'Add some amazing feature'`)
4. Branch'inizi push edin (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📧 İletişim

Sorularınız için: support@mizan.com

## 🙏 Teşekkürler

- Spring Boot
- Auth0
- Swagger/OpenAPI
