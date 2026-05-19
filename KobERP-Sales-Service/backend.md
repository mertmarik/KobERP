# KobERP Satın Alma (Purchasing) API Endpoint Dokümanı


---

## 1. Satın Alma Siparişleri (Purchase Orders)

**Base URL:** `/api/purchase-orders`

### Endpoints

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/api/purchase-orders` | Tüm siparişleri listele |
| `GET` | `/api/purchase-orders/{id}` | Tek sipariş detayı (kalemler dahil) |
| `POST` | `/api/purchase-orders` | Yeni sipariş oluştur |
| `PUT` | `/api/purchase-orders/{id}` | Sipariş güncelle |
| `PUT` | `/api/purchase-orders/{id}/status` | Durum değiştir (Beklemede → Onaylandı → Teslim Edildi / İptal) |
| `DELETE` | `/api/purchase-orders/{id}` | Sipariş sil |

### Request Body (POST/PUT)

```json
{
  "poNo": "PO-2026-0001",
  "supplierId": 1,
  "supplierName": "Metalik A.Ş.",
  "supplierCode": "SUP-001",
  "orderDate": "2026-02-20",
  "expectedDelivery": "2026-03-05",
  "currency": "TRY",
  "status": "Beklemede",
  "note": "Acil sipariş",
  "items": [
    {
      "stockCode": "STK-0001",
      "name": "Çelik Boru DN50",
      "quantity": 200,
      "unit": "Adet",
      "unitPrice": 185.00
    }
  ]
}
```

### Response Body

```json
{
  "id": 1,
  "poNo": "PO-2026-0001",
  "supplierId": 1,
  "supplierName": "Metalik A.Ş.",
  "supplierCode": "SUP-001",
  "orderDate": "2026-02-20",
  "expectedDelivery": "2026-03-05",
  "totalAmount": 48500.00,
  "currency": "TRY",
  "status": "Beklemede",
  "note": "",
  "items": [
    {
      "id": 1,
      "stockCode": "STK-0001",
      "name": "Çelik Boru DN50",
      "quantity": 200,
      "unit": "Adet",
      "unitPrice": 185.00,
      "total": 37000.00
    }
  ]
}
```

### Status Güncelleme (PUT `/api/purchase-orders/{id}/status`)

```json
{
  "status": "Onaylandı"
}
```

Geçerli durumlar: `"Beklemede"` | `"Onaylandı"` | `"Teslim Edildi"` | `"İptal"`

---

## 2. Tedarikçiler (Suppliers)

**Base URL:** `/api/suppliers`

### Endpoints

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/api/suppliers` | Tüm tedarikçileri listele |
| `GET` | `/api/suppliers/{id}` | Tek tedarikçi detayı |
| `POST` | `/api/suppliers` | Yeni tedarikçi ekle |
| `PUT` | `/api/suppliers/{id}` | Tedarikçi güncelle |
| `PUT` | `/api/suppliers/{id}/status` | Aktif/Pasif durumu değiştir |
| `DELETE` | `/api/suppliers/{id}` | Tedarikçi sil |

### Request Body (POST/PUT)

```json
{
  "code": "SUP-001",
  "name": "Metalik A.Ş.",
  "sector": "Metal & Boru",
  "contact": "Ali Kara",
  "phone": "0212 555 10 20",
  "email": "info@metalik.com",
  "city": "İstanbul",
  "isActive": true
}
```

### Response Body

```json
{
  "id": 1,
  "code": "SUP-001",
  "name": "Metalik A.Ş.",
  "sector": "Metal & Boru",
  "contact": "Ali Kara",
  "phone": "0212 555 10 20",
  "email": "info@metalik.com",
  "city": "İstanbul",
  "isActive": true,
  "totalOrders": 12,
  "totalSpent": 284500.00
}
```

> **Not:** `totalOrders` ve `totalSpent` alanları backend'de sipariş tablosundan otomatik hesaplanmalı (computed/aggregate).

---

## 3. Satın Alma Talepleri (Purchase Requests)

**Base URL:** `/api/purchase-requests`

### Endpoints

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/api/purchase-requests` | Tüm talepleri listele |
| `GET` | `/api/purchase-requests/{id}` | Tek talep detayı |
| `POST` | `/api/purchase-requests` | Yeni talep oluştur |
| `PUT` | `/api/purchase-requests/{id}` | Talep güncelle |
| `PUT` | `/api/purchase-requests/{id}/status` | Durum değiştir (Taslak → Onay Bekliyor → Onaylandı / Reddedildi) |
| `DELETE` | `/api/purchase-requests/{id}` | Talep sil |

### Request Body (POST/PUT)

```json
{
  "reqNo": "TR-2026-0001",
  "requestedBy": "Mehmet Demir",
  "department": "Üretim",
  "note": "Nisan projesi için acil.",
  "items": [
    {
      "stockCode": "STK-0001",
      "name": "Çelik Boru DN50",
      "quantity": 200,
      "unit": "Adet"
    }
  ]
}
```

### Response Body

```json
{
  "id": 1,
  "reqNo": "TR-2026-0001",
  "requestedBy": "Mehmet Demir",
  "department": "Üretim",
  "date": "2026-02-18",
  "status": "Onaylandı",
  "note": "Nisan projesi için acil.",
  "items": [
    {
      "id": 1,
      "stockCode": "STK-0001",
      "name": "Çelik Boru DN50",
      "quantity": 200,
      "unit": "Adet"
    }
  ]
}
```

### Status Güncelleme (PUT `/api/purchase-requests/{id}/status`)

```json
{
  "status": "Onaylandı"
}
```

Geçerli durumlar: `"Taslak"` | `"Onay Bekliyor"` | `"Onaylandı"` | `"Reddedildi"`

---

## 4. Faturalar / Fatura Eşleştirme (Purchase Invoices)

**Base URL:** `/api/purchase-invoices`

### Endpoints

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/api/purchase-invoices` | Tüm faturaları listele |
| `GET` | `/api/purchase-invoices/{id}` | Tek fatura detayı |
| `POST` | `/api/purchase-invoices` | Yeni fatura ekle / yükle |
| `PUT` | `/api/purchase-invoices/{id}` | Fatura güncelle |
| `PUT` | `/api/purchase-invoices/{id}/match` | PO ile eşleştirme durumu güncelle |
| `DELETE` | `/api/purchase-invoices/{id}` | Fatura sil |

### Request Body (POST)

```json
{
  "invoiceNo": "FAT-2026-0081",
  "poNo": "PO-2026-0001",
  "supplierId": 1,
  "supplierName": "Metalik A.Ş.",
  "date": "2026-03-04",
  "invoiceAmount": 48500.00
}
```

### Response Body

```json
{
  "id": 1,
  "invoiceNo": "FAT-2026-0081",
  "poNo": "PO-2026-0001",
  "supplierName": "Metalik A.Ş.",
  "date": "2026-03-04",
  "invoiceAmount": 48500.00,
  "poAmount": 48500.00,
  "diff": 0.00,
  "status": "Eşleşti"
}
```

> **Not:** `poAmount` → ilgili PO'dan otomatik çekilmeli, `diff` → `invoiceAmount - poAmount` olarak hesaplanmalı, `status` → diff 0 ise "Eşleşti", değilse "Fark Var", PO henüz teslim edilmediyse "Bekliyor".

---

## Filtreleme Parametreleri (Query Params)

Tüm listeleme endpointlerinde şu opsiyonel query parametreleri desteklenmelidir:

| Parametre | Tip | Açıklama | Kullanıldığı yer |
|-----------|-----|----------|-----------------|
| `search` | string | PO no, tedarikçi adı, talep no vb. arama | Tümü |
| `status` | string | Durum filtresi | Siparişler, Talepler |
| `supplierId` | long | Tedarikçiye göre filtre | Siparişler, Faturalar |
| `startDate` | date | Başlangıç tarihi | Siparişler, Faturalar |
| `endDate` | date | Bitiş tarihi | Siparişler, Faturalar |
| `department` | string | Departman filtresi | Talepler |

---

## Veritabanı Tabloları Özeti

| Tablo | Anahtar Alanlar |
|-------|----------------|
| `purchase_orders` | id, po_no, supplier_id, order_date, expected_delivery, total_amount, currency, status, note |
| `purchase_order_items` | id, purchase_order_id (FK), stock_code, name, quantity, unit, unit_price, total |
| `suppliers` | id, code, name, sector, contact, phone, email, city, is_active |
| `purchase_requests` | id, req_no, requested_by, department, date, status, note |
| `purchase_request_items` | id, purchase_request_id (FK), stock_code, name, quantity, unit |
| `purchase_invoices` | id, invoice_no, po_no, supplier_id, date, invoice_amount, po_amount, diff, status |
