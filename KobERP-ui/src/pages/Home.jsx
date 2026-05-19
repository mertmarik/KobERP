import { useState } from 'react';
import { Button, Card, Input } from '../components';

const Home = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Form verisi:', formData);
    alert('Form başarıyla gönderildi!');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Başlık Bölümü */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            React + Tailwind CSS
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Modern web uygulaması geliştirme için hazırlanmış temel proje yapısı. 
            Responsive tasarım ve yeniden kullanılabilir bileşenlerle.
          </p>
        </div>

        {/* Özellikler Kartları */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card title="⚡ Hızlı Geliştirme" shadow="lg">
            <p className="text-gray-600">
              Vite build tool ile hızlı geliştirme deneyimi ve hot module replacement.
            </p>
          </Card>
          
          <Card title="🎨 Modern Tasarım" shadow="lg">
            <p className="text-gray-600">
              Tailwind CSS ile utility-first yaklaşım ve responsive tasarım.
            </p>
          </Card>
          
          <Card title="🔧 Modüler Yapı" shadow="lg">
            <p className="text-gray-600">
              Yeniden kullanılabilir bileşenler ve organize edilmiş proje yapısı.
            </p>
          </Card>
        </div>

        {/* İletişim Formu */}
        <Card title="İletişim Formu" className="max-w-2xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Ad Soyad"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Adınızı ve soyadınızı girin"
              required
            />
            
            <Input
              label="E-posta"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="E-posta adresinizi girin"
              required
            />
            
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                Mesaj <span className="text-red-500 ml-1">*</span>
              </label>
              <textarea
                name="message"
                value={formData.message}
                onChange={handleInputChange}
                placeholder="Mesajınızı yazın..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
            
            <div className="flex gap-4">
              <Button type="submit" className="flex-1">
                Gönder
              </Button>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => setFormData({ name: '', email: '', message: '' })}
              >
                Temizle
              </Button>
            </div>
          </form>
        </Card>

        {/* Alt Bilgi */}
        <div className="text-center mt-12 text-gray-500">
          <p>React 18 + Tailwind CSS + Vite ile geliştirildi</p>
        </div>
      </div>
    </div>
  );
};

export default Home;