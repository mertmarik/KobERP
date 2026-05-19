# KobERP Document Service

Spring Boot tabanlı doküman yönetim servisi - Java 17, MinIO ve Auth0 ile.

## Özellikler

- ✅ Doküman yükleme, güncelleme, silme ve görüntüleme
- ✅ MinIO object storage entegrasyonu
- ✅ Auth0 JWT token authentication
- ✅ PostgreSQL veritabanı
- ✅ RESTful API
- ✅ Kullanıcı bazlı doküman yönetimi
- ✅ Kategori ve arama özellikleri

## Teknolojiler

- **Java 17**
- **Spring Boot 3.2.0**
- **Spring Security + OAuth2 (Auth0)**
- **Spring Data JPA**
- **PostgreSQL**
- **MinIO**
- **Lombok**

## Gereksinimler

- Java 17+
- Maven 3.6+
- PostgreSQL 14+
- MinIO Server
- Auth0 hesabı

## Kurulum

### 1. PostgreSQL Veritabanı Oluşturma

```sql
CREATE DATABASE koberp_documents;
```

### 2. MinIO Kurulumu (Docker ile)

```bash
docker run -d \
  -p 9000:9000 \
  -p 9001:9001 \
  --name minio \
  -e "MINIO_ROOT_USER=minioadmin" \
  -e "MINIO_ROOT_PASSWORD=minioadmin" \
  quay.io/minio/minio server /data --console-address ":9001"
```

### 3. Auth0 Yapılandırması

1. Auth0 Dashboard'da yeni bir API oluşturun
2. Issuer URI ve Audience değerlerini not alın
3. `application.yml` dosyasını güncelleyin

### 4. application.yml Yapılandırması

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/koberp_documents
    username: postgres
    password: your_password
  
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://your-domain.auth0.com/
          audiences: your-api-identifier

minio:
  url: http://localhost:9000
  access-key: minioadmin
  secret-key: minioadmin
  bucket-name: koberp-documents
```

### 5. Derleme ve Çalıştırma

```bash
# Bağımlılıkları indirme ve derleme
mvn clean install

# Uygulamayı çalıştırma
mvn spring-boot:run
```

Uygulama `http://localhost:8080` adresinde çalışacaktır.

## API Endpoints

Tüm endpoint'ler Auth0 JWT token ile korunmaktadır.

### Authentication
Her istekte `Authorization` header'ı gereklidir:
```
Authorization: Bearer {your-jwt-token}
```

### Doküman İşlemleri

#### 1. Doküman Yükleme
```http
POST /api/documents/upload
Content-Type: multipart/form-data

file: [binary]
description: "Örnek açıklama"
category: "Fatura"
```

#### 2. Kullanıcının Tüm Dokümanlarını Listeleme
```http
GET /api/documents
```

#### 3. Doküman Detayı
```http
GET /api/documents/{id}
```

#### 4. Doküman İndirme
```http
GET /api/documents/{id}/download
```

#### 5. Doküman Güncelleme
```http
PUT /api/documents/{id}
Content-Type: application/json

{
  "fileName": "Yeni dosya adı",
  "description": "Güncel açıklama",
  "category": "Yeni kategori"
}
```

#### 6. Doküman Silme
```http
DELETE /api/documents/{id}
```

#### 7. Doküman Arama
```http
GET /api/documents/search?q=arama_kelimesi
```

#### 8. Kategoriye Göre Listeleme
```http
GET /api/documents/category/{category}
```

### Health Check
```http
GET /api/health
```

## Response Formatı

Tüm API yanıtları aşağıdaki formatta döner:

```json
{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "id": 1,
    "fileName": "document.pdf",
    "originalFileName": "document.pdf",
    "fileType": "application/pdf",
    "fileSize": 1024,
    "uploadedBy": "auth0|123456",
    "description": "Örnek açıklama",
    "category": "Fatura",
    "uploadedAt": "2025-11-21T10:30:00",
    "updatedAt": "2025-11-21T10:30:00",
    "downloadUrl": "https://..."
  },
  "error": null
}
```

## Veritabanı Şeması

### documents tablosu

| Alan | Tip | Açıklama |
|------|-----|----------|
| id | BIGINT | Primary Key |
| file_name | VARCHAR | Dosya adı |
| original_file_name | VARCHAR | Orijinal dosya adı |
| file_type | VARCHAR | MIME type |
| file_size | BIGINT | Dosya boyutu (byte) |
| minio_object_name | VARCHAR | MinIO'daki nesne adı |
| minio_bucket_name | VARCHAR | MinIO bucket adı |
| uploaded_by | VARCHAR | Auth0 user ID |
| description | VARCHAR(500) | Açıklama |
| category | VARCHAR(100) | Kategori |
| uploaded_at | TIMESTAMP | Yüklenme zamanı |
| updated_at | TIMESTAMP | Güncellenme zamanı |
| is_active | BOOLEAN | Aktif mi? |

## Güvenlik

- Auth0 JWT token doğrulaması
- Kullanıcı bazlı erişim kontrolü (her kullanıcı sadece kendi dokümanlarını görebilir)
- CORS yapılandırması
- Stateless session yönetimi

## Test

```bash
mvn test
```

## Docker ile Çalıştırma

```bash
# Docker image oluşturma
docker build -t koberp-document-service .

# Container çalıştırma
docker run -p 8080:8080 koberp-document-service
```

## Geliştirme

Proje yapısı:

```
src/main/java/com/koberp/document/
├── config/          # Yapılandırma sınıfları
├── controller/      # REST Controller'lar
├── dto/            # Data Transfer Objects
├── entity/         # JPA Entity'ler
├── exception/      # Custom Exception'lar
├── repository/     # Spring Data Repository'ler
├── service/        # Business Logic
└── util/           # Yardımcı sınıflar
```

## Lisans

MIT
