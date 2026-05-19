# CV Analysis API Test

Bu dosyayı kullanarak CV analiz endpoint'ini test edebilirsiniz.

## Test Request Body

```json
{
  "job_title": "Senior Backend Developer",
  "job_description": "We are looking for an experienced backend developer with Python skills",
  "job_requirements": "5+ years Python experience",
  "company_name": "TechCorp",
  "cv_url": "https://example.com/test-cv.pdf",
  "cv_file_name": "test_cv.pdf"
}
```

## Frontend'den gönderilmesi gereken format

Frontend'den aşağıdaki gibi bir POST request gönderilmeli:

```javascript
const response = await fetch('http://localhost:8004/api/analyze-cv', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    job_title: "İş ilanı başlığı",           // ZORUNLU, min 1 karakter
    job_description: "İş ilanı açıklaması",  // ZORUNLU, min 10 karakter
    job_requirements: "Gereksinimler",       // OPSİYONEL
    company_name: "Şirket adı",              // OPSİYONEL
    cv_url: "https://...",                   // ZORUNLU, CV URL'i
    cv_file_name: "cv.pdf"                   // OPSİYONEL
  })
});
```

## Yaygın 422 Hata Sebepleri

1. **job_title eksik veya boş**
   - Frontend: Mutlaka gönderilmeli, en az 1 karakter

2. **job_description eksik veya çok kısa**
   - Frontend: Mutlaka gönderilmeli, en az 10 karakter

3. **cv_url eksik**
   - Frontend: Mutlaka gönderilmeli, geçerli bir URL

4. **Alan isimleri yanlış**
   - Frontend: Tam olarak bu isimler kullanılmalı (camelCase değil, snake_case de değil)
   - ✅ Doğru: `job_title`, `job_description`, `cv_url`
   - ❌ Yanlış: `jobTitle`, `JobTitle`, `job-title`

## Frontend'de kontrol edilmesi gerekenler

```javascript
// JobPostingsPage.jsx içinde analyzeCVWithJob fonksiyonu

const requestBody = {
  job_title: jobPosting.title,           // Bu alan dolu mu?
  job_description: jobPosting.description, // Bu alan en az 10 karakter mi?
  job_requirements: jobPosting.requirements, // Optional ama varsa string olmalı
  company_name: jobPosting.companyName,    // Optional ama varsa string olmalı
  cv_url: cvUrl,                         // Bu alan dolu mu? Geçerli URL mi?
  cv_file_name: cvFileName               // Optional
};

console.log('Sending CV analysis request:', requestBody);

const response = await fetch('http://localhost:8004/api/analyze-cv', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify(requestBody)
});

if (!response.ok) {
  const errorData = await response.json();
  console.error('Backend validation error:', errorData);
  throw new Error(JSON.stringify(errorData));
}
```

## Debugging

Frontend'de console'a şunu ekleyin:

```javascript
console.log('Request body before sending:', JSON.stringify(requestBody, null, 2));
```

Backend'de daha detaylı hata görmek için Docker loglarına bakın:

```bash
docker compose logs -f
```
