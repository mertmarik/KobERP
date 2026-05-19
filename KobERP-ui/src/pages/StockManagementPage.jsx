import { useState, useEffect } from 'react';
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  SearchIcon,
  PackageIcon,
  XIcon,
  MinusIcon,
  PlusCircleIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  LoaderIcon,
  BarChart3Icon,
  ArrowDownCircleIcon,
  ArrowUpCircleIcon,
  ClipboardListIcon,
  FilterIcon,
  RefreshCwIcon,
  HashIcon,
  HistoryIcon,
  ChevronRightIcon,
  AlertTriangleIcon,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

// ─── Enum Mappings ─────────────────────────────────────────────────────────────

const MOVEMENT_TYPE_MAP = { GIRIS: 'Giriş', CIKIS: 'Çıkış', SAYIM_DUZELTME: 'Sayım Düzeltmesi' };
const MOVEMENT_TYPE_REVERSE = { 'Giriş': 'GIRIS', 'Çıkış': 'CIKIS', 'Sayım Düzeltmesi': 'SAYIM_DUZELTME' };
const COUNT_STATUS_MAP = { IN_PROGRESS: 'Devam Ediyor', COMPLETED: 'Tamamlandı' };

// ─── Helpers ──────────────────────────────────────────────────────────────────

const movementMeta = {
  'Giriş':             { bg: 'bg-[#064e3b]',  text: 'text-[#34d399]',  icon: ArrowDownCircleIcon },
  'Çıkış':            { bg: 'bg-[#450a0a]',  text: 'text-[#f87171]',  icon: ArrowUpCircleIcon },
  'Sayım Düzeltmesi': { bg: 'bg-[#422006]',  text: 'text-[#fbbf24]',  icon: ClipboardListIcon },
};

const statusStyles = {
  normal: { label: 'Yeterli', cls: 'bg-[#064e3b] text-[#34d399]' },
  low:    { label: 'Kritik',  cls: 'bg-[#450a0a] text-[#f87171]' },
  over:   { label: 'Fazla',   cls: 'bg-[#0c4a6e] text-[#38bdf8]' },
};

const countStatusStyle = {
  'Tamamlandı':   'bg-[#064e3b] text-[#34d399]',
  'Devam Ediyor': 'bg-[#422006] text-[#fbbf24]',
  'Beklemede':    'bg-[#1e293b] text-[#94a3b8]',
};

const StockManagementPage = () => {
  const { accessToken, user } = useAuth();
  const API_BASE_URL = import.meta.env.VITE_API_STOCK_URL || 'http://localhost:8082/api';
  const AI_API_BASE_URL = import.meta.env.VITE_API_AI_URL || 'http://localhost:8004';

  // ── Tab ────────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('list');

  // ── Stok Listesi ───────────────────────────────────────────────────────────
  const [stocks, setStocks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedStock, setSelectedStock] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);
  const [formData, setFormData] = useState({
    stockCode: '',
    name: '',
    quantity: '',
    unit: '',
    unitPrice: '',
    type: '',
    supplier: '',
    minStockLevel: '',
    maxStockLevel: '',
    barcode: '',
    description: '',
    location: '',
    productType: 'DIGER',
    isActive: true,
  });

  // ── Stok Hareketleri ───────────────────────────────────────────────────────
  const [movements, setMovements] = useState([]);
  const [movementFilter, setMovementFilter] = useState('Tümü');
  const [movementSearch, setMovementSearch] = useState('');
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [movementForm, setMovementForm] = useState({ stockItemId: '', movementType: 'Giriş', quantity: '', unit: '', documentNo: '', description: '' });
  const [movementSummary, setMovementSummary] = useState(null);
  // ── Otomatik Oluşturulan Stoklar (düzenleme uyarısı) ─────────────────────────
  const [autoCreatedStocks, setAutoCreatedStocks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('koberp_auto_created_stocks') || '[]'); }
    catch { return []; }
  });
  const dismissAutoCreated = (stockCode) => {
    const updated = autoCreatedStocks.filter(s => s.stockCode !== stockCode);
    setAutoCreatedStocks(updated);
    localStorage.setItem('koberp_auto_created_stocks', JSON.stringify(updated));
  };
  const dismissAllAutoCreated = () => {
    setAutoCreatedStocks([]);
    localStorage.removeItem('koberp_auto_created_stocks');
  };
  // ── Stok Sayım ─────────────────────────────────────────────────────────
  const [counts, setCounts] = useState([]);
  const [selectedCount, setSelectedCount] = useState(null);

  // Auth0 sub gibi görünen operator değerlerini isme çevir
  const formatOperator = (operator) => {
    if (!operator) return '—';
    // Mevcut kullanıcıyla eşleşiyorsa adını göster
    if (user?.id && operator === user.id) {
      const name = [user.firstName, user.lastName].filter(Boolean).join(' ');
      return name || user.email || operator;
    }
    // Auth0 / OAuth2 ID formatına benziyor mu?
    if (/^[a-zA-Z0-9_-]+\|/.test(operator)) {
      // ID'nin pipe sonrasındaki kısmı sayısal/anlamsızsa email ya da generic göster
      return user?.email || 'Sistem Kullanıcısı';
    }
    return operator;
  };

  // ── Load ────────────────────────────────────────────────────────────────────
  useEffect(() => { fetchStocks(); }, []);
  useEffect(() => {
    if (activeTab === 'movements') { fetchMovements(); fetchMovementSummary(); }
    else if (activeTab === 'count') { fetchCounts(); }
    else if (activeTab === 'analyses') { fetchAnalysisHistory(); }
  }, [activeTab]);
  useEffect(() => {
    if (activeTab === 'movements') { fetchMovements(); }
  }, [movementFilter]);


  const fetchAnalysisHistory = async () => {
    if (!accessToken) return;
    setIsHistoryLoading(true);
    try {
      const res = await fetch(`${AI_API_BASE_URL}/api/v1/stock_analyze/history`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (!res.ok) throw new Error('Geçmiş alınamadı');
      const data = await res.json();
      setAnalysisHistory(data);
    } catch (err) {
      console.error('Analysis history error:', err);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const generateStockCode = () => `STK-${String(stocks.length + 1).padStart(4, '0')}`;

  // ── API: Stok Listesi ────────────────────────────────────────────────────────
  const fetchStocks = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/stock-items`, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Stoklar yüklenemedi');
      const data = await response.json();
      // Stok kodu yoksa otomatik üret (backend hazır olmadan önce geçici)
      const withCodes = data.map((s, i) => ({ ...s, stockCode: s.stockCode || `STK-${String(i + 1).padStart(4, '0')}` }));
      setStocks(withCodes);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const createStock = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const payload = {
        stockCode: formData.stockCode || generateStockCode(),
        name: formData.name,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        unitPrice: Number(formData.unitPrice),
        type: formData.type,
        supplier: formData.supplier,
        minStockLevel: Number(formData.minStockLevel),
        maxStockLevel: Number(formData.maxStockLevel),
        barcode: formData.barcode || null,
        description: formData.description || null,
        location: formData.location || null,
        productType: formData.productType || 'DIGER',
        isActive: formData.isActive,
      };
      const response = await fetch(`${API_BASE_URL}/stock-items`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Stok eklenemedi');
      const newStock = await response.json();
      setStocks(prev => [...prev, { ...newStock, stockCode: newStock.stockCode || payload.stockCode }]);
      setSuccessMessage('Stok başarıyla eklendi');
      setIsModalOpen(false);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStock = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const payload = {
        stockCode: formData.stockCode,
        name: formData.name,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        unitPrice: Number(formData.unitPrice),
        type: formData.type,
        supplier: formData.supplier,
        minStockLevel: Number(formData.minStockLevel),
        maxStockLevel: Number(formData.maxStockLevel),
        barcode: formData.barcode || null,
        description: formData.description || null,
        location: formData.location || null,
        productType: formData.productType || 'DIGER',
        isActive: formData.isActive,
      };
      const response = await fetch(`${API_BASE_URL}/stock-items/${selectedStock.id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Stok güncellenemedi');
      const updatedStock = await response.json();
      setStocks(prev => prev.map(s => s.id === updatedStock.id ? { ...updatedStock, stockCode: updatedStock.stockCode || formData.stockCode } : s));
      setSuccessMessage('Stok başarıyla güncellendi');
      setIsModalOpen(false);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteStock = async (id) => {
    if (!window.confirm('Bu stoğu silmek istediğinize emin misiniz?')) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/stock-items/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!response.ok) throw new Error('Stok silinemedi');
      setStocks(prev => prev.filter(s => s.id !== id));
      setSuccessMessage('Stok başarıyla silindi');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const increaseStock = async (id, amount = 1) => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/stock-items/${id}/increase`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: amount }),
      });
      if (!response.ok) throw new Error('Stok artırılamadı');
      const updated = await response.json();
      setStocks(prev => prev.map(s => s.id === updated.id ? { ...updated, stockCode: s.stockCode } : s));
      setSuccessMessage(`Stok ${amount} adet artırıldı`);
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) { setError(err.message); }
    finally { setIsLoading(false); }
  };

  const decreaseStock = async (id, amount = 1) => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/stock-items/${id}/decrease`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: amount }),
      });
      if (!response.ok) throw new Error('Stok azaltılamadı');
      const updated = await response.json();
      setStocks(prev => prev.map(s => s.id === updated.id ? { ...updated, stockCode: s.stockCode } : s));
      setSuccessMessage(`Stok ${amount} adet azaltıldı`);
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) { setError(err.message); }
    finally { setIsLoading(false); }
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const filteredStocks = stocks.filter(s =>
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.stockCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.supplier?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openAddModal = () => {
    setModalMode('add');
    setFormData({ stockCode: generateStockCode(), name: '', quantity: '', unit: '', unitPrice: '', type: '', supplier: '', minStockLevel: '', maxStockLevel: '', barcode: '', description: '', location: '', productType: 'DIGER', isActive: true });
    setIsModalOpen(true);
  };

  const openEditModal = (stock) => {
    setModalMode('edit');
    setSelectedStock(stock);
    setFormData({
      stockCode: stock.stockCode || '',
      name: stock.name, quantity: stock.quantity, unit: stock.unit, unitPrice: stock.unitPrice,
      type: stock.type, supplier: stock.supplier, minStockLevel: stock.minStockLevel || '',
      maxStockLevel: stock.maxStockLevel || '', barcode: stock.barcode || '',
      description: stock.description || '', location: stock.location || '', productType: stock.productType || 'DIGER', isActive: stock.isActive !== false,
    });
    setIsModalOpen(true);
  };

  // Form değişikliklerini yönet
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const totalStockValue = stocks.reduce((sum, s) => sum + (s.totalValue || s.quantity * s.unitPrice || 0), 0);

  const getStockStatus = (stock) => {
    if (!stock.minStockLevel && !stock.maxStockLevel) return 'normal';
    if (stock.quantity <= stock.minStockLevel) return 'low';
    if (stock.maxStockLevel && stock.quantity >= stock.maxStockLevel) return 'over';
    return 'normal';
  };

  // ── API: Stok Hareketleri ─────────────────────────────────────────────────
  const fetchMovements = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (movementFilter !== 'Tümü') params.append('movementType', MOVEMENT_TYPE_REVERSE[movementFilter]);
      if (movementSearch) params.append('search', movementSearch);
      params.append('size', '100');
      const response = await fetch(`${API_BASE_URL}/stock-movements?${params}`, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Hareketler yüklenemedi');
      const data = await response.json();
      const mapped = (data.content || []).map(m => ({
        ...m,
        movementType: MOVEMENT_TYPE_MAP[m.movementType] || m.movementType,
        date: m.movementDate,
      }));
      setMovements(mapped);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMovementSummary = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock-movements/summary`, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) return;
      const data = await response.json();
      setMovementSummary(data);
    } catch (err) {
      console.error('Movement summary error:', err);
    }
  };

  const fetchCounts = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/stock-counts`, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Sayımlar yüklenemedi');
      const data = await response.json();
      const mapped = (data.content || []).map(c => ({
        ...c,
        status: COUNT_STATUS_MAP[c.status] || c.status,
      }));
      setCounts(mapped);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCountDetail = async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock-counts/${id}`, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Sayım detayı yüklenemedi');
      const data = await response.json();
      setSelectedCount({
        ...data,
        status: COUNT_STATUS_MAP[data.status] || data.status,
        items: data.items || [],
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredMovements = movements.filter(m => {
    if (!movementSearch) return true;
    const search = movementSearch.toLowerCase();
    return m.stockCode?.toLowerCase().includes(search) ||
      m.productName?.toLowerCase().includes(search) ||
      m.documentNo?.toLowerCase().includes(search);
  });

  const handleMovementFormChange = (e) => {
    const { name, value } = e.target;
    setMovementForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAddMovement = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const selectedItem = stocks.find(s => s.id === Number(movementForm.stockItemId));
      const payload = {
        stockItemId: Number(movementForm.stockItemId),
        movementType: MOVEMENT_TYPE_REVERSE[movementForm.movementType],
        quantity: Number(movementForm.quantity),
        unit: movementForm.unit || selectedItem?.unit || '',
        documentNo: movementForm.documentNo || null,
        description: movementForm.description || null,
      };
      const response = await fetch(`${API_BASE_URL}/stock-movements`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Stok hareketi kaydedilemedi');
      setIsMovementModalOpen(false);
      setMovementForm({ stockItemId: '', movementType: 'Giriş', quantity: '', unit: '', documentNo: '', description: '' });
      setSuccessMessage('Stok hareketi kaydedildi');
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchMovements();
      fetchMovementSummary();
      fetchStocks();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ── API: Stok Sayım ──────────────────────────────────────────────────────
  const handleNewCount = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/stock-counts`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ warehouse: 'Ana Depo' }),
      });
      if (!response.ok) throw new Error('Sayım başlatılamadı');
      setSuccessMessage('Yeni sayım başlatıldı');
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchCounts();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Analiz fonksiyonu - Gerçek API ile
  const handleAnalyzeStock = async () => {
    if (!accessToken) {
      setError('Analiz için giriş yapmalısınız');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnalysisResult(null);
    
    try {
      const response = await fetch(`${AI_API_BASE_URL}/api/v1/stock_analyze`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || 'Analiz başarısız oldu');
      }

      const data = await response.json();
      setAnalysisResult(data);
      setIsAnalysisModalOpen(true);
    } catch (err) {
      console.error('Stock analysis error:', err);
      setError(err.message || 'Stok analizi yapılırken bir hata oluştu');
      setTimeout(() => setError(null), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="dashboard-root">
      <Sidebar />

      <div className="stock-container">
        {/* ── Header ── */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon"><PackageIcon size={28} /></div>
              <div>
                <h1 className="stock-title">Stok İşlemleri</h1>
                <p className="stock-subtitle">
                  Toplam {stocks.length} ürün &bull; Değer: ₺{totalStockValue.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* ── Alerts ── */}
        {error && (
          <div className="alert alert--error">
            <AlertCircleIcon size={20} /><span>{error}</span>
            <button onClick={() => setError(null)} className="alert-close"><XIcon size={16} /></button>
          </div>
        )}
        {successMessage && (
          <div className="alert alert--success">
            <CheckCircleIcon size={20} /><span>{successMessage}</span>
            <button onClick={() => setSuccessMessage(null)} className="alert-close"><XIcon size={16} /></button>
          </div>
        )}
        {autoCreatedStocks.length > 0 && (
          <div style={{ margin: '0 24px 16px', padding: '14px 16px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.4)', borderRadius: '10px', color: '#FCD34D' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <AlertCircleIcon size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#F59E0B' }} />
                <div>
                  <div style={{ fontWeight: '700', fontSize: '13px', marginBottom: '6px' }}>
                    Satın alma işleminden otomatik oluşturulan stok kalemleri düzenleme gerektirir:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {autoCreatedStocks.map(s => (
                      <span key={s.stockCode} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(245,158,11,0.2)', borderRadius: '6px', padding: '3px 10px', fontSize: '12px', fontFamily: 'monospace', fontWeight: '600' }}>
                        {s.stockCode} — {s.name}
                        <button onClick={() => dismissAutoCreated(s.stockCode)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F59E0B', padding: 0, lineHeight: 1 }}>&#x2715;</button>
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: '11px', marginTop: '6px', opacity: 0.75 }}>Bu kalemler varsayılan değerlerle oluşturulmuştur. Lütfen fiyat, kategori ve stok seviyelerini güncelleyin.</div>
                </div>
              </div>
              <button onClick={dismissAllAutoCreated} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F59E0B', flexShrink: 0, padding: '2px' }}><XIcon size={16} /></button>
            </div>
          </div>
        )}

        {/* ── Tabs ── */}
        <div style={{ padding: '0 24px' }}>
          <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid rgba(148,163,184,0.15)', marginBottom: '24px' }}>
            {[
              { key: 'list',      label: 'Stok Listesi',      icon: PackageIcon       },
              { key: 'movements', label: 'Stok Hareketleri',  icon: RefreshCwIcon     },
              { key: 'count',     label: 'Stok Sayım',        icon: ClipboardListIcon },
              { key: 'analyses',  label: 'Analizler',          icon: HistoryIcon       },
            ].map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setActiveTab(key)} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer',
                fontWeight: activeTab === key ? '600' : '400',
                color: activeTab === key ? '#14B8A6' : '#94A3B8',
                borderBottom: activeTab === key ? '2px solid #14B8A6' : '2px solid transparent',
                marginBottom: '-2px', fontSize: '14px', transition: 'all .15s',
              }}>
                <Icon size={16} />{label}
              </button>
            ))}
          </div>
        </div>

        <main className="stock-main">

          {/* ══════════════ TAB 1: STOK LİSTESİ ══════════════ */}
          {activeTab === 'list' && (
            <>
              <div className="stock-toolbar">
                <div className="stock-search">
                  <SearchIcon size={20} className="stock-search__icon" />
                  <input type="text" placeholder="Stok kodu, adı veya tedarikçi ara..." value={searchTerm} onChange={handleSearchChange} className="stock-search__input" />
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button onClick={handleAnalyzeStock} className="btn-analyze-stock" disabled={isLoading}>
                    <BarChart3Icon size={20} /><span>Stok Analizi</span>
                  </button>
                  <button onClick={openAddModal} className="btn-add-stock">
                    <PlusIcon size={20} /><span>Yeni Stok Ekle</span>
                  </button>
                </div>
              </div>

              {isLoading && (
                <div className="loading-state"><LoaderIcon size={48} className="spinner" /><p>Yükleniyor...</p></div>
              )}

              <div className="stock-table-container">
                <table className="stock-table">
                  <thead>
                    <tr>
                      <th>Stok Kodu</th>
                      <th>Malzeme Adı</th>
                      <th>Miktar</th>
                      <th>Birim</th>
                      <th>Birim Fiyat</th>
                      <th>Toplam Değer</th>
                      <th>Tür</th>
                      <th>Tedarikçi</th>
                      <th>Durum</th>
                      <th>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStocks.length === 0 ? (
                      <tr><td colSpan="10" className="stock-table__empty">{isLoading ? 'Yükleniyor...' : 'Stok bulunamadı'}</td></tr>
                    ) : filteredStocks.map((stock) => {
                      const st = statusStyles[getStockStatus(stock)];
                      return (
                        <tr key={stock.id} className={`stock-row--${getStockStatus(stock)}`}>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>
                              <HashIcon size={11} />{stock.stockCode}
                            </span>
                          </td>
                          <td className="stock-table__name">
                            {stock.name}
                            {stock.barcode && <span className="stock-barcode">{stock.barcode}</span>}
                          </td>
                          <td className={`stock-quantity--${getStockStatus(stock)}`}>{stock.quantity}</td>
                          <td>{stock.unit}</td>
                          <td>₺{stock.unitPrice?.toFixed(2)}</td>
                          <td className="stock-table__total">₺{(stock.totalValue || stock.quantity * stock.unitPrice)?.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                          <td><span className="stock-type-badge">{stock.type}</span></td>
                          <td className="stock-table__supplier">{stock.supplier}</td>
                          <td>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${st.cls}`}>{st.label}</span>
                          </td>
                          <td>
                            <div className="stock-actions">
                              <button onClick={() => decreaseStock(stock.id)} className="stock-action-btn stock-action-btn--decrease" title="Stok Azalt" disabled={isLoading}><MinusIcon size={16} /></button>
                              <button onClick={() => increaseStock(stock.id)} className="stock-action-btn stock-action-btn--increase" title="Stok Artır" disabled={isLoading}><PlusCircleIcon size={16} /></button>
                              <button onClick={() => openEditModal(stock)} className="stock-action-btn stock-action-btn--edit" title="Düzenle"><EditIcon size={16} /></button>
                              <button onClick={() => deleteStock(stock.id)} className="stock-action-btn stock-action-btn--delete" title="Sil" disabled={isLoading}><TrashIcon size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════════ TAB 2: STOK HAREKETLERİ ══════════════ */}
          {activeTab === 'movements' && (
            <>
              <div className="stock-toolbar">
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="stock-search" style={{ minWidth: '280px' }}>
                    <SearchIcon size={20} className="stock-search__icon" />
                    <input type="text" placeholder="Stok kodu, ürün adı veya belge no..." value={movementSearch} onChange={e => setMovementSearch(e.target.value)} className="stock-search__input" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FilterIcon size={16} style={{ color: '#94A3B8' }} />
                    {['Tümü', 'Giriş', 'Çıkış', 'Sayım Düzeltmesi'].map(f => (
                      <button key={f} onClick={() => setMovementFilter(f)} style={{
                        padding: '5px 12px', borderRadius: '20px', fontSize: '13px', border: '1px solid',
                        cursor: 'pointer', fontWeight: movementFilter === f ? '600' : '400',
                        background: movementFilter === f ? '#14B8A6' : 'rgba(31,41,55,0.6)',
                        color: movementFilter === f ? '#0F172A' : '#CBD5E1',
                        borderColor: movementFilter === f ? '#14B8A6' : 'rgba(148,163,184,0.2)', transition: 'all .15s',
                      }}>{f}</button>
                    ))}
                  </div>
                </div>
                <button onClick={() => setIsMovementModalOpen(true)} className="btn-add-stock">
                  <PlusIcon size={20} /><span>Yeni Hareket Ekle</span>
                </button>
              </div>

              {/* Summary cards */}
              <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {[
                  { label: 'Toplam Hareket', value: movementSummary?.totalMovements ?? 0, color: '#5EEAD4', bg: 'rgba(94,234,212,0.1)' },
                  { label: 'Giriş', value: movementSummary?.totalInbound ?? 0, color: '#34D399', bg: 'rgba(52,211,153,0.1)' },
                  { label: 'Çıkış', value: movementSummary?.totalOutbound ?? 0, color: '#F87171', bg: 'rgba(248,113,113,0.1)' },
                  { label: 'Sayım Düzeltmeleri', value: movementSummary?.totalCountAdjustments ?? 0, color: '#FBBF24', bg: 'rgba(251,191,36,0.1)' },
                ].map(c => (
                  <div key={c.label} style={{ background: c.bg, borderRadius: '10px', padding: '14px 20px', flex: '1', minWidth: '120px', border: '1px solid rgba(148,163,184,0.1)' }}>
                    <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '4px' }}>{c.label}</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: c.color }}>{c.value}</div>
                  </div>
                ))}
              </div>

              <div className="stock-table-container">
                <table className="stock-table">
                  <thead>
                    <tr>
                      <th>Stok Kodu</th>
                      <th>Ürün Adı</th>
                      <th>Hareket Tipi</th>
                      <th>Miktar</th>
                      <th>Birim</th>
                      <th>İşlemi Yapan</th>
                      <th>Tarih</th>
                      <th>Belge No</th>
                      <th>Açıklama</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMovements.length === 0 ? (
                      <tr><td colSpan="9" className="stock-table__empty">Hareket bulunamadı</td></tr>
                    ) : filteredMovements.map(m => {
                      const mc = movementMeta[m.movementType] || movementMeta['Giriş'];
                      const MIcon = mc.icon;
                      const displayQty = m.movementType === 'Çıkış' ? -Math.abs(m.quantity) : m.quantity;
                      return (
                        <tr key={m.id}>
                          <td>
                            <span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{m.stockCode}</span>
                          </td>
                          <td style={{ fontWeight: '500' }}>{m.productName}</td>
                          <td>
                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${mc.bg} ${mc.text}`}>
                              <MIcon size={12} />{m.movementType}
                            </span>
                          </td>
                          <td style={{ fontWeight: '700', color: displayQty > 0 ? '#34D399' : displayQty < 0 ? '#F87171' : '#FBBF24' }}>
                            {displayQty > 0 ? '+' : ''}{displayQty}
                          </td>
                          <td>{m.unit}</td>
                          <td>{formatOperator(m.operator)}</td>
                          <td style={{ whiteSpace: 'nowrap', fontSize: '13px', color: '#94A3B8' }}>
                            {new Date(m.date).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td>
                            <span style={{ fontFamily: 'monospace', fontSize: '12px', background: 'rgba(148,163,184,0.1)', padding: '2px 6px', borderRadius: '4px', color: '#CBD5E1' }}>{m.documentNo}</span>
                          </td>
                          <td style={{ fontSize: '13px', color: '#94A3B8', maxWidth: '200px' }}>{m.description}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════════ TAB 3: STOK SAYIM ══════════════ */}
          {activeTab === 'count' && (
            <>
              <div className="stock-toolbar">
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#F9FAFB' }}>Sayım Listeleri</h2>
                <button onClick={handleNewCount} className="btn-add-stock">
                  <PlusIcon size={20} /><span>Yeni Sayım Başlat</span>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: selectedCount && selectedCount.items.length > 0 ? '1fr 1fr' : '1fr', gap: '20px' }}>
                <div className="stock-table-container">
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>Sayım No</th>
                        <th>Depo</th>
                        <th>Tarih</th>
                        <th>Sayımı Yapan</th>
                        <th>Kalem Sayısı</th>
                        <th>Fark</th>
                        <th>Durum</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {counts.map(c => (
                        <tr key={c.id}
                          onClick={() => selectedCount?.id === c.id ? setSelectedCount(null) : fetchCountDetail(c.id)}
                          style={{ cursor: 'pointer', background: selectedCount?.id === c.id ? 'rgba(94,234,212,0.08)' : 'inherit' }}>
                          <td><span style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: '600' }}>{c.countNo}</span></td>
                          <td>{c.warehouse}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>{c.startDate}</td>
                          <td>{formatOperator(c.operator)}</td>
                          <td style={{ textAlign: 'center' }}>{c.totalItems}</td>
                          <td style={{ textAlign: 'center', fontWeight: '700', color: c.diffCount > 0 ? '#F87171' : '#34D399' }}>
                            {c.diffCount === null ? '—' : c.diffCount === 0 ? '✓ Fark Yok' : c.diffCount}
                          </td>
                          <td>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${countStatusStyle[c.status] || 'bg-[#1e293b] text-[#94a3b8]'}`}>{c.status}</span>
                          </td>
                          <td style={{ textAlign: 'center', color: '#5EEAD4', fontSize: '12px' }}>Detay ▶</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {selectedCount && selectedCount.items.length > 0 && (
                  <div style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', overflow: 'hidden', alignSelf: 'start' }}>
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(148,163,184,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: '#F9FAFB' }}>{selectedCount.countNo} — Fark Raporu</h3>
                      <button onClick={() => setSelectedCount(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={18} /></button>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                        <thead>
                              <tr style={{ background: 'rgba(15,23,42,0.8)' }}>
                                {['Stok Kodu', 'Ürün Adı', 'Beklenen', 'Sayılan', 'Fark'].map(h => (
                                  <th key={h} style={{ padding: '10px 16px', textAlign: h === 'Stok Kodu' || h === 'Ürün Adı' ? 'left' : 'right', fontWeight: '600', color: '#94A3B8', borderBottom: '1px solid rgba(148,163,184,0.15)' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {selectedCount.items.map((item, i) => (
                              <tr key={i} style={{ borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                                <td style={{ padding: '10px 16px', fontFamily: 'monospace', fontSize: '12px', color: '#5EEAD4' }}>{item.stockCode}</td>
                                <td style={{ padding: '10px 16px', color: '#E2E8F0' }}>{item.name}</td>
                                <td style={{ padding: '10px 16px', textAlign: 'right', color: '#E2E8F0' }}>{item.expected} {item.unit}</td>
                                <td style={{ padding: '10px 16px', textAlign: 'right', color: '#E2E8F0' }}>{item.counted} {item.unit}</td>
                                <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: '700', color: item.diff < 0 ? '#F87171' : item.diff > 0 ? '#34D399' : '#94A3B8' }}>
                                {item.diff > 0 ? '+' : ''}{item.diff}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ── Analizler Tab ── */}
          {activeTab === 'analyses' && (
            <div style={{ padding: '0 24px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HistoryIcon size={20} style={{ color: '#14B8A6' }} />
                  Analiz Geçmişi
                </h2>
                <button
                  onClick={fetchAnalysisHistory}
                  disabled={isHistoryLoading}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: 'rgba(20,184,166,0.15)', border: '1px solid rgba(20,184,166,0.3)', borderRadius: '8px', color: '#14B8A6', cursor: 'pointer', fontSize: '13px' }}
                >
                  <RefreshCwIcon size={14} className={isHistoryLoading ? 'spinner' : ''} />
                  Yenile
                </button>
              </div>

              {isHistoryLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px', color: '#94A3B8', gap: '12px' }}>
                  <LoaderIcon size={36} className="spinner" />
                  <p>Analizler yükleniyor...</p>
                </div>
              ) : analysisHistory.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#94A3B8' }}>
                  <HistoryIcon size={48} style={{ marginBottom: '16px', opacity: 0.4 }} />
                  <p style={{ fontSize: '16px' }}>Henüz analiz geçmişi bulunmuyor.</p>
                  <p style={{ fontSize: '13px', marginTop: '8px' }}>Stok Analizi yaptıktan sonra buraya kaydedilecek.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                  {analysisHistory.map(item => {
                    const dt = item.created_at ? new Date(item.created_at) : null;
                    const dateStr = dt ? dt.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }) : '-';
                    const timeStr = dt ? dt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedHistoryItem(item)}
                        style={{
                          background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(148,163,184,0.12)',
                          borderRadius: '12px', padding: '20px', cursor: 'pointer',
                          transition: 'border-color .2s, transform .15s',
                          position: 'relative', overflow: 'hidden',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(20,184,166,0.5)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(148,163,184,0.12)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <div>
                            <p style={{ fontSize: '13px', color: '#94A3B8', marginBottom: '2px' }}>{dateStr}</p>
                            <p style={{ fontSize: '12px', color: '#64748B' }}>{timeStr}</p>
                          </div>
                          <ChevronRightIcon size={18} style={{ color: '#14B8A6', flexShrink: 0 }} />
                        </div>

                        {item.analysis_summary && (
                          <p style={{ fontSize: '13px', color: '#CBD5E1', marginBottom: '14px', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {item.analysis_summary}
                          </p>
                        )}

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          <span style={{ padding: '3px 10px', background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.25)', borderRadius: '20px', fontSize: '11px', color: '#14B8A6' }}>
                            {item.stock_count} kalem
                          </span>
                          {item.critical_items_count > 0 && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '20px', fontSize: '11px', color: '#EF4444' }}>
                              <AlertTriangleIcon size={11} />
                              {item.critical_items_count} kritik
                            </span>
                          )}
                          {item.total_stock_value && (
                            <span style={{ padding: '3px 10px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', borderRadius: '20px', fontSize: '11px', color: '#60A5FA' }}>
                              {item.total_stock_value.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} TL
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ── Analiz Geçmişi Detay Modal ── */}
      {selectedHistoryItem && (
        <div className="modal-overlay" onClick={() => setSelectedHistoryItem(null)}>
          <div className="modal-content modal-content--large" onClick={e => e.stopPropagation()} style={{ maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HistoryIcon size={22} style={{ color: '#14B8A6' }} />
                Analiz Detayı
              </h2>
              <button onClick={() => setSelectedHistoryItem(null)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <div style={{ padding: '12px 24px', borderBottom: '1px solid rgba(148,163,184,0.12)', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', color: '#94A3B8' }}>
                {selectedHistoryItem.created_at ? new Date(selectedHistoryItem.created_at).toLocaleString('tr-TR') : ''}
              </span>
              <span style={{ padding: '3px 10px', background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.25)', borderRadius: '20px', fontSize: '11px', color: '#14B8A6' }}>
                {selectedHistoryItem.stock_count} stok kalemi
              </span>
              {selectedHistoryItem.critical_items_count > 0 && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '20px', fontSize: '11px', color: '#EF4444' }}>
                  <AlertTriangleIcon size={11} />
                  {selectedHistoryItem.critical_items_count} kritik kalem
                </span>
              )}
              {selectedHistoryItem.total_stock_value && (
                <span style={{ padding: '3px 10px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', borderRadius: '20px', fontSize: '11px', color: '#60A5FA' }}>
                  Toplam: {selectedHistoryItem.total_stock_value.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} TL
                </span>
              )}
            </div>
            <div className="analyze-result" style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
              <ReactMarkdown>{selectedHistoryItem.analysis_text}</ReactMarkdown>
            </div>
            <div className="modal-actions">
              <button onClick={() => setSelectedHistoryItem(null)} className="btn-submit">Kapat</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Stok Listesi Modal ── */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === 'add' ? 'Yeni Stok Ekle' : 'Stok Düzenle'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <form onSubmit={modalMode === 'add' ? createStock : updateStock} className="modal-form">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Stok Kodu *</label>
                  <input type="text" name="stockCode" value={formData.stockCode} onChange={handleInputChange} className="form-input" required style={{ fontFamily: 'monospace', fontWeight: '600' }} placeholder="Örn: STK-0001" />
                </div>
                <div className="form-group">
                  <label className="form-label">Malzeme Adı *</label>
                  <input type="text" name="name" value={formData.name} onChange={handleInputChange} className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Barkod</label>
                  <input type="text" name="barcode" value={formData.barcode} onChange={handleInputChange} className="form-input" placeholder="Opsiyonel" />
                </div>
                <div className="form-group">
                  <label className="form-label">Miktar *</label>
                  <input type="number" name="quantity" value={formData.quantity} onChange={handleInputChange} className="form-input" min="0" step="0.01" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Birim *</label>
                  <input type="text" name="unit" value={formData.unit} onChange={handleInputChange} className="form-input" placeholder="Örn: Adet, Kg, Litre" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Birim Fiyat (₺) *</label>
                  <input type="number" name="unitPrice" value={formData.unitPrice} onChange={handleInputChange} className="form-input" step="0.01" min="0.01" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Tür *</label>
                  <input type="text" name="type" value={formData.type} onChange={handleInputChange} className="form-input" placeholder="Örn: Hammadde, İnşaat" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Ürün Tipi *</label>
                  <select name="productType" value={formData.productType} onChange={handleInputChange} className="form-input" required>
                    <option value="HAMMADDE">Hammadde</option>
                    <option value="YARI_MAMUL">Yarı Mamul</option>
                    <option value="MAMUL">Mamul</option>
                    <option value="DIGER">Diğer</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tedarikçi *</label>
                  <input type="text" name="supplier" value={formData.supplier} onChange={handleInputChange} className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Konum</label>
                  <input type="text" name="location" value={formData.location} onChange={handleInputChange} className="form-input" placeholder="Depo konumu" />
                </div>
                <div className="form-group">
                  <label className="form-label">Min. Stok Seviyesi *</label>
                  <input type="number" name="minStockLevel" value={formData.minStockLevel} onChange={handleInputChange} className="form-input" min="0" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Maks. Stok Seviyesi *</label>
                  <input type="number" name="maxStockLevel" value={formData.maxStockLevel} onChange={handleInputChange} className="form-input" min="0" required />
                </div>
                <div className="form-group form-group--full">
                  <label className="form-label">Açıklama</label>
                  <textarea name="description" value={formData.description} onChange={handleInputChange} className="form-input" rows="3" placeholder="Opsiyonel açıklama..." />
                </div>
                <div className="form-group form-group--full">
                  <label className="form-checkbox">
                    <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleInputChange} />
                    <span>Aktif</span>
                  </label>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-cancel">İptal</button>
                <button type="submit" className="btn-submit" disabled={isLoading}>{isLoading ? 'İşleniyor...' : modalMode === 'add' ? 'Ekle' : 'Güncelle'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Stok Hareketi Modal ── */}
      {isMovementModalOpen && (
        <div className="modal-overlay" onClick={() => setIsMovementModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Yeni Stok Hareketi</h2>
              <button onClick={() => setIsMovementModalOpen(false)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <form onSubmit={handleAddMovement} className="modal-form">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Stok Kalemi *</label>
                  <select name="stockItemId" value={movementForm.stockItemId} onChange={handleMovementFormChange} className="form-input" required>
                    <option value="">Seçiniz...</option>
                    {stocks.map(s => <option key={s.id} value={s.id}>{s.stockCode} — {s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Hareket Tipi *</label>
                  <select name="movementType" value={movementForm.movementType} onChange={handleMovementFormChange} className="form-input" required>
                    <option>Giriş</option>
                    <option>Çıkış</option>
                    <option>Sayım Düzeltmesi</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Miktar *</label>
                  <input type="number" name="quantity" value={movementForm.quantity} onChange={handleMovementFormChange} className="form-input" min="0.01" step="0.01" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Birim</label>
                  <input type="text" name="unit" value={movementForm.unit} onChange={handleMovementFormChange} className="form-input" placeholder="Adet, Kg, Metre..." />
                </div>
                <div className="form-group">
                  <label className="form-label">Belge No (Fatura / İrsaliye)</label>
                  <input type="text" name="documentNo" value={movementForm.documentNo} onChange={handleMovementFormChange} className="form-input" placeholder="Örn: IRB-2026-0001" />
                </div>
                <div className="form-group form-group--full">
                  <label className="form-label">Açıklama</label>
                  <textarea name="description" value={movementForm.description} onChange={handleMovementFormChange} className="form-input" rows="2" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setIsMovementModalOpen(false)} className="btn-cancel">İptal</button>
                <button type="submit" className="btn-submit" disabled={isLoading}>{isLoading ? 'Kaydediliyor...' : 'Kaydet'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Analiz Modal ── */}
      {isAnalysisModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAnalysisModalOpen(false)}>
          <div className="modal-content modal-content--large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center' }}>
                <BarChart3Icon size={24} style={{ marginRight: '8px' }} />Stok Analiz Raporu
              </h2>
              <button onClick={() => setIsAnalysisModalOpen(false)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <div className="analyze-result">
              {analysisResult ? (
                <>
                  <div className="analyze-stats-header">
                    <div className="analyze-stat-badge">
                      <span className="analyze-stat-label">Stok Kalemleri</span>
                      <span className="analyze-stat-value">{analysisResult.stock_count}</span>
                    </div>
                    <div className="analyze-stat-badge">
                      <span className="analyze-stat-label">Satış Kayıtları</span>
                      <span className="analyze-stat-value">{analysisResult.sales_count}</span>
                    </div>
                  </div>
                  <div className="markdown-content"><ReactMarkdown>{analysisResult.analysis}</ReactMarkdown></div>
                </>
              ) : (
                <div className="loading-state">
                  <LoaderIcon size={48} className="spinner" /><p>Stok analizi yapılıyor...</p>
                </div>
              )}
              <div className="modal-actions">
                <button onClick={() => setIsAnalysisModalOpen(false)} className="btn-submit">Kapat</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockManagementPage;