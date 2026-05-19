import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  UserIcon,
  ShieldIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  BarChart3Icon,
  MessageSquareIcon,
  UsersIcon,
  PackageIcon,
  TrendingUpIcon,
  ZapIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import '../styles/landing.css';

const LoginPage = () => {
  const { login, isAuthenticated, isLoading, error } = useAuth();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      console.log('✅ User authenticated, redirecting to dashboard...');
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleLogin = async () => {
    try {
      await login();
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="auth-container">
        <div className="auth-background">
          <div className="auth-overlay"></div>
          <div className="auth-pattern"></div>
        </div>
        <div className="auth-content">
          <div className="auth-card">
            <div className="loading-container">
              <div className="spinner-large"></div>
              <p>Yükleniyor...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-container">
          <div className="hero-content">
            <div className="hero-badge">
              <ZapIcon size={16} />
              <span>Modern ERP Çözümü</span>
            </div>
            <h1 className="hero-title">
              İş Süreçlerinizi <span className="gradient-text">Dijitalleştirin</span>
            </h1>
            <p className="hero-subtitle">
              KobERP ile finansal yönetimden stok takibine, çalışan yönetiminden iş ilanlarına kadar 
              tüm iş süreçlerinizi tek platformda yönetin.
            </p>
            <button 
              onClick={handleLogin}
              className="hero-cta"
              disabled={isLoading}
            >
              <ShieldIcon size={20} />
              <span>Hemen Başlayın</span>
              <ArrowRightIcon size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="landing-features">
        <div className="landing-container">
          <div className="section-header">
            <h2 className="section-title">Güçlü Özellikler</h2>
            <p className="section-subtitle">
              İşinizi büyütmek için ihtiyacınız olan her şey
            </p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <BarChart3Icon size={28} />
              </div>
              <h3 className="feature-title">Finansal Dashboard</h3>
              <p className="feature-description">
                Gelir, gider ve kar analizlerinizi gerçek zamanlı takip edin. 
                Detaylı raporlar ve grafiklerle finansal durumunuzu görün.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <PackageIcon size={28} />
              </div>
              <h3 className="feature-title">Stok Yönetimi</h3>
              <p className="feature-description">
                Ürün stoklarınızı kolayca yönetin. Stok seviyelerini izleyin, 
                uyarılar alın ve envanter kontrolünü optimize edin.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <MessageSquareIcon size={28} />
              </div>
              <h3 className="feature-title">AI Chatbot</h3>
              <p className="feature-description">
                Yapay zeka destekli asistanınızla sorularınıza anında yanıt alın. 
                İş süreçlerinizde hızlı destek.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <UsersIcon size={28} />
              </div>
              <h3 className="feature-title">Çalışan Yönetimi</h3>
              <p className="feature-description">
                Ekip üyelerinizi yönetin, performans takibi yapın ve 
                organizasyonel yapınızı düzenleyin.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <TrendingUpIcon size={28} />
              </div>
              <h3 className="feature-title">İş İlanları</h3>
              <p className="feature-description">
                İş ilanlarınızı oluşturun ve yayınlayın. Başvuruları takip edin 
                ve en iyi yetenekleri işe alın.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <ShieldIcon size={28} />
              </div>
              <h3 className="feature-title">Güvenli Altyapı</h3>
              <p className="feature-description">
                Auth0 ile enterprise seviye güvenlik. Verileriniz şifrelenmiş 
                ve güvende tutulur.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="landing-stats">
        <div className="landing-container">
          <div className="stats-grid">
            <div className="stat-card">
              <h3 className="stat-value">99.9%</h3>
              <p className="stat-label">Uptime Garantisi</p>
            </div>
            <div className="stat-card">
              <h3 className="stat-value">24/7</h3>
              <p className="stat-label">Destek</p>
            </div>
            <div className="stat-card">
              <h3 className="stat-value">100%</h3>
              <p className="stat-label">Güvenli</p>
            </div>
            <div className="stat-card">
              <h3 className="stat-value">Sınırsız</h3>
              <p className="stat-label">Kullanıcı</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-cta">
        <div className="landing-container">
          <div className="cta-content">
            <h2 className="cta-title">İş Süreçlerinizi Dijitalleştirmeye Hazır mısınız?</h2>
            <p className="cta-subtitle">
              Hemen başlayın ve işinizi bir sonraki seviyeye taşıyın
            </p>
            <button 
              onClick={handleLogin}
              className="cta-button"
              disabled={isLoading}
            >
              <ShieldIcon size={20} />
              <span>Auth0 ile Güvenli Giriş</span>
              <ArrowRightIcon size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container">
          <div className="footer-content">
            <div className="footer-brand">
              <div className="footer-logo">
                <UserIcon size={24} />
                <span>KobERP</span>
              </div>
              <p className="footer-description">
                Modern işletmeler için kapsamlı ERP çözümü
              </p>
            </div>
            <div className="footer-copyright">
              <p>© 2025 KobERP. Tüm hakları saklıdır.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LoginPage;