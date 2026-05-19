# 🤖 Chatbot Özellikleri

## Yeni Eklenen Özellikler

### 1. 📝 Konuşma Geçmişi (Conversation History)
- Tüm eski konuşmalarınızı görüntüleyin
- Herhangi bir konuşmaya geri dönün
- Konuşmalar tarih ve saat ile gösterilir
- Aktif ve arşivlenmiş konuşmaları ayırt edin

### 2. ➕ Yeni Konuşma Başlatma
- Tek tıkla yeni konuşma başlatın
- Her konuşma ayrı session ID ile saklanır
- Konuşmalar arası geçiş yapabilirsiniz

### 3. 💾 Otomatik Kaydetme
- Her mesaj otomatik olarak backend'e kaydedilir
- Mesajlarınız kaybolmaz
- Session ID ile mesaj geçmişi korunur

## API Endpoints Kullanımı

### Kullanılan Endpoint'ler

#### 1. Konuşmaları Listele
```
GET /api/v1/conversations?limit=50
Authorization: Bearer {token}
```

**Response:**
```json
{
  "conversations": [
    {
      "id": 1,
      "user_id": "auth0|123",
      "session_id": "uuid-here",
      "started_at": "2024-12-15T10:30:00Z",
      "is_active": true
    }
  ],
  "total": 1
}
```

#### 2. Yeni Konuşma Oluştur
```
POST /api/v1/conversations
Authorization: Bearer {token}
```

**Response:**
```json
{
  "id": 1,
  "session_id": "uuid-here",
  "started_at": "2024-12-15T10:30:00Z"
}
```

#### 3. Konuşma Mesajlarını Getir
```
GET /api/v1/conversations/{session_id}/messages?limit=500
Authorization: Bearer {token}
```

**Response:**
```json
{
  "messages": [
    {
      "id": 1,
      "conversation_id": 1,
      "message_type": "user",
      "content": "Merhaba",
      "sent_at": "2024-12-15T10:30:00Z",
      "is_read": true
    }
  ],
  "total": 1
}
```

#### 4. Mesaj Gönder (Güncellendi)
```
POST /api/v1/chat
Authorization: Bearer {token}
Content-Type: application/json

{
  "session_id": "uuid-here", // Opsiyonel - yoksa yeni oluşturulur
  "question": "Stoğumu nasıl yönetebilirim?",
  "conversation_history": []
}
```

**Response:**
```json
{
  "session_id": "uuid-here",
  "answer": "Stok yönetimi için..."
}
```

## Kullanıcı Arayüzü

### Yeni Butonlar

1. **📋 Konuşma Geçmişi Butonu**
   - Header'ın sağ üstünde
   - Tıklayınca sidebar açılır
   - Tüm konuşmalarınızı gösterir

2. **➕ Yeni Konuşma Butonu**
   - Header'ın sağ üstünde
   - Yeni bir konuşma başlatır
   - Mevcut konuşmayı kapatmaz

### Conversation Sidebar

- Sağdan açılır/kapanır animasyon
- Her konuşma için:
  - 📅 Tarih ve saat
  - 🟢 Durum badge'i (Aktif/Arşiv)
  - Tıklanabilir item
- Aktif konuşma vurgulanır
- Responsive tasarım (mobilde fullscreen)

## Teknik Detaylar

### State Yönetimi

```javascript
const [conversations, setConversations] = useState([]);
const [currentSessionId, setCurrentSessionId] = useState(null);
const [isLoadingConversations, setIsLoadingConversations] = useState(true);
const [showConversationList, setShowConversationList] = useState(false);
```

### Önemli Fonksiyonlar

1. **fetchConversations()**: Tüm konuşmaları getirir
2. **loadConversationMessages()**: Seçili konuşmanın mesajlarını yükler
3. **createNewConversation()**: Yeni konuşma başlatır
4. **sendMessageToAI()**: Session ID ile mesaj gönderir

## Styling

### Yeni CSS Sınıfları

- `.conversation-sidebar`: Ana sidebar container
- `.conversation-item`: Her konuşma item'ı
- `.conversation-item.active`: Aktif konuşma vurgusu
- `.badge-success`: Yeşil badge (Aktif)
- `.badge-secondary`: Gri badge (Arşiv)
- `.btn-icon`: İkon butonlar için

### Animasyonlar

- `slideInRight`: Sidebar açılma animasyonu
- Hover efektleri
- Active state vurguları

## Responsive Tasarım

### Mobil (max-width: 768px)
- Conversation sidebar fullscreen açılır
- Mesaj bubble'ları %85 genişlik
- Padding'ler küçültülür

## Öneriler

### Gelecek Geliştirmeler

1. 🗑️ Konuşma silme özelliği
2. 🔍 Konuşmalarda arama
3. 📝 Konuşmaya isim verme
4. 📌 Konuşmaları sabitlme (pin)
5. 🏷️ Etiketleme/kategorilendirme
6. 📤 Konuşma export etme
7. ⭐ Favori mesajlar

### Performans İyileştirmeleri

1. Sayfalama (pagination) ekleyin
2. Virtual scrolling kullanın (çok mesaj için)
3. Mesajları cache'leyin
4. Lazy loading ekleyin

## Kullanım Örneği

```jsx
// Yeni konuşma başlat
const handleNewChat = async () => {
  await createNewConversation();
};

// Eski konuşmayı yükle
const handleLoadChat = async (sessionId) => {
  await loadConversationMessages(sessionId);
};

// Mesaj gönder
const handleSend = async (message) => {
  await sendMessageToAI(message, conversationHistory);
};
```

## Hata Yönetimi

- API hataları kullanıcıya gösterilir
- Loading state'leri mevcut
- Retry mekanizması eklenebilir
- Toast notification eklenebilir

## Auth0 Entegrasyonu

Tüm API çağrıları Auth0 Bearer token ile korunur:

```javascript
headers: {
  'Authorization': `Bearer ${accessToken}`,
  'Content-Type': 'application/json'
}
```

## Test Senaryoları

1. ✅ Yeni konuşma oluşturma
2. ✅ Mesaj gönderme ve kaydetme
3. ✅ Konuşma listesini görüntüleme
4. ✅ Eski konuşmayı yükleme
5. ✅ Konuşmalar arası geçiş
6. ✅ Responsive davranış
7. ✅ Error handling

---

**Son Güncelleme:** 15 Aralık 2024
**Geliştirici:** KobERP Team
