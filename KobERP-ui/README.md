# React + Tailwind CSS Web Uygulaması

Modern web uygulaması geliştirme için hazırlanmış React ve Tailwind CSS projesi.

## 🚀 Özellikler

- **React 18** - Modern React hooks ve bileşen yapısı
- **Tailwind CSS** - Utility-first CSS framework
- **Vite** - Hızlı geliştirme ve build araçları
- **Responsive Tasarım** - Mobil uyumlu arayüz
- **Modüler Bileşenler** - Yeniden kullanılabilir UI bileşenleri

## 📦 Kurulum

1. Proje bağımlılıklarını yükleyin:
```bash
npm install
```

2. Geliştirme sunucusunu başlatın:
```bash
npm run dev
```

3. Tarayıcınızda `http://localhost:5173` adresini açın

## 🛠️ Kullanılabilir Komutlar

- `npm run dev` - Geliştirme sunucusunu başlatır
- `npm run build` - Üretim için projeyi derler
- `npm run preview` - Derlenmiş projeyi önizlemek için sunucu başlatır

## 📁 Proje Yapısı

```
src/
├── components/          # Yeniden kullanılabilir bileşenler
│   ├── Button.jsx      # Buton bileşeni
│   ├── Card.jsx        # Kart bileşeni
│   ├── Input.jsx       # Form girişi bileşeni
│   └── index.js        # Bileşen exports
├── pages/              # Sayfa bileşenleri
│   └── Home.jsx        # Ana sayfa
├── App.jsx             # Ana uygulama bileşeni
├── main.jsx            # Uygulama giriş noktası
└── index.css           # Global stiller ve Tailwind direktifleri
```

## 🎨 Bileşenler

### Button
Çeşitli stil ve boyut seçenekleriyle buton bileşeni:
```jsx
import { Button } from './components';

<Button variant="primary" size="md" onClick={() => {}}>
  Tıkla
</Button>
```

### Card
İçerik kartları için kullanılır:
```jsx
import { Card } from './components';

<Card title="Kart Başlığı" shadow="lg">
  <p>Kart içeriği</p>
</Card>
```

### Input
Form girişleri için:
```jsx
import { Input } from './components';

<Input 
  label="E-posta" 
  type="email" 
  placeholder="E-posta girin"
  required 
/>
```

## 🔧 Geliştirme

Bu proje aşağıdaki teknolojileri kullanır:

- **React 18** - Component-based UI geliştirme
- **Tailwind CSS** - Utility-first styling
- **Vite** - Modern build tool
- **ES6+** - Modern JavaScript özellikleri

### Yeni Bileşen Ekleme

1. `src/components` klasörüne yeni bileşen dosyası ekleyin
2. Bileşeni `src/components/index.js` dosyasından export edin
3. Tailwind CSS sınıflarını kullanarak stil verin

### Stil Rehberi

- Responsive tasarım için Tailwind'in mobile-first yaklaşımını kullanın
- Tutarlı spacing için Tailwind'in spacing scale'ini tercih edin
- Color palette için Tailwind'in varsayılan renklerini kullanın

## 📱 Responsive Tasarım

Proje mobil öncelikli (mobile-first) yaklaşımla tasarlanmıştır:
- `sm:` - 640px ve üzeri
- `md:` - 768px ve üzeri  
- `lg:` - 1024px ve üzeri
- `xl:` - 1280px ve üzeri

## 🤝 Katkıda Bulunma

1. Projeyi fork edin
2. Feature branch oluşturun (`git checkout -b feature/yeni-ozellik`)
3. Değişikliklerinizi commit edin (`git commit -am 'Yeni özellik eklendi'`)
4. Branch'i push edin (`git push origin feature/yeni-ozellik`)
5. Pull Request oluşturun

