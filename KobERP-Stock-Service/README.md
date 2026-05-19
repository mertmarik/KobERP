# KobERP Stock Service

Spring Boot tabanlı stok yönetim servisi. PostgreSQL ve Auth0 entegrasyonu ile geliştirilmiştir.

## Özellikler

- ✅ Stok ekleme, güncelleme, silme (soft delete)
- ✅ Stok artırma ve azaltma
- ✅ Stok sorgulama (ID, isim, barkod)
- ✅ Düşük ve fazla stok uyarıları
- ✅ Auth0 ile JWT tabanlı kimlik doğrulama
- ✅ PostgreSQL veritabanı entegrasyonu
- ✅ RESTful API tasarımı

## Teknolojiler

- Java 17
- Spring Boot 3.2.0
- Spring Security + OAuth2 Resource Server
- Spring Data JPA
- PostgreSQL
- Lombok
- Maven

## Veritabanı Yapısı

Veritabanı: `koberpDB`
Şema: `erp`
Tablo: `stock_items`

## Kurulum

### Gereksinimler

- Java 17+
- Maven 3.6+
- PostgreSQL 12+
- Auth0 hesabı

### Adımlar

1. Projeyi klonlayın:
```bash
git clone <repository-url>
cd KobERP-Stock-Service
```

2. PostgreSQL veritabanını oluşturun:
```sql
CREATE DATABASE koberpDB;
CREATE SCHEMA erp;
```

3. `application.properties` dosyasını yapılandırın:
```properties
# Veritabanı bağlantı bilgilerinizi güncelleyin
spring.datasource.url=jdbc:postgresql://localhost:5432/koberpDB?currentSchema=erp
spring.datasource.username=YOUR_USERNAME
spring.datasource.password=YOUR_PASSWORD

# Auth0 bilgilerinizi güncelleyin
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://YOUR_TENANT.auth0.com/
spring.security.oauth2.resourceserver.jwt.audiences=YOUR_API_IDENTIFIER
```

4. Maven ile projeyi derleyin:
```bash
mvn clean install
```

5. Uygulamayı çalıştırın:
```bash
mvn spring-boot:run
```

Uygulama `http://localhost:8080/api` adresinde çalışmaya başlayacaktır.

## API Endpoints

### Stok İşlemleri

| Method | Endpoint | Açıklama | Yetki |
|--------|----------|----------|-------|
| GET | `/stock-items` | Tüm aktif stokları listele | read:stock |
| GET | `/stock-items/{id}` | ID ile stok getir | read:stock |
| POST | `/stock-items` | Yeni stok ekle | write:stock |
| PUT | `/stock-items/{id}` | Stok güncelle | write:stock |
| DELETE | `/stock-items/{id}` | Stok sil (soft delete) | delete:stock |
| PATCH | `/stock-items/{id}/increase` | Stok artır | write:stock |
| PATCH | `/stock-items/{id}/decrease` | Stok azalt | write:stock |
| GET | `/stock-items/search?name=xxx` | İsme göre ara | read:stock |
| GET | `/stock-items/low-stock` | Düşük stokları listele | read:stock |
| GET | `/stock-items/over-stock` | Fazla stokları listele | read:stock |

### Örnek İstekler

#### Yeni Stok Ekleme
```bash
POST /api/stock-items
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "Laptop Dell XPS 15",
  "quantity": 50,
  "unit": "adet",
  "unitPrice": 25000.00,
  "type": "Elektronik",
  "supplier": "Dell Türkiye",
  "minStockLevel": 10,
  "maxStockLevel": 100,
  "barcode": "1234567890123",
  "description": "15 inç, Intel i7, 16GB RAM",
  "location": "Depo A - Raf 5",
  "isActive": true
}
```

#### Stok Artırma
```bash
PATCH /api/stock-items/1/increase
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "quantity": 20
}
```

#### Stok Azaltma
```bash
PATCH /api/stock-items/1/decrease
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "quantity": 10
}
```

## Auth0 Yapılandırması

1. Auth0 Dashboard'da yeni bir API oluşturun
2. Identifier: `https://koberp-api` (veya istediğiniz değer)
3. Permissions (Scopes) ekleyin:
   - `read:stock`
   - `write:stock`
   - `delete:stock`
4. Uygulamanızı bu API'ye bağlayın

## Güvenlik

- Tüm endpoint'ler Auth0 JWT token ile korunmaktadır
- Method-level security ile yetki kontrolü yapılır
- CORS ayarları yapılandırılmıştır
- Session kullanılmaz (Stateless)

## Hata Yönetimi

API, aşağıdaki HTTP durum kodlarını döner:
- `200 OK` - Başarılı işlem
- `201 Created` - Yeni kayıt oluşturuldu
- `204 No Content` - Silme işlemi başarılı
- `400 Bad Request` - Geçersiz veri
- `401 Unauthorized` - Kimlik doğrulama hatası
- `403 Forbidden` - Yetki hatası
- `404 Not Found` - Kayıt bulunamadı
- `500 Internal Server Error` - Sunucu hatası

## Geliştirme

```bash
# Testleri çalıştırma
mvn test

# Paketi oluşturma
mvn package

# Dev modunda çalıştırma (hot reload)
mvn spring-boot:run
```

## Lisans

Bu proje KobERP için geliştirilmiştir.
