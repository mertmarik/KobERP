# CV Analiz Endpoint'i Ekleme Özeti

## Yapılan Değişiklikler

### 1. Database Tablosu Oluşturma SQL
**Dosya:** `backend/migrations/create_cv_analyses_table.sql`

CV analizlerini kaydetmek için yeni bir tablo oluşturuldu:
- **Tablo adı:** `erp.cv_analyses`
- **Alanlar:**
  - Kullanıcı bilgileri (user_id, user_email)
  - İş ilanı bilgileri (job_title, job_description, job_requirements, company_name)
  - CV bilgileri (cv_url, cv_file_name)
  - Analiz sonuçları (analysis_text, compatibility_score, strengths, weaknesses, recommendations)
  - Yetenek eşleşmeleri (matched_skills, missing_skills)
  - İşleme bilgileri (status, error_message, model_used, processing_time_ms)
  - Zaman damgaları (created_at, updated_at)

**Kullanım:**
```sql
psql -U username -d koberpDB -f backend/migrations/create_cv_analyses_table.sql
```

### 2. Database Model Güncelleme
**Dosya:** `backend/app/models/database.py`

`CVAnalysis` model sınıfı eklendi. Bu model, yukarıdaki tabloya karşılık gelir ve SQLAlchemy ORM ile çalışır.

### 3. Request/Response Schema'ları
**Dosya:** `backend/app/models/schemas.py`

İki yeni Pydantic model eklendi:
- **`CVAnalysisRequest`:** İstek modeli
  - job_title: İş ilanı başlığı
  - job_description: İş ilanı açıklaması  
  - job_requirements: İş gereksinimleri (opsiyonel)
  - company_name: Şirket adı (opsiyonel)
  - cv_url: CV'nin presigned URL'i
  - cv_file_name: CV dosya adı (opsiyonel)

- **`CVAnalysisResponse`:** Yanıt modeli
  - analysis_id: Analiz kayıt ID'si
  - analysis: Detaylı analiz metni
  - compatibility_score: Uyumluluk puanı (0-100)
  - strengths: Güçlü yönler
  - weaknesses: Zayıf yönler
  - recommendations: Öneriler
  - matched_skills: Eşleşen yetenekler
  - missing_skills: Eksik yetenekler

### 4. Gemini Service CV Analiz Fonksiyonu
**Dosya:** `backend/app/services/gemini_service.py`

Yeni fonksiyonlar eklendi:
- **`analyze_cv_for_job()`:** Async fonksiyon
  - CV'yi URL'den indirir
  - PDF ise metin çıkarır (PyPDF2 ile)
  - Gemini AI ile analiz yapar
  - İş ilanıyla karşılaştırır
  - Yapılandırılmış sonuç döner

- **`_parse_cv_analysis()`:** Yardımcı fonksiyon
  - Gemini'nin yanıtını parse eder
  - Puanı, güçlü/zayıf yönleri, yetenekleri ayıklar
  - Regex ile yapılandırılmış veri çıkarır

### 5. API Endpoint
**Dosya:** `backend/app/api/chat.py`

Yeni endpoint eklendi:
- **`POST /analyze-cv`**
  - Auth0 JWT token ile korumalı
  - CVAnalysisRequest alır
  - Gemini ile analiz yapar
  - Sonuçları database'e kaydeder
  - CVAnalysisResponse döner
  - Hata durumunu da database'e kaydeder

### 6. Gerekli Kütüphane
**Dosya:** `backend/requirements.txt`

`PyPDF2==3.0.1` eklendi (PDF'den metin çıkarmak için)

## Kurulum Adımları

### 1. Gerekli Kütüphaneyi Yükleyin
```bash
cd backend
pip install PyPDF2==3.0.1
# veya tüm requirements'ı yükleyin:
pip install -r requirements.txt
```

### 2. Database Tablosunu Oluşturun
```bash
# PostgreSQL'e bağlanın ve migration'ı çalıştırın
psql -U your_username -d koberpDB -f migrations/create_cv_analyses_table.sql
```

Alternatif olarak pgAdmin veya başka bir tool ile SQL'i çalıştırabilirsiniz.

### 3. Uygulamayı Yeniden Başlatın
```bash
# Backend'i yeniden başlatın
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## API Kullanımı

### Endpoint Bilgileri
- **URL:** `POST /api/analyze-cv`
- **Authentication:** Bearer Token (Auth0 JWT) gerekli
- **Content-Type:** `application/json`

### İstek Örneği
```json
{
  "job_title": "Senior Backend Developer",
  "job_description": "We are looking for an experienced backend developer with strong Python skills...",
  "job_requirements": "5+ years Python experience, FastAPI/Django knowledge, PostgreSQL, Docker",
  "company_name": "TechCorp Inc.",
  "cv_url": "https://example.com/presigned-url/cv-john-doe.pdf",
  "cv_file_name": "john_doe_cv.pdf"
}
```

### Yanıt Örneği
```json
{
  "analysis_id": 123,
  "analysis": "## CV DEĞERLENDİRMESİ\n\nAday, Senior Backend Developer pozisyonu için güçlü bir profil sunuyor...",
  "compatibility_score": 85,
  "strengths": "Python ve FastAPI konusunda deneyimli, microservices mimarisi bilgisi güçlü",
  "weaknesses": "Docker ve Kubernetes deneyimi sınırlı",
  "recommendations": "Container teknolojileri konusunda kendini geliştirmesi önerilir",
  "matched_skills": "Python, FastAPI, PostgreSQL, REST API",
  "missing_skills": "Docker, Kubernetes, AWS"
}
```

### cURL Örneği
```bash
curl -X POST "http://localhost:8000/api/analyze-cv" \
  -H "Authorization: Bearer YOUR_AUTH0_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "job_title": "Senior Backend Developer",
    "job_description": "We are looking for experienced backend developer...",
    "cv_url": "https://example.com/cv.pdf"
  }'
```

## Özellikler

### ✅ CV Formatları
- PDF dosyaları (metin çıkarma ile)
- Görsel tabanlı PDF'ler (Gemini Vision API ile)
- Her türlü CV formatı

### ✅ Analiz İçeriği
- Detaylı değerlendirme metni
- 0-100 arası objektif uyumluluk puanı
- Adayın güçlü yönleri
- Zayıf yönler ve eksiklikler
- İş gereksinimleriyle eşleşen yetenekler
- Eksik olan yetenekler
- Aday için geliştirme önerileri

### ✅ Database Kayıt
- Tüm analizler otomatik kaydedilir
- Kullanıcı bazlı takip
- İşleme süreleri kaydedilir
- Hata durumları da kayıt altına alınır
- Raporlama ve istatistik için kullanılabilir

### ✅ Güvenlik
- Auth0 JWT authentication
- Kullanıcı bazlı yetkilendirme
- Sadece kendi analizlerine erişim

## Veritabanı Sorguları

### Kullanıcının tüm CV analizlerini getir
```sql
SELECT 
  id, 
  job_title, 
  company_name, 
  compatibility_score, 
  created_at
FROM erp.cv_analyses
WHERE user_id = 'auth0|user_id'
ORDER BY created_at DESC;
```

### En yüksek puanlı analizler
```sql
SELECT 
  job_title,
  company_name,
  compatibility_score,
  created_at
FROM erp.cv_analyses
WHERE user_id = 'auth0|user_id'
  AND compatibility_score >= 80
ORDER BY compatibility_score DESC;
```

### Analiz istatistikleri
```sql
SELECT 
  COUNT(*) as total_analyses,
  AVG(compatibility_score) as avg_score,
  MIN(compatibility_score) as min_score,
  MAX(compatibility_score) as max_score
FROM erp.cv_analyses
WHERE user_id = 'auth0|user_id';
```

## Not
- Presigned URL'ler geçerli ve erişilebilir olmalıdır
- Gemini API key'i `.env` dosyasında yapılandırılmış olmalıdır
- CV dosyaları 30 saniye içinde indirilmelidir (timeout)
- Büyük dosyalar için timeout ayarını artırabilirsiniz
