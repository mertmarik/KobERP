import { useState, useEffect, useMemo } from 'react';
import { 
  ShoppingCartIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  LoaderIcon,
  PackageIcon,
  DollarSignIcon,
  FileTextIcon,
  UploadIcon,
  Trash2Icon,
  EditIcon,
  BarChart3Icon,
  TrendingUpIcon,
  UserIcon,
  ListIcon,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const SalesPage = () => {
  const { accessToken, user } = useAuth();
  const STOCK_API_BASE_URL = import.meta.env.VITE_API_STOCK_URL || 'http://localhost:8082/api';
  const SALES_API_BASE_URL = import.meta.env.VITE_API_SALES_URL || 'http://localhost:8086/api';
  const DOCUMENT_API_BASE_URL = import.meta.env.VITE_API_DOCUMENT_URL || 'http://localhost:8081';

  // State
  const [stocks, setStocks] = useState([]);
  const [sales, setSales] = useState([]); // Mock satışlar
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [activeTab, setActiveTab] = useState('sales');
  
  const [saleFormData, setSaleFormData] = useState({
    stockId: '',
    stockName: '',
    quantity: 1,
    unitPrice: 0,
    salePrice: 0,
    totalPrice: 0,
    customerName: '',
    customerPhone: '',
    salesRep: '',
    notes: '',
    documentFile: null
  });

  // Fetch stocks and sales on mount
  useEffect(() => {
    if (accessToken) {
      fetchStocks();
    }
  }, [accessToken]);

  // Fetch sales when stocks are loaded
  useEffect(() => {
    if (accessToken && stocks.length > 0) {
      fetchSales();
    }
  }, [stocks.length]);

  const fetchStocks = async () => {
    if (!accessToken) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Fetching stocks from:', `${STOCK_API_BASE_URL}/stock-items`);
      const response = await fetch(`${STOCK_API_BASE_URL}/stock-items`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Stock response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Stock fetch error response:', errorText);
        throw new Error('Stoklar yüklenemedi');
      }

      const data = await response.json();
      console.log('Stocks received:', data);
      
      // Stok verilerine satış fiyatı ekle (mock - %20 kar marjı)
      const stocksWithSalePrice = data.map(stock => ({
        ...stock,
        salePrice: stock.unitPrice ? stock.unitPrice * 1.2 : 0
      }));
      
      console.log('Stocks with sale price:', stocksWithSalePrice);
      setStocks(stocksWithSalePrice || []);
    } catch (err) {
      console.error('Fetch stocks error:', err);
      setError(err.message);
      // Hata durumunda boş array
      setStocks([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSales = async () => {
    if (!accessToken) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Fetching sales from:', `${SALES_API_BASE_URL}/sales`);
      const response = await fetch(`${SALES_API_BASE_URL}/sales`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Sales response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Sales fetch error response:', errorText);
        throw new Error('Satışlar yüklenemedi');
      }

      const data = await response.json();
      console.log('Sales received:', data);
      
      // Backend'den gelen satışları stock bilgileriyle birleştir
      const salesWithStockInfo = data.map(sale => {
        const stock = stocks.find(s => s.id === sale.stockId);
        return {
          ...sale,
          stockName: stock?.name || 'Bilinmeyen Ürün',
          unitPrice: stock?.unitPrice || 0,
          saleDate: sale.lastSaleDate ? new Date(sale.lastSaleDate) : new Date(),
          quantity: parseInt(sale.saleQuantity) || 0,
          totalPrice: sale.salePrice * parseInt(sale.saleQuantity || 0),
          hasDocument: sale.documentUploaded || false,
          salesRep: sale.salesRep || ''
        };
      });
      
      setSales(salesWithStockInfo || []);
    } catch (err) {
      console.error('Fetch sales error:', err);
      setError(err.message);
      setSales([]);
    } finally {
      setIsLoading(false);
    }
  };

  const uploadSaleDocument = async (saleId, file) => {
    if (!accessToken || !file) return;

    setIsLoading(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const queryParams = new URLSearchParams();
      queryParams.append('category', 'Satış');
      queryParams.append('description', `Satış No: ${saleId} - Satış fişi/faturası`);

      const response = await fetch(`${DOCUMENT_API_BASE_URL}/documents/upload?${queryParams}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Doküman yüklenirken bir hata oluştu');
      }

      const result = await response.json();
      if (result.success) {
        setSuccessMessage('Satış dokümanı başarıyla yüklendi!');
        // Mock sales'te hasDocument'i güncelle
        setSales(prev => prev.map(sale => 
          sale.id === saleId ? { ...sale, hasDocument: true } : sale
        ));
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error(result.error || 'Doküman yüklenemedi');
      }
    } catch (err) {
      console.error('Upload document error:', err);
      setError(err.message);
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStockSelect = (e) => {
    const stockId = e.target.value;
    const stock = stocks.find(s => s.id === parseInt(stockId));
    
    if (stock) {
      const salePrice = stock.salePrice || stock.unitPrice * 1.2 || 0;
      setSaleFormData(prev => ({
        ...prev,
        stockId: stock.id,
        stockName: stock.name,
        unitPrice: stock.unitPrice || 0,
        salePrice: salePrice,
        totalPrice: prev.quantity * salePrice
      }));
    }
  };

  const handleQuantityChange = (quantity) => {
    const qty = Math.max(1, parseInt(quantity) || 1);
    setSaleFormData(prev => ({
      ...prev,
      quantity: qty,
      totalPrice: qty * prev.salePrice
    }));
  };

  const handleSalePriceChange = (price) => {
    const salePrice = parseFloat(price) || 0;
    setSaleFormData(prev => ({
      ...prev,
      salePrice: salePrice,
      totalPrice: prev.quantity * salePrice
    }));
  };

  const handleCreateSale = async (e) => {
    e.preventDefault();
    
    if (!saleFormData.stockId) {
      setError('Lütfen bir ürün seçin');
      return;
    }

    if (!accessToken) {
      setError('Oturum bilgisi bulunamadı');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Backend'e gönderilecek satış verisi
      const saleRequest = {
        stockId: saleFormData.stockId,
        salePrice: saleFormData.salePrice,
        profit: (saleFormData.salePrice - saleFormData.unitPrice) * saleFormData.quantity,
        lastSaleDate: new Date().toISOString().split('T')[0], // YYYY-MM-DD formatı
        saleQuantity: saleFormData.quantity.toString(),
        documentUploaded: !!saleFormData.documentFile,
        customerName: saleFormData.customerName || '',
        customerPhone: saleFormData.customerPhone || '',
        salesRep: saleFormData.salesRep || ''
      };

      console.log('Creating sale:', saleRequest);

      const response = await fetch(`${SALES_API_BASE_URL}/sales`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(saleRequest)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Create sale error:', errorText);
        throw new Error('Satış kaydedilemedi');
      }

      const createdSale = await response.json();
      console.log('Sale created:', createdSale);

      // Eğer doküman yüklendiyse
      if (saleFormData.documentFile) {
        await uploadSaleDocument(createdSale.id, saleFormData.documentFile);
      }

      setSuccessMessage('Satış başarıyla kaydedildi!');
      setTimeout(() => setSuccessMessage(null), 3000);

      // Satışları yeniden yükle
      await fetchSales();

      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      console.error('Create sale error:', err);
      setError(err.message);
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadDocument = (saleId) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.jpg,.jpeg,.png';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        uploadSaleDocument(saleId, file);
      }
    };
    input.click();
  };

  const handleDeleteSale = async (saleId) => {
    if (!window.confirm('Bu satışı silmek istediğinize emin misiniz?')) {
      return;
    }

    if (!accessToken) {
      setError('Oturum bilgisi bulunamadı');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log('Deleting sale:', saleId);

      const response = await fetch(`${SALES_API_BASE_URL}/sales/${saleId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Delete sale error:', errorText);
        throw new Error('Satış silinemedi');
      }

      console.log('Sale deleted successfully');
      setSuccessMessage('Satış silindi');
      setTimeout(() => setSuccessMessage(null), 3000);

      // Satışları yeniden yükle
      await fetchSales();
    } catch (err) {
      console.error('Delete sale error:', err);
      setError(err.message);
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setSaleFormData({
      stockId: '', stockName: '', quantity: 1, unitPrice: 0,
      salePrice: 0, totalPrice: 0, customerName: '', customerPhone: '',
      salesRep: '', notes: '', documentFile: null
    });
  };

  const openAddModal = () => {
    resetForm();
    const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
    if (fullName) setSaleFormData(prev => ({ ...prev, salesRep: fullName }));
    setIsModalOpen(true);
  };

  const formatCurrency = (amount) => {
    return `₺${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };

  const filteredSales = sales.filter(sale => 
    sale.stockName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (sale.salesRep || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalPrice, 0);
  const totalProfit = sales.reduce((sum, sale) => sum + ((sale.salePrice - sale.unitPrice) * sale.quantity), 0);
  const avgSaleValue = sales.length > 0 ? totalRevenue / sales.length : 0;

  // ── Report Computations ──
  const salesByRep = useMemo(() => {
    const repMap = {};
    sales.forEach(s => {
      const rep = s.salesRep || 'Belirtilmemiş';
      if (!repMap[rep]) repMap[rep] = { name: rep, count: 0, revenue: 0, profit: 0 };
      repMap[rep].count += 1;
      repMap[rep].revenue += s.totalPrice;
      repMap[rep].profit += (s.salePrice - s.unitPrice) * s.quantity;
    });
    return Object.values(repMap).sort((a, b) => b.revenue - a.revenue);
  }, [sales]);

  const monthlySales = useMemo(() => {
    const monthMap = {};
    sales.forEach(s => {
      const d = new Date(s.saleDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' }).format(d);
      if (!monthMap[key]) monthMap[key] = { key, label, revenue: 0, profit: 0, count: 0 };
      monthMap[key].revenue += s.totalPrice;
      monthMap[key].profit += (s.salePrice - s.unitPrice) * s.quantity;
      monthMap[key].count += 1;
    });
    return Object.values(monthMap).sort((a, b) => a.key.localeCompare(b.key));
  }, [sales]);

  const topProducts = useMemo(() => {
    const prodMap = {};
    sales.forEach(s => {
      const name = s.stockName;
      if (!prodMap[name]) prodMap[name] = { name, quantity: 0, revenue: 0, profit: 0 };
      prodMap[name].quantity += s.quantity;
      prodMap[name].revenue += s.totalPrice;
      prodMap[name].profit += (s.salePrice - s.unitPrice) * s.quantity;
    });
    return Object.values(prodMap).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }, [sales]);

  const maxRepRevenue = salesByRep.length > 0 ? Math.max(...salesByRep.map(r => r.revenue)) : 1;
  const maxMonthlyRevenue = monthlySales.length > 0 ? Math.max(...monthlySales.map(m => m.revenue)) : 1;

  return (
    <div className="dashboard-root">
      <Sidebar />
      
      <div className="sales-container">
        <header className="sales-header">
          <div className="sales-header__inner">
            <div className="sales-header__left">
              <div className="sales-header__icon">
                <ShoppingCartIcon size={28} />
              </div>
              <div>
                <h1 className="sales-title">Satışlar</h1>
                <p className="sales-subtitle">
                  {sales.length} satış • Toplam: {formatCurrency(totalRevenue)} • Kar: {formatCurrency(totalProfit)}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Messages */}
        {error && (
          <div className="alert alert--error">
            <AlertCircleIcon size={20} />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="alert-close"><XIcon size={16} /></button>
          </div>
        )}
        {successMessage && (
          <div className="alert alert--success">
            <CheckCircleIcon size={20} />
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage(null)} className="alert-close"><XIcon size={16} /></button>
          </div>
        )}

        {/* ── KPI Cards ── */}
        <div style={{ display: 'flex', gap: '16px', padding: '0 24px 24px', flexWrap: 'wrap' }}>
          {[
            { label: 'Toplam Satış',   value: sales.length,               color: '#5EEAD4', bg: 'rgba(94,234,212,0.1)' },
            { label: 'Toplam Ciro',    value: formatCurrency(totalRevenue), color: '#38BDF8', bg: 'rgba(56,189,248,0.1)' },
            { label: 'Toplam Kâr',     value: formatCurrency(totalProfit),  color: '#34D399', bg: 'rgba(52,211,153,0.1)' },
            { label: 'Ort. Satış',     value: formatCurrency(avgSaleValue), color: '#FBBF24', bg: 'rgba(251,191,36,0.1)' },
          ].map(c => (
            <div key={c.label} style={{ background: c.bg, borderRadius: '12px', padding: '16px 24px', flex: '1', minWidth: '140px', border: '1px solid rgba(148,163,184,0.15)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px' }}>{c.label}</div>
              <div style={{ fontSize: '24px', fontWeight: '700', color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div style={{ padding: '0 24px' }}>
          <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid rgba(148,163,184,0.15)', marginBottom: '24px' }}>
            {[
              { key: 'sales', label: 'Satış Listesi', icon: ListIcon },
              { key: 'reports', label: 'Raporlar & Analiz', icon: BarChart3Icon },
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

        <main className="sales-main">

          {/* ══════════════ TAB 1: SATIŞ LİSTESİ ══════════════ */}
          {activeTab === 'sales' && (
            <>
              <div className="sales-toolbar">
                <div className="sales-search">
                  <SearchIcon size={20} className="sales-search__icon" />
                  <input
                    type="text"
                    placeholder="Ürün, müşteri veya temsilci ara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="sales-search__input"
                  />
                </div>
                <button onClick={openAddModal} className="btn-add-sale" disabled={isLoading}>
                  <PlusIcon size={20} />
                  <span>Yeni Satış</span>
                </button>
              </div>

              {/* Sales Table */}
              <div className="sales-table-container">
                <table className="sales-table">
                  <thead>
                    <tr>
                      <th>Ürün</th>
                      <th>Miktar</th>
                      <th>Birim Fiyat</th>
                      <th>Satış Fiyatı</th>
                      <th>Toplam</th>
                      <th>Temsilci</th>
                      <th>Müşteri</th>
                      <th>Tarih</th>
                      <th>Doküman</th>
                      <th>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan="10" className="sales-table__empty">
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <LoaderIcon size={18} style={{ animation: 'spin 1s linear infinite' }} />
                            <span>Veriler yükleniyor...</span>
                          </div>
                        </td>
                      </tr>
                    ) : filteredSales.length === 0 ? (
                      <tr>
                        <td colSpan="10" className="sales-table__empty">
                          {searchTerm ? 'Arama sonucu bulunamadı' : 'Henüz satış kaydı yok'}
                        </td>
                      </tr>
                    ) : (
                      filteredSales.map((sale) => (
                        <tr key={sale.id}>
                          <td className="sales-table__product">{sale.stockName}</td>
                          <td>{sale.quantity}</td>
                          <td>{formatCurrency(sale.unitPrice)}</td>
                          <td className="sales-table__sale-price">{formatCurrency(sale.salePrice)}</td>
                          <td className="sales-table__total">{formatCurrency(sale.totalPrice)}</td>
                          <td>
                            <span style={{ fontSize: '13px', color: '#E2E8F0', fontWeight: '500' }}>{sale.salesRep || '—'}</span>
                          </td>
                          <td>
                            <div className="sales-customer">
                              <div className="sales-customer__name">{sale.customerName}</div>
                              <div className="sales-customer__phone">{sale.customerPhone}</div>
                            </div>
                          </td>
                          <td>{formatDate(sale.saleDate)}</td>
                          <td>
                            {sale.hasDocument ? (
                              <span className="document-badge document-badge--uploaded">
                                <FileTextIcon size={14} />
                                Yüklendi
                              </span>
                            ) : (
                              <button
                                onClick={() => handleUploadDocument(sale.id)}
                                className="btn-upload-doc"
                                disabled={isLoading}
                                title="Doküman Yükle"
                              >
                                <UploadIcon size={14} />
                                Yükle
                              </button>
                            )}
                          </td>
                          <td>
                            <div className="sales-actions">
                              <button
                                onClick={() => handleDeleteSale(sale.id)}
                                className="sales-action-btn sales-action-btn--delete"
                                title="Sil"
                                disabled={isLoading}
                              >
                                <Trash2Icon size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════════ TAB 2: RAPORLAR & ANALİZ ══════════════ */}
          {activeTab === 'reports' && (
            <>
              {/* ── Satış Temsilcisi Performansı ── */}
              <div style={{ marginBottom: '32px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#E2E8F0', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <UserIcon size={20} style={{ color: '#5EEAD4' }} />
                  Satış Temsilcisi Performansı
                </h2>
                {salesByRep.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#64748B', background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)' }}>
                    Henüz satış verisi bulunmuyor
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    {/* Bar Chart */}
                    <div style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', padding: '20px' }}>
                      <div style={{ fontSize: '14px', color: '#94A3B8', marginBottom: '16px', fontWeight: '600' }}>Ciro Dağılımı</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {salesByRep.map(rep => (
                          <div key={rep.name}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span style={{ fontSize: '13px', color: '#E2E8F0' }}>{rep.name}</span>
                              <span style={{ fontSize: '13px', fontWeight: '600', color: '#5EEAD4' }}>{formatCurrency(rep.revenue)}</span>
                            </div>
                            <div style={{ height: '8px', background: 'rgba(148,163,184,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${(rep.revenue / maxRepRevenue) * 100}%`, background: 'linear-gradient(90deg, #14B8A6, #5EEAD4)', borderRadius: '4px', transition: 'width 0.5s' }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Performance Table */}
                    <div className="sales-table-container">
                      <table className="sales-table">
                        <thead>
                          <tr>
                            <th>Temsilci</th>
                            <th style={{ textAlign: 'right' }}>Satış Adedi</th>
                            <th style={{ textAlign: 'right' }}>Ciro</th>
                            <th style={{ textAlign: 'right' }}>Kâr</th>
                            <th style={{ textAlign: 'right' }}>Ort. Satış</th>
                          </tr>
                        </thead>
                        <tbody>
                          {salesByRep.map((rep, i) => (
                            <tr key={rep.name}>
                              <td style={{ fontWeight: '600', color: '#E2E8F0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(94,234,212,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5EEAD4', fontSize: '12px', fontWeight: '700' }}>
                                    {i + 1}
                                  </div>
                                  {rep.name}
                                </div>
                              </td>
                              <td style={{ textAlign: 'right' }}>{rep.count}</td>
                              <td style={{ textAlign: 'right', fontWeight: '600', color: '#5EEAD4' }}>{formatCurrency(rep.revenue)}</td>
                              <td style={{ textAlign: 'right', fontWeight: '600', color: '#34D399' }}>{formatCurrency(rep.profit)}</td>
                              <td style={{ textAlign: 'right', color: '#94A3B8' }}>{formatCurrency(rep.count > 0 ? rep.revenue / rep.count : 0)}</td>
                            </tr>
                          ))}
                          {/* Totals */}
                          <tr style={{ borderTop: '2px solid rgba(148,163,184,0.15)', background: 'rgba(15,23,42,0.5)' }}>
                            <td style={{ fontWeight: '700', color: '#94A3B8' }}>TOPLAM</td>
                            <td style={{ textAlign: 'right', fontWeight: '700' }}>{salesByRep.reduce((s, r) => s + r.count, 0)}</td>
                            <td style={{ textAlign: 'right', fontWeight: '700', color: '#5EEAD4' }}>{formatCurrency(salesByRep.reduce((s, r) => s + r.revenue, 0))}</td>
                            <td style={{ textAlign: 'right', fontWeight: '700', color: '#34D399' }}>{formatCurrency(salesByRep.reduce((s, r) => s + r.profit, 0))}</td>
                            <td style={{ textAlign: 'right', color: '#64748B' }}>—</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Aylık Satış Trendi ── */}
              <div style={{ marginBottom: '32px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#E2E8F0', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TrendingUpIcon size={20} style={{ color: '#38BDF8' }} />
                  Aylık Satış Trendi
                </h2>
                {monthlySales.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#64748B', background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)' }}>
                    Henüz satış verisi bulunmuyor
                  </div>
                ) : (
                  <div style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '220px', paddingBottom: '32px', position: 'relative' }}>
                      {/* Y-axis */}
                      <div style={{ position: 'absolute', left: 0, top: 0, bottom: '32px', width: '1px', background: 'rgba(148,163,184,0.15)' }} />
                      {monthlySales.map((m) => (
                        <div key={m.key} style={{ flex: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', position: 'relative', height: '100%', justifyContent: 'flex-end' }}>
                          <div style={{ fontSize: '11px', fontWeight: '600', color: '#5EEAD4', marginBottom: '4px' }}>
                            {formatCurrency(m.revenue)}
                          </div>
                          <div style={{ display: 'flex', gap: '3px', alignItems: 'flex-end', width: '100%', justifyContent: 'center' }}>
                            <div style={{ width: '24px', background: 'linear-gradient(180deg, #38BDF8, #0c4a6e)', borderRadius: '4px 4px 0 0', height: `${Math.max((m.revenue / maxMonthlyRevenue) * 160, 4)}px`, transition: 'height 0.5s' }} title={`Ciro: ${formatCurrency(m.revenue)}`} />
                            <div style={{ width: '24px', background: 'linear-gradient(180deg, #34D399, #064e3b)', borderRadius: '4px 4px 0 0', height: `${Math.max((m.profit / maxMonthlyRevenue) * 160, 4)}px`, transition: 'height 0.5s' }} title={`Kâr: ${formatCurrency(m.profit)}`} />
                          </div>
                          <div style={{ fontSize: '11px', color: '#94A3B8', textAlign: 'center', position: 'absolute', bottom: '-24px', whiteSpace: 'nowrap' }}>{m.label}</div>
                        </div>
                      ))}
                    </div>
                    {/* X-axis */}
                    <div style={{ height: '1px', background: 'rgba(148,163,184,0.15)', marginBottom: '8px' }} />
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#38BDF8' }} />
                        <span style={{ fontSize: '12px', color: '#94A3B8' }}>Ciro</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#34D399' }} />
                        <span style={{ fontSize: '12px', color: '#94A3B8' }}>Kâr</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ── En Çok Satan Ürünler ── */}
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#E2E8F0', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <PackageIcon size={20} style={{ color: '#FBBF24' }} />
                  En Çok Satan Ürünler
                </h2>
                {topProducts.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#64748B', background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)' }}>
                    Henüz satış verisi bulunmuyor
                  </div>
                ) : (
                  <div className="sales-table-container">
                    <table className="sales-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Ürün</th>
                          <th style={{ textAlign: 'right' }}>Satış Adedi</th>
                          <th style={{ textAlign: 'right' }}>Ciro</th>
                          <th style={{ textAlign: 'right' }}>Kâr</th>
                          <th style={{ textAlign: 'right' }}>Kâr Marjı</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topProducts.map((p, i) => (
                          <tr key={p.name}>
                            <td style={{ fontWeight: '700', color: '#64748B' }}>{i + 1}</td>
                            <td className="sales-table__product">{p.name}</td>
                            <td style={{ textAlign: 'right' }}>{p.quantity}</td>
                            <td style={{ textAlign: 'right', fontWeight: '600', color: '#5EEAD4' }}>{formatCurrency(p.revenue)}</td>
                            <td style={{ textAlign: 'right', fontWeight: '600', color: '#34D399' }}>{formatCurrency(p.profit)}</td>
                            <td style={{ textAlign: 'right' }}>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${p.revenue > 0 && p.profit / p.revenue >= 0.15 ? 'bg-[#064e3b] text-[#34d399]' : 'bg-[#422006] text-[#fbbf24]'}`}>
                                %{p.revenue > 0 ? ((p.profit / p.revenue) * 100).toFixed(1) : '0.0'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

        </main>
      </div>

      {/* Add Sale Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content modal-content--large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Yeni Satış</h2>
              <button onClick={() => setIsModalOpen(false)} className="modal-close">
                <XIcon size={24} />
              </button>
            </div>

            <form onSubmit={handleCreateSale} className="modal-form">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Ürün * {stocks.length > 0 && `(${stocks.length} ürün)`}</label>
                  <select
                    value={saleFormData.stockId}
                    onChange={handleStockSelect}
                    className="form-input"
                    required
                  >
                    <option value="">
                      {isLoading ? 'Yükleniyor...' : stocks.length === 0 ? 'Stok bulunamadı' : 'Ürün Seçin'}
                    </option>
                    {stocks.map((stock) => (
                      <option key={stock.id} value={stock.id}>
                        {stock.name} (Stok: {stock.quantity} {stock.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Miktar *</label>
                  <input
                    type="number"
                    min="1"
                    value={saleFormData.quantity}
                    onChange={(e) => handleQuantityChange(e.target.value)}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Birim Fiyat (Alış)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={saleFormData.unitPrice}
                    className="form-input"
                    disabled
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Satış Fiyatı *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={saleFormData.salePrice}
                    onChange={(e) => handleSalePriceChange(e.target.value)}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Toplam Tutar</label>
                  <input
                    type="text"
                    value={formatCurrency(saleFormData.totalPrice)}
                    className="form-input"
                    disabled
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Satış Temsilcisi *</label>
                  <input
                    type="text"
                    value={saleFormData.salesRep}
                    onChange={(e) => setSaleFormData(prev => ({ ...prev, salesRep: e.target.value }))}
                    className="form-input"
                    placeholder="Temsilci adı soyadı"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Müşteri Adı *</label>
                  <input
                    type="text"
                    value={saleFormData.customerName}
                    onChange={(e) => setSaleFormData(prev => ({ ...prev, customerName: e.target.value }))}
                    className="form-input"
                    placeholder="Müşteri adı soyadı"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Telefon</label>
                  <input
                    type="text"
                    value={saleFormData.customerPhone}
                    onChange={(e) => setSaleFormData(prev => ({ ...prev, customerPhone: e.target.value }))}
                    className="form-input"
                    placeholder="0532 123 4567"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Satış Fişi/Faturası</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setSaleFormData(prev => ({ ...prev, documentFile: e.target.files[0] }))}
                    className="form-input"
                  />
                  {saleFormData.documentFile && (
                    <p className="file-info">
                      Seçilen: {saleFormData.documentFile.name}
                    </p>
                  )}
                </div>
              </div>

              <div className="form-group form-group--full">
                <label className="form-label">Notlar</label>
                <textarea
                  value={saleFormData.notes}
                  onChange={(e) => setSaleFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="form-input"
                  placeholder="Satış hakkında notlar..."
                  rows="3"
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-cancel">
                  İptal
                </button>
                <button type="submit" className="btn-submit" disabled={isLoading}>
                  {isLoading ? 'Kaydediliyor...' : 'Satışı Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesPage;
