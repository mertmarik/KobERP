import { useMemo, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PackageIcon,
  MessageSquareIcon,
  FileTextIcon,
  UsersIcon,
  BriefcaseIcon,
  ShoppingCartIcon,
  ShoppingBagIcon,
  LandmarkIcon,
  FactoryIcon,
  WrenchIcon,
  WalletIcon,
  FolderKanbanIcon,
  TruckIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  SearchIcon,
  BellIcon,
  XIcon,
  SparklesIcon,
  ClockIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  AlertCircleIcon,
} from 'lucide-react';
import MobileNav from '../components/MobileNav';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

// ── Module definitions ──────────────────────────────────────────────────────
const ALL_MODULES = [
  {
    id: 'stok',
    path: '/stok',
    label: 'Stok İşlemleri',
    description: 'Depo envanteri, stok hareketleri ve barkod yönetimi',
    icon: PackageIcon,
    color: 'blue',
  },
  {
    id: 'satin-alma',
    path: '/satin-alma',
    label: 'Satın Alma',
    description: 'Tedarikçiler, satın alma siparişleri ve faturalar',
    icon: ShoppingBagIcon,
    color: 'amber',
  },
  {
    id: 'satislar',
    path: '/satislar',
    label: 'Satışlar',
    description: 'Müşteri teklifleri, siparişler ve satış analizi',
    icon: ShoppingCartIcon,
    color: 'emerald',
  },
  {
    id: 'uretim',
    path: '/uretim',
    label: 'Üretim Yönetimi',
    description: 'Üretim emirleri, BOM ve iş istasyonları',
    icon: FactoryIcon,
    color: 'violet',
  },
  {
    id: 'finans',
    path: '/finans',
    label: 'Finans & Cari',
    description: 'Gelir/gider tabloları, cari hesaplar ve raporlar',
    icon: LandmarkIcon,
    color: 'teal',
  },
  {
    id: 'dokumanlar',
    path: '/dokumanlar',
    label: 'Dokümanlarım',
    description: 'Yüklenen dosyalar, belgeler ve klasörler',
    icon: FileTextIcon,
    color: 'orange',
  },
  {
    id: 'calisanlar',
    path: '/calisanlar',
    label: 'Çalışan İşlemleri',
    description: 'Personel bilgileri, departmanlar ve izinler',
    icon: UsersIcon,
    color: 'indigo',
  },
  {
    id: 'is-ilanlari',
    path: '/is-ilanlari',
    label: 'İş İlanları',
    description: 'Açık pozisyonlar, başvurular ve CV yönetimi',
    icon: BriefcaseIcon,
    color: 'red',
  },
  {
    id: 'saha-servis',
    path: '/saha-servis',
    label: 'Saha Servis',
    description: 'Servis talepleri, SLA takibi ve bakım planları',
    icon: WrenchIcon,
    color: 'sky',
  },
  {
    id: 'masraf-yonetimi',
    path: '/masraf-yonetimi',
    label: 'Masraf Yönetimi',
    description: 'Masraf formları, bütçe ve KDV takibi',
    icon: WalletIcon,
    color: 'lime',
  },
  {
    id: 'proje-yonetimi',
    path: '/proje-yonetimi',
    label: 'Proje Yönetimi',
    description: 'Projeler, kilometre taşları ve zaman çizelgeleri',
    icon: FolderKanbanIcon,
    color: 'purple',
  },
  {
    id: 'filo-yonetimi',
    path: '/filo-yonetimi',
    label: 'Filo Yönetimi',
    description: 'Araçlar, yakıt takibi ve bakım planlaması',
    icon: TruckIcon,
    color: 'green',
  },
  {
    id: 'kalite-yonetimi',
    path: '/kalite-yonetimi',
    label: 'Kalite Yönetimi',
    description: 'Kontrol planları, denetimler ve uygunsuzluklar',
    icon: ShieldCheckIcon,
    color: 'cyan',
  },
];

// ── Greeting helper ──────────────────────────────────────────────────────────
function getGreeting(name) {
  const h = new Date().getHours();
  let salutation;
  if (h >= 6 && h < 12)      salutation = 'Günaydın';
  else if (h >= 12 && h < 18) salutation = 'İyi günler';
  else if (h >= 18 && h < 22) salutation = 'İyi akşamlar';
  else                         salutation = 'İyi geceler';
  return { salutation, name };
}

// ── Date helper ──────────────────────────────────────────────────────────────
function formatDate() {
  return new Date().toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const ANNOUNCEMENT_KEY = 'koberp_dashboard_announcement_dismissed';
const ANNOUNCEMENT_TEXT = 'KobERP yeni güncelleme: Filo Yönetimi modülüne yakıt tüketim analizi eklendi. ';

// ── Component ────────────────────────────────────────────────────────────────
const FinancialDashboard = () => {
  const { accessToken, user } = useAuth();
  const { canAccessPath } = usePermissions();
  const navigate = useNavigate();

  const DOCUMENT_API  = import.meta.env.VITE_API_DOCUMENT_URL   || 'http://localhost:8000';
  const EXPENSE_API   = import.meta.env.VITE_API_EXPENSE_URL     || 'http://localhost:8000/api/expenses';
  const FIELDSERVICE_API = import.meta.env.VITE_API_FIELDSERVICE_URL || 'http://localhost:8000/api';
  const FLEET_API     = import.meta.env.VITE_API_FLEET_URL        || 'http://localhost:8000/api/fleet';
  const PURCHASING_API = import.meta.env.VITE_API_PURCHASING_URL  || 'http://localhost:8000/api';

  const [mobileMenuOpen, setMobileMenuOpen]   = useState(false);
  const [searchQuery, setSearchQuery]         = useState('');
  const [announcementVisible, setAnnouncementVisible] = useState(
    () => localStorage.getItem(ANNOUNCEMENT_KEY) !== 'true'
  );

  // Bekleyen işler
  const [pendingExpense, setPendingExpense]     = useState(null);
  const [openTickets, setOpenTickets]           = useState(null);
  const [fleetAlerts, setFleetAlerts]           = useState(null);
  const [pendingPurchase, setPendingPurchase]   = useState(null);

  // Son dokümanlar / aktivite
  const [recentDocuments, setRecentDocuments]   = useState([]);
  const [docsLoading, setDocsLoading]           = useState(true);

  // ── Auth headers ────────────────────────────────────────────────────────
  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  // ── Bekleyen işler fetch ─────────────────────────────────────────────────
  useEffect(() => {
    if (!accessToken) return;
    const h = authHeaders();

    Promise.allSettled([
      fetch(`${EXPENSE_API}/reports/pending-approval`, { headers: h }),
      fetch(`${FIELDSERVICE_API}/tickets?status=OPEN`, { headers: h }),
      fetch(`${FLEET_API}/dashboard`, { headers: h }),
      fetch(`${PURCHASING_API}/purchase-orders?status=PENDING`, { headers: h }),
    ]).then(async ([expenseRes, ticketsRes, fleetRes, purchaseRes]) => {
      // Expense
      if (expenseRes.status === 'fulfilled' && expenseRes.value.ok) {
        const data = await expenseRes.value.json();
        setPendingExpense(Array.isArray(data) ? data.length : (data.count ?? 0));
      } else { setPendingExpense(0); }

      // Field service
      if (ticketsRes.status === 'fulfilled' && ticketsRes.value.ok) {
        const data = await ticketsRes.value.json();
        const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
        setOpenTickets(list.length);
      } else { setOpenTickets(0); }

      // Fleet alerts
      if (fleetRes.status === 'fulfilled' && fleetRes.value.ok) {
        const data = await fleetRes.value.json();
        setFleetAlerts(data.alertCount ?? data.alerts?.length ?? 0);
      } else { setFleetAlerts(0); }

      // Purchase
      if (purchaseRes.status === 'fulfilled' && purchaseRes.value.ok) {
        const data = await purchaseRes.value.json();
        const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
        setPendingPurchase(list.length);
      } else { setPendingPurchase(0); }
    });
  }, [accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Recent documents ────────────────────────────────────────────────────
  useEffect(() => {
    if (!accessToken) return;
    setDocsLoading(true);
    fetch(`${DOCUMENT_API}/documents/recent`, { headers: authHeaders() })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(result => setRecentDocuments(result.success ? (result.data || []) : []))
      .catch(() => setRecentDocuments([]))
      .finally(() => setDocsLoading(false));
  }, [accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived data ─────────────────────────────────────────────────────────
  const { salutation, name } = useMemo(
    () => getGreeting(user?.firstName || user?.name || ''),
    [user]
  );

  const filteredModules = useMemo(() => {
    const accessible = ALL_MODULES.filter(m => canAccessPath(m.path));
    if (!searchQuery.trim()) return accessible;
    const q = searchQuery.toLowerCase();
    return accessible.filter(
      m => m.label.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)
    );
  }, [searchQuery, canAccessPath]);

  const dismissAnnouncement = () => {
    localStorage.setItem(ANNOUNCEMENT_KEY, 'true');
    setAnnouncementVisible(false);
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="dashboard-root">
      <Sidebar />

      <header className="dashboard-header">
        <div className="dashboard-header__inner">
          <h1 className="dashboard-title">Ana Sayfa</h1>
          <div className="dashboard-header__right">
            <MobileNav
              isOpen={mobileMenuOpen}
              onToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            />
          </div>
        </div>
      </header>

      <main className="dashboard-body">

        {/* ── Welcome ───────────────────────────────────────────────── */}
        <div className="dashboard-welcome animate-fadeInUp delay-100">
          <p className="dashboard-greeting">
            {salutation},&nbsp;<span>{name || 'Hoş Geldiniz'}</span> 👋
          </p>
          <p className="dashboard-date">{formatDate()}</p>
        </div>

        {/* ── Announcement ──────────────────────────────────────────── */}
        {announcementVisible && (
          <div className="dashboard-announcement animate-fadeInUp delay-150">
            <div className="dashboard-announcement__text">
              <BellIcon size={16} className="dashboard-announcement__icon" />
              <span>{ANNOUNCEMENT_TEXT}</span>
            </div>
            <button
              className="dashboard-announcement__close"
              onClick={dismissAnnouncement}
              aria-label="Duyuruyu kapat"
            >
              <XIcon size={16} />
            </button>
          </div>
        )}

        {/* ── Quick Search ──────────────────────────────────────────── */}
        <div className="dashboard-search animate-fadeInUp delay-200">
          <SearchIcon size={16} className="dashboard-search__icon" />
          <input
            type="text"
            className="dashboard-search__input"
            placeholder="Modüle hızlıca git… (ör: stok, satış)"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {/* ── Chatbot Hero ──────────────────────────────────────────── */}
        <div
          className="chatbot-hero-card animate-fadeInUp delay-200"
          onClick={() => navigate('/chatbot')}
          role="button"
          tabIndex={0}
          onKeyDown={e => e.key === 'Enter' && navigate('/chatbot')}
        >
          <div className="chatbot-hero-card__icon">
            <SparklesIcon size={28} />
          </div>
          <div className="chatbot-hero-card__content">
            <p className="chatbot-hero-card__title">KobERP AI Asistanı</p>
            <p className="chatbot-hero-card__desc">
              Doğal dil ile sorgu yapın, raporlar alın, modüller arasında hızlıca bilgiye ulaşın
            </p>
          </div>
          <ArrowRightIcon size={22} className="chatbot-hero-card__arrow" />
        </div>

        {/* ── Module Cards ──────────────────────────────────────────── */}
        <section>
          <div className="modules-section__header">
            <span className="modules-section__title">Modüller</span>
            <span className="modules-section__count">
              {filteredModules.length} modül erişilebilir
            </span>
          </div>

          {filteredModules.length === 0 ? (
            <div className="dashboard-empty-state">
              "{searchQuery}" ile eşleşen modül bulunamadı
            </div>
          ) : (
            <div className="modules-grid">
              {filteredModules.map((mod, i) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.id}
                    className={`module-card module-card--${mod.color} animate-fadeInUp`}
                    style={{ animationDelay: `${100 + i * 40}ms` }}
                    onClick={() => navigate(mod.path)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && navigate(mod.path)}
                  >
                    <div className="module-card__icon-wrapper">
                      <Icon size={22} />
                    </div>
                    <p className="module-card__title">{mod.label}</p>
                    <p className="module-card__desc">{mod.description}</p>
                    <ArrowRightIcon size={16} className="module-card__arrow" />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Bottom Grid ───────────────────────────────────────────── */}
        <div className="dashboard-bottom-grid">

          {/* Left: Pending items */}
          <div className="dashboard-card animate-fadeInLeft">
            <h3 className="panel-title">Bekleyen İşler</h3>
            <div className="pending-grid">

              <div className="pending-card">
                <span
                  className="pending-card__count"
                  style={{ color: pendingExpense > 0 ? '#FBBF24' : '#34D399' }}
                >
                  {pendingExpense ?? '—'}
                </span>
                <span className="pending-card__label">Onay Bekleyen<br />Masraf Formu</span>
                <span className={`pending-card__badge ${pendingExpense > 0 ? 'pending-card__badge--warn' : 'pending-card__badge--ok'}`}>
                  {pendingExpense > 0 ? 'Dikkat' : 'Temiz'}
                </span>
              </div>

              <div className="pending-card">
                <span
                  className="pending-card__count"
                  style={{ color: openTickets > 0 ? '#F87171' : '#34D399' }}
                >
                  {openTickets ?? '—'}
                </span>
                <span className="pending-card__label">Açık<br />Servis Talebi</span>
                <span className={`pending-card__badge ${openTickets > 0 ? 'pending-card__badge--error' : 'pending-card__badge--ok'}`}>
                  {openTickets > 0 ? 'Açık' : 'Temiz'}
                </span>
              </div>

              <div className="pending-card">
                <span
                  className="pending-card__count"
                  style={{ color: fleetAlerts > 0 ? '#FB923C' : '#34D399' }}
                >
                  {fleetAlerts ?? '—'}
                </span>
                <span className="pending-card__label">Filo<br />Uyarısı</span>
                <span className={`pending-card__badge ${fleetAlerts > 0 ? 'pending-card__badge--warn' : 'pending-card__badge--ok'}`}>
                  {fleetAlerts > 0 ? 'Uyarı' : 'Normal'}
                </span>
              </div>

              <div className="pending-card">
                <span
                  className="pending-card__count"
                  style={{ color: pendingPurchase > 0 ? '#38BDF8' : '#34D399' }}
                >
                  {pendingPurchase ?? '—'}
                </span>
                <span className="pending-card__label">Bekleyen<br />Satın Alma</span>
                <span className={`pending-card__badge ${pendingPurchase > 0 ? 'pending-card__badge--info' : 'pending-card__badge--ok'}`}>
                  {pendingPurchase > 0 ? 'Bekliyor' : 'Temiz'}
                </span>
              </div>

            </div>
          </div>

          {/* Right: Recent docs + Activity */}
          <div className="dashboard-right-stack">

            {/* Recent Documents */}
            <div className="dashboard-card animate-fadeInRight">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <h3 className="panel-title">Son Dokümanlar</h3>
                <button
                  className="btn-icon"
                  onClick={() => navigate('/dokumanlar')}
                  title="Tüm dokümanları gör"
                  style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 8 }}
                >
                  Tümü
                </button>
              </div>

              {docsLoading ? (
                <div className="dashboard-empty-state">Yükleniyor…</div>
              ) : recentDocuments.length === 0 ? (
                <div className="dashboard-empty-state">Henüz doküman yüklenmemiş</div>
              ) : (
                <div className="document-list">
                  {recentDocuments.slice(0, 5).map(doc => (
                    <div
                      key={doc.id}
                      className="document-item"
                      style={{ cursor: 'default' }}
                    >
                      <span className="document-item__icon">
                        <FileTextIcon size={16} />
                      </span>
                      <div className="document-item__info">
                        <p className="document-item__title">
                          {doc.fileName || doc.originalFileName}
                        </p>
                        <p className="document-item__time">
                          {new Date(doc.uploadedAt || doc.createdAt).toLocaleDateString('tr-TR', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Activity Feed */}
            <div className="dashboard-card animate-fadeInRight">
              <h3 className="panel-title">Son Aktivite</h3>
              {recentDocuments.length === 0 ? (
                <div className="dashboard-empty-state">Henüz aktivite yok</div>
              ) : (
                <div className="activity-feed">
                  {recentDocuments.slice(0, 6).map(doc => (
                    <div key={doc.id} className="activity-item">
                      <div className="activity-item__icon">
                        <FileTextIcon size={14} />
                      </div>
                      <div className="activity-item__body">
                        <p className="activity-item__text">
                          {doc.fileName || doc.originalFileName} yüklendi
                        </p>
                        <p className="activity-item__time">
                          <ClockIcon size={11} style={{ display: 'inline', marginRight: 3 }} />
                          {new Date(doc.uploadedAt || doc.createdAt).toLocaleDateString('tr-TR', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

      </main>
    </div>
  );
};

export default FinancialDashboard;


