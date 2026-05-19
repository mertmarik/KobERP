# KobERP — KOBİ'ler için Kurumsal Kaynak Planlama Sistemi

> **Modern, mikroservis tabanlı, yapay zeka destekli ERP platformu**  
> Küçük ve Orta Büyüklükteki İşletmelere (KOBİ) yönelik geliştirilmiş kapsamlı bir yönetim sistemi.

---

## İçindekiler

1. [Proje Hakkında](#proje-hakkında)
2. [Kime Hitap Ediyor](#kime-hitap-ediyor)
3. [Sistem Özellikleri ve Modüller](#sistem-özellikleri-ve-modüller)
4. [Mimari](#mimari)
5. [Kullanılan Teknolojiler](#kullanılan-teknolojiler)
6. [Servisler ve Port Haritası](#servisler-ve-port-haritası)
7. [Kimlik Doğrulama ve Yetkilendirme](#kimlik-doğrulama-ve-yetkilendirme)
8. [Veritabanı Yapısı](#veritabanı-yapısı)
9. [Dosya Depolama](#dosya-depolama)
10. [Yapay Zeka Özellikleri](#yapay-zeka-özellikleri)
11. [Mobil Uygulama](#mobil-uygulama)
12. [Kurulum ve Çalıştırma](#kurulum-ve-çalıştırma)
13. [API Dokümantasyonu](#api-dokümantasyonu)
14. [Kullanıcı Rolleri](#kullanıcı-rolleri)

---

## Proje Hakkında

**KobERP**, küçük ve orta büyüklükteki işletmelerin tüm iş süreçlerini tek bir platformdan yönetebilmesini sağlayan modern bir ERP (Kurumsal Kaynak Planlama) sistemidir.

Geleneksel ERP sistemlerinin karmaşıklığı ve yüksek maliyeti KOBİ'lerin önünde ciddi bir engel oluştururken, KobERP bu sorunları çözmek amacıyla **mikroservis mimarisi** kullanılarak inşa edilmiştir. Her iş birimi bağımsız bir servis olarak çalışır; bu sayede ihtiyaç duyulan modüller ayrı ayrı devreye alınabilir ve ölçeklendirilebilir.

Sistem; stok yönetiminden insan kaynaklarına, satıştan finansa, üretimden saha hizmetlerine kadar geniş bir yelpazede KOBİ'lerin ihtiyaç duyduğu tüm işlevleri kapsar.

---

## Kime Hitap Ediyor

KobERP, aşağıdaki profildeki işletmeler için tasarlanmıştır:

| Hedef Kitle | Açıklama |
|---|---|
| **KOBİ'ler (10–250 çalışan)** | Çok sistemle uğraşmak yerine tek platformdan yönetmek isteyen orta ölçekli işletmeler |
| **Üretim Firmaları** | Üretim emirleri, BOM (Malzeme Listesi), MRP planlama ve maliyet takibi yapanlar |
| **Ticaret Şirketleri** | Stok, satış, satın alma ve tedarikçi yönetimine ihtiyaç duyanlar |
| **Hizmet Sektörü** | Proje takibi, çalışan yönetimi ve saha hizmeti sunanlar |
| **İnsan Kaynakları Ekipleri** | İşe alım süreci, iş ilanları, çalışan izin ve bordro takibi yapanlar |
| **Muhasebe / Finans Ekipleri** | Gelir-gider analizi, harcama onayları ve finansal raporlara ihtiyaç duyanlar |

---

## Sistem Özellikleri ve Modüller

### 👤 Kullanıcı Yönetimi
- Auth0 tabanlı kimlik doğrulama
- Rol bazlı erişim kontrolü (RBAC)
- Şirket bazlı kullanıcı izolasyonu (`companyId` ile çoklu şirket desteği)
- Kullanıcı profil yönetimi

### 📦 Stok Yönetimi
- Stok kalemleri oluşturma ve güncelleme
- Stok hareket takibi (giriş / çıkış / sayım / üretim)
- Barkod / QR kod ile stok okuma (mobil)
- Stok uyarıları ve minimum seviye takibi
- Flyway ile veritabanı migrasyon desteği

### 💼 Satış Yönetimi
- Müşteri yönetimi
- Satış siparişleri ve teklifler
- Satış faturası oluşturma
- Müşteri bazlı satış analizi
- Stok servisi ile otomatik stok düşümü

### 🛒 Satın Alma Yönetimi
- Tedarikçi yönetimi
- Satın alma talebi oluşturma ve onay akışı (Taslak → Onay Bekliyor → Onaylandı/Reddedildi)
- Satın alma siparişi (PO) yönetimi
- Satın alma faturası eşleştirme
- Üretim ve MRP sistemiyle entegrasyon (otomatik satın alma talebi)

### 💰 Finans ve Muhasebe
- Gelir-gider dashboard'u
- Aylık kar/zarar analizi
- Satış, masraf, maaş ve alım verilerini birleştiren finansal özet
- Tedarikçi harcama analizi
- Harcama raporlarıyla entegrasyon

### 👥 İnsan Kaynakları
- Çalışan profili ve özlük yönetimi
- İzin talebi ve onay akışları
- Departman yönetimi
- Maaş bilgisi takibi

### 📋 İşe Alım
- İş ilanı yayınlama
- Başvuru takibi ve aday yönetimi
- CV yükleme ve AI destekli CV analizi
- İşe alınan adayın otomatik olarak çalışan kaydına dönüştürülmesi

### 🏭 Üretim Yönetimi
- Üretim emri oluşturma ve takibi
- BOM (Bill of Materials — Malzeme Listesi) yönetimi
- İş merkezi (Work Center) yönetimi
- MRP (Malzeme İhtiyaç Planlaması) analizi
- Üretim maliyeti hesaplama
- Stok ve satın alma servisleriyle tam entegrasyon

### 🔧 Saha Hizmetleri
- Servis talebi (ticket) oluşturma ve takibi
- Teknisyen atama ve iş dağılımı
- Garanti kontrolü (satış servisiyle entegrasyon)
- Yedek parça stok kontrolü (stok servisiyle entegrasyon)
- AI destekli bilet sınıflandırma

### 💳 Harcama Yönetimi
- Çalışan harcama raporu oluşturma
- Yönetici onay akışları
- Bütçe takibi ve uyarılar
- Finans servisiyle entegrasyon

### 📁 Proje Yönetimi
- Proje oluşturma ve izleme
- Milestone ve görev yönetimi
- Zaman takibi (timesheet)
- Ekip üyesi atama (çalışan servisiyle entegrasyon)
- AI destekli aktivite raporu özetleme

### 🚗 Araç Filosu Yönetimi
- Araç kaydı ve takibi
- Bakım planlaması
- Araç gider takibi

### ✅ Kalite Yönetimi
- Kalite kontrol süreçleri
- Kalite kontrol raporları

### 📄 Belge Yönetimi
- Merkezi dosya depolama (MinIO S3 uyumlu)
- Belge yükleme, indirme ve listeleme
- AI destekli OCR belge analizi (fatura, sözleşme vb.)

### 🤖 Yapay Zeka Modülü
- OCR ile belgelerden otomatik veri çıkarma
- CV analizi ve aday değerlendirme
- Servis talebi otomatik sınıflandırma
- Aktivite raporlarını özetleme
- Google Gemini ve Ollama (Qwen3) desteği

---

## Mimari

KobERP, **mikroservis mimarisi** üzerine inşa edilmiştir. Her servis bağımsız olarak geliştirilir, dağıtılır ve ölçeklendirilir.

```
                          ┌─────────────────┐
                          │   KobERP-UI     │  React + Vite (Port 5173)
                          │  (Web Arayüzü)  │
                          └────────┬────────┘
                                   │
                          ┌────────▼────────┐
                          │  KobERP-Mobile  │  Flutter (iOS / Android)
                          └────────┬────────┘
                                   │
                          ┌────────▼────────┐
                          │  API Gateway    │  Spring Cloud Gateway (Port 8000)
                          │  (Tek Giriş     │  JWT Doğrulama, Rota Yönlendirme
                          │   Noktası)      │
                          └────────┬────────┘
                                   │
          ┌────────────────────────┼────────────────────────┐
          │                        │                        │
   ┌──────▼──────┐         ┌──────▼──────┐         ┌──────▼──────┐
   │ User Svc    │         │ Stock Svc   │         │ Sales Svc   │
   │ :8080       │         │ :8082       │         │ :8086       │
   └─────────────┘         └─────────────┘         └─────────────┘
          │                                                │
   ┌──────▼──────┐         ┌─────────────┐         ┌──────▼──────┐
   │ Document Svc│         │ Employee Svc│         │ Purchase Svc│
   │ :8081       │         │ :8083       │         │ :8087       │
   └─────────────┘         └─────────────┘         └─────────────┘
                                                           │
   ┌─────────────┐         ┌─────────────┐         ┌──────▼──────┐
   │ Finance Svc │         │ Production  │         │ FieldService│
   │ :8088       │         │ Svc :8089   │         │ :8090       │
   └─────────────┘         └─────────────┘         └─────────────┘

   ┌─────────────┐         ┌─────────────┐         ┌─────────────┐
   │ Expense Svc │         │ Project Svc │         │ AI Service  │
   │ :8091       │         │ :8092       │         │ :8004       │
   └─────────────┘         └─────────────┘         └─────────────┘

          ┌─────────────────────────────────────┐
          │           Auth0 (Kimlik Doğrulama)  │
          │   JWT Token Yönetimi + RBAC          │
          └─────────────────────────────────────┘

          ┌─────────────────────────────────────┐
          │      PostgreSQL (Paylaşımlı DB)      │
          │   Schema-per-service izolasyonu       │
          └─────────────────────────────────────┘

          ┌─────────────────────────────────────┐
          │      MinIO (Nesne Depolama)          │
          │   S3 uyumlu dosya yönetimi            │
          └─────────────────────────────────────┘
```

### Servisler Arası Haberleşme

- **Senkron (HTTP/REST):** `RestTemplate` ve `WebClient` ile servisler arası doğrudan çağrı
- **Veritabanı Paylaşımı:** Aynı PostgreSQL instance üzerinde schema izolasyonu
- **Mesaj Kuyruğu:** Henüz kullanılmıyor (gelecek geliştirme)

---

## Kullanılan Teknolojiler

### ⚙️ Backend (Mikroservisler)

| Teknoloji | Versiyon | Kullanım Amacı |
|---|---|---|
| **Java** | 17 | Tüm Spring Boot servisleri |
| **Spring Boot** | 3.2.0 | Web framework, REST API |
| **Spring Cloud Gateway** | 2023.0.0 | API Gateway, yönlendirme |
| **Spring Security** | 6.x | Güvenlik katmanı |
| **Spring Data JPA / Hibernate** | 3.x | ORM, veritabanı işlemleri |
| **Spring WebFlux / WebClient** | 3.x | Reaktif HTTP istemci |
| **Spring Boot Actuator** | 3.x | Sağlık kontrolü ve metrikler |
| **Spring Boot Validation** | 3.x | Request doğrulama (`@Valid`) |
| **OAuth2 Resource Server** | 3.x | JWT token doğrulama |
| **Lombok** | Latest | Boilerplate kod azaltma |
| **SpringDoc OpenAPI** | 2.3.0 | Swagger UI / API dokümantasyonu |
| **Flyway** | Latest | Veritabanı migrasyon yönetimi |
| **Maven** | 3.x | Bağımlılık yönetimi ve derleme |

### 🔐 Kimlik Doğrulama

| Teknoloji | Kullanım Amacı |
|---|---|
| **Auth0** | Kimlik sağlayıcı (Identity Provider) |
| **JWT (JSON Web Token)** | Stateless token tabanlı kimlik doğrulama |
| **Auth0 Management API** | Kullanıcı ve rol yönetimi |
| **Auth0 Actions** | Post-login JWT claim ekleme (companyId, roles) |
| **RBAC (Role-Based Access Control)** | Rol bazlı yetkilendirme |

### 🗄️ Veritabanı ve Depolama

| Teknoloji | Kullanım Amacı |
|---|---|
| **PostgreSQL** | Ana ilişkisel veritabanı |
| **MinIO** | S3 uyumlu nesne depolama (dosya, CV, belge) |
| **Hive** | Flutter mobil uygulamasında yerel önbellekleme |

### 🌐 Frontend (Web)

| Teknoloji | Versiyon | Kullanım Amacı |
|---|---|---|
| **React** | 19.1.1 | UI framework |
| **Vite** | 7.x | Geliştirme sunucusu ve bundler |
| **Tailwind CSS** | 4.x | Utility-first CSS framework |
| **React Router DOM** | 7.x | SPA yönlendirme |
| **Axios** | 1.x | HTTP istemci |
| **Auth0 React SDK** | 2.x | Frontend kimlik doğrulama |
| **Lucide React** | Latest | İkon kütüphanesi |
| **React Markdown** | 10.x | Markdown render (AI chatbot) |
| **Nginx** | Latest | Statik dosya sunumu (production) |
| **ESLint** | 9.x | Kod kalite kontrolü |
| **PostCSS / Autoprefixer** | Latest | CSS işleme |

### 📱 Mobil (Flutter)

| Teknoloji | Versiyon | Kullanım Amacı |
|---|---|---|
| **Flutter** | SDK 3.8.1 | Cross-platform mobil framework (iOS & Android) |
| **Dart** | 3.x | Programlama dili |
| **flutter_riverpod** | 2.6.1 | State yönetimi |
| **go_router** | 14.8.1 | Navigasyon ve deep link |
| **Dio** | 5.x | HTTP istemci |
| **auth0_flutter** | 1.5.0 | Mobil kimlik doğrulama |
| **flutter_secure_storage** | 9.x | Güvenli yerel depolama (token) |
| **Hive + Hive Flutter** | 2.x | Yerel veritabanı (offline cache) |
| **fl_chart** | 0.70.2 | Grafik ve chart bileşenleri |
| **mobile_scanner** | 5.x | Barkod / QR kod okuyucu |
| **image_picker** | 1.x | Kamera ve galeri erişimi |
| **file_picker** | 8.x | Dosya seçici |
| **shimmer** | 3.x | Yükleme animasyonları |
| **cached_network_image** | 3.x | Ağ görüntüsü önbellekleme |
| **connectivity_plus** | 6.x | Ağ bağlantı durumu |
| **permission_handler** | 11.x | İzin yönetimi |
| **url_launcher** | 6.x | Harici URL açma (haritalar) |
| **intl** | 0.20.2 | Tarih/para birimi biçimlendirme |

### 🤖 Yapay Zeka Servisi (Python)

| Teknoloji | Versiyon | Kullanım Amacı |
|---|---|---|
| **Python** | 3.9+ | AI servis dili |
| **FastAPI** | 0.109.0 | Modern Python web framework |
| **Uvicorn** | 0.27.0 | ASGI sunucu |
| **Pydantic** | 2.5.3 | Veri doğrulama ve şema |
| **Tesseract OCR** | Latest | Görüntüden metin çıkarma (OCR) |
| **pytesseract** | 0.3.10 | Python Tesseract arayüzü |
| **Pillow** | 10.x | Görüntü işleme |
| **Ollama + Qwen3** | Latest | Yerel LLM ile belge analizi |
| **Google Generative AI** | 0.7.2 | Gemini API entegrasyonu |
| **SQLAlchemy** | 2.0.25 | ORM (Python tarafı) |
| **asyncpg** | 0.29.0 | Async PostgreSQL sürücüsü |
| **PyJWT** | 2.8.0 | JWT doğrulama |
| **python-jose** | 3.3.0 | JOSE (JSON Object Signing) |
| **PyPDF2** | 3.0.1 | PDF okuma |
| **httpx** | 0.25.x | Async HTTP istemci |

### 🐳 DevOps ve Altyapı

| Teknoloji | Kullanım Amacı |
|---|---|
| **Docker** | Konteynerleştirme |
| **Docker Compose** | Çok servisli orkestrasyon |
| **Nginx** | Ters proxy ve statik dosya sunumu |

---

## Servisler ve Port Haritası

| Servis | Port | Açıklama |
|---|---|---|
| **KobERP-Gateway** | 8000 | API Gateway — tek giriş noktası |
| **KobERP-UI** | 5173 | Web arayüzü (React) |
| **KobERP-Backend** (User Service) | 8080 | Kullanıcı yönetimi, Auth0 entegrasyonu |
| **KobERP-Document-Service** | 8081 | Belge ve dosya yönetimi (MinIO) |
| **KobERP-Stock-Service** | 8082 | Stok ve envanter yönetimi |
| **KobERP-Employee-Service** | 8083 | İnsan kaynakları, çalışan yönetimi |
| **KobERP-JobPost-Service** | 8085 | İşe alım, iş ilanları ve başvurular |
| **KobERP-Sales-Service** | 8086 | Satış ve müşteri yönetimi |
| **KobERP-Purchase-Service** | 8087 | Satın alma ve tedarikçi yönetimi |
| **KobERP-Finance-Service** | 8088 | Finansal dashboard ve raporlama |
| **KobERP-Production-Service** | 8089 | Üretim, BOM ve MRP yönetimi |
| **KobERP-FieldService** | 8090 | Saha hizmetleri ve teknik servis |
| **KobERP-Expense-Service** | 8091 | Harcama raporları ve bütçe yönetimi |
| **KobERP-Project-Service** | 8092 | Proje ve görev yönetimi |
| **KobERP-Fleet-Service** | — | Araç filosu yönetimi |
| **KobERP-Quality-Service** | — | Kalite kontrol yönetimi |
| **KobERP-AI** | 8004 | AI servisi (OCR, CV analizi, LLM) |

---

## Kimlik Doğrulama ve Yetkilendirme

KobERP, endüstri standardı **Auth0** platformunu kullanır.

**Akış:**
1. Kullanıcı Auth0 ile giriş yapar (web/mobil)
2. Auth0 JWT access token üretir
3. Token içinde `companyId` ve `roles` claim'leri bulunur (Auth0 Action ile eklenir)
4. Tüm API istekleri `Authorization: Bearer <token>` header'ı ile gönderilir
5. API Gateway tokeni doğrular ve ilgili servise yönlendirir
6. Her servis token'dan kullanıcı bilgisini çıkarır (`@AuthenticationPrincipal Jwt`)

**JWT Claims:**
```json
{
  "sub": "auth0|...",
  "https://koberp.com/companyId": 1,
  "https://koberp.com/roles": ["SATIS_YONETICISI"],
  "aud": "koberp-api",
  "iss": "https://dev-xxxx.us.auth0.com/"
}
```

---

## Veritabanı Yapısı

Tüm servisler **tek bir PostgreSQL instance** kullanır ancak her servis kendi şemasına (`schema`) sahiptir:

| Şema | Servis |
|---|---|
| `public` / varsayılan | User Service |
| `document` | Document Service |
| `stock` | Stock Service |
| `employee` | Employee Service |
| `jobpost` | JobPost Service |
| `sales` | Sales Service |
| `erp` (purchase) | Purchase Service |
| `finance` | Finance Service |
| `production` | Production Service |
| `field_service` | Field Service |
| `expense` | Expense Service |
| `project` | Project Service |

> **Schema izolasyonu:** Her servis yalnızca kendi şemasına yazar. Çapraz okumalar kontrollü biçimde yapılabilir.

---

## Dosya Depolama

**MinIO** S3 uyumlu nesne depolama kullanılmaktadır:

- Çalışan fotoğrafları ve CV dosyaları
- Satın alma ve satış belgeleri
- Üretim teknik çizimleri
- Harcama makbuzları
- Genel şirket dökümanları

---

## Yapay Zeka Özellikleri

KobERP'nin AI modülü (`KobERP-AI`, Port 8004) aşağıdaki akıllı özellikleri sunar:

| Özellik | Teknoloji | Açıklama |
|---|---|---|
| **OCR Belge Analizi** | Tesseract OCR + Qwen3/Gemini | Fatura, makbuz ve sözleşmelerden otomatik veri çıkarma |
| **CV Analizi** | LLM (Qwen3 / Gemini) | İş ilanına göre adayın uygunluk değerlendirmesi |
| **Bilet Sınıflandırma** | LLM | Saha servis taleplerinin otomatik önceliklendirmesi |
| **Rapor Özetleme** | LLM | Proje aktivite raporlarını otomatik özetleme |
| **Anomali Tespiti** | AI analizi | Finansal verilerdeki anormal hareketlerin tespiti |

---

## Mobil Uygulama

**KobERP Mobile** (Flutter), web arayüzüne ek olarak saha çalışanları ve yöneticiler için tasarlanmış bir mobil deneyim sunar:

- 📊 Dashboard ve KPI görüntüleme
- 📦 Barkod/QR okuyucu ile stok sayımı
- 🔧 Saha servis talepleri oluşturma ve güncelleme
- ✅ Harcama ve izin onayları
- 👤 Çalışan profili görüntüleme
- 📶 Çevrimdışı çalışma desteği (Hive yerel veritabanı)

---

## Kurulum ve Çalıştırma

### Ön Gereksinimler

- Docker ve Docker Compose
- PostgreSQL (host'ta çalışan veya Docker)
- MinIO (dosya depolama için)
- Auth0 hesabı ve yapılandırması

### `.env` Dosyası

Proje kök dizininde bir `.env` dosyası oluşturun:

```env
# Auth0
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_AUDIENCE=koberp-api
AUTH0_MANAGEMENT_AUDIENCE=https://your-tenant.us.auth0.com/api/v2/
AUTH0_CLIENT_ID=your-client-id
AUTH0_CLIENT_SECRET=your-client-secret

# Veritabanı
DB_PORT=5432
DB_NAME=koberpDB
DB_SCHEMA=erp
DB_USERNAME=mert
DB_PASSWORD=your-password

# MinIO
MINIO_ACCESS_KEY=your-minio-access-key
MINIO_SECRET_KEY=your-minio-secret-key
MINIO_BUCKET_NAME=koberp-files

# Spring
SPRING_PROFILES_ACTIVE=prod
```

### Tüm Servisleri Başlatma

```bash
# Proje kök dizininde
docker compose up -d

# Belirli bir servisi yeniden derleyip başlatmak için
docker compose up --build -d koberp-finance-service
```

### Servislere Erişim

| Arayüz | URL |
|---|---|
| Web Arayüzü | http://localhost:5173 |
| API Gateway | http://localhost:8000 |
| Swagger UI (her servis) | http://localhost:{PORT}/swagger-ui.html |
| MinIO Konsol | http://localhost:9001 |

---

## API Dokümantasyonu

Her Spring Boot servisi **Swagger UI** ile otomatik API dokümantasyonu sunar:

- Gateway üzerinden: `http://localhost:8000/swagger-ui.html`
- Doğrudan servis: `http://localhost:{PORT}/swagger-ui.html`

Tüm endpoint'ler `@Operation`, `@Tag` ve `@SecurityRequirement` anotasyonları ile belgelenmiştir.

---

## Kullanıcı Rolleri

KobERP, Auth0 üzerinden aşağıdaki rol yapısını kullanır:

| Rol | Açıklama |
|---|---|
| `ERP_ADMIN` | Tüm sisteme tam erişim |
| `STOK_YONETICISI` | Stok yönetimi tam yetkisi |
| `STOK_PERSONELI` | Stok görüntüleme ve hareket girişi |
| `SATIN_ALMA_YONETICISI` | Satın alma onaylama yetkisi |
| `SATIN_ALMA_PERSONELI` | Satın alma talebi oluşturma |
| `SATIS_YONETICISI` | Satış yönetimi tam yetkisi |
| `SATIS_PERSONELI` | Satış kaydı oluşturma |
| `URETIM_YONETICISI` | Üretim yönetimi tam yetkisi |
| `URETIM_PERSONELI` | Üretim emri güncelleme |
| `FINANS_YONETICISI` | Finansal raporlar ve onaylar |
| `FINANS_PERSONELI` | Finansal raporları görüntüleme |
| `IK_YONETICISI` | İnsan kaynakları tam yetkisi |
| `IK_PERSONELI` | Çalışan bilgisi görüntüleme |

---

## Proje Yapısı

```
KOBERP/
├── KobERP-Gateway/          # API Gateway (Spring Cloud Gateway)
├── KobERP-Backend/          # User & Auth Service
├── KobERP-Document-Service/ # Belge Yönetimi
├── KobERP-Stock-Service/    # Stok Yönetimi
├── KobERP-Employee-Service/ # İnsan Kaynakları
├── KobERP-JobPost-Service/  # İşe Alım
├── KobERP-Sales-Service/    # Satış Yönetimi
├── KobERP-Purchase-Service/ # Satın Alma Yönetimi
├── KobERP-Finance-Service/  # Finans & Muhasebe
├── KobERP-Production-Service/ # Üretim Yönetimi
├── KobERP-FieldService/     # Saha Hizmetleri
├── KobERP-Expense-Service/  # Harcama Yönetimi
├── KobERP-Project-Service/  # Proje Yönetimi
├── KobERP-Fleet-Service/    # Araç Filosu
├── KobERP-Quality-Service/  # Kalite Yönetimi
├── KobERP-AI/               # Yapay Zeka Servisi (Python/FastAPI)
├── KobERP-ui/               # Web Arayüzü (React/Vite)
├── KobERP-Mobile/           # Mobil Uygulama (Flutter)
├── docker-compose.yml       # Ana orkestrasyon dosyası
└── .env                     # Ortam değişkenleri (oluşturulmalı)
```

---

> **KobERP**, KOBİ'lerin dijital dönüşümünü hızlandırmak ve rekabet güçlerini artırmak amacıyla geliştirilmiştir. Açık mimari yapısı sayesinde yeni modüller kolaylıkla eklenebilir ve mevcut iş süreçleriyle entegre edilebilir.
