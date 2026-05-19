import { useState, useEffect, useCallback } from 'react';
import {
  WalletIcon,
  PlusIcon,
  XIcon,
  SearchIcon,
  FilterIcon,
  FileTextIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  ClipboardListIcon,
  BarChart3Icon,
  CameraIcon,
  SendIcon,
  ThumbsUpIcon,
  ThumbsDownIcon,
  Trash2Icon,
  LoaderIcon,
  UploadIcon,
  AlertTriangleIcon,
  DollarSignIcon,
  PieChartIcon,
  EditIcon,
  FolderIcon,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const statusStyle = {
  'TASLAK':             { bg: 'bg-[#1e293b]', text: 'text-[#94a3b8]', label: 'Taslak' },
  'ONAY_BEKLIYOR':      { bg: 'bg-[#422006]', text: 'text-[#fbbf24]', label: 'Onay Bekliyor' },
  'YONETICI_ONAYLADI':  { bg: 'bg-[#0c4a6e]', text: 'text-[#38bdf8]', label: 'Yönetici Onayladı' },
  'MUHASEBE_ONAYLADI':  { bg: 'bg-[#064e3b]', text: 'text-[#34d399]', label: 'Muhasebe Onayladı' },
  'REDDEDILDI':         { bg: 'bg-[#450a0a]', text: 'text-[#f87171]', label: 'Reddedildi' },
  'ODENDI':             { bg: 'bg-[#14532d]', text: 'text-[#4ade80]', label: 'Ödendi' },
};

const categoryLabels = {
  'YEMEK': 'Yemek', 'ULASIM': 'Ulaşım', 'KONAKLAMA': 'Konaklama',
  'YAKIT': 'Yakıt', 'OFIS_MALZEMESI': 'Ofis Malz.', 'DIGER': 'Diğer',
};

const Badge = ({ status }) => {
  const s = statusStyle[status] || { bg: 'bg-[#1e293b]', text: 'text-[#94a3b8]', label: status };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  );
};

const fmt = (v) => (v || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 });

// ─── Component ────────────────────────────────────────────────────────────────

const ExpenseManagementPage = () => {
  const { accessToken, user } = useAuth();
  const API_BASE = import.meta.env.VITE_API_EXPENSE_URL || 'http://localhost:8091/api/expenses';
  const AI_API_BASE = import.meta.env.VITE_API_AI_URL || 'http://localhost:8004';
  const EMPLOYEE_API_BASE = import.meta.env.VITE_API_EMPLOYEE_URL || 'http://localhost:8083';
  const PROJECT_API_BASE = import.meta.env.VITE_API_PROJECT_URL || 'http://localhost:8092/api';

  const [activeTab, setActiveTab] = useState('my-reports');
  const [successMessage, setSuccessMessage] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Reports
  const [reports, setReports] = useState([]);
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('Tümü');
  const [selectedReport, setSelectedReport] = useState(null);

  // Pending approval
  const [pendingReports, setPendingReports] = useState([]);

  // Budgets
  const [budgets, setBudgets] = useState([]);

  // Dashboard
  const [dashboard, setDashboard] = useState(null);
  const [kdvSummary, setKdvSummary] = useState(null);

  // Employees & Projects (combobox data)
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);

  // Modals
  const [isNewReportModalOpen, setIsNewReportModalOpen] = useState(false);
  const [isReceiptScanModalOpen, setIsReceiptScanModalOpen] = useState(false);
  const [isNewBudgetModalOpen, setIsNewBudgetModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReportId, setRejectReportId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // New report form
  const [newReportForm, setNewReportForm] = useState({
    employeeId: '', employeeName: '', departmentId: '', title: '', description: '',
    currency: 'TL', periodStart: '', periodEnd: '', projectId: '', projectName: '',
  });

  // Receipt scan
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);

  // New budget form
  const [newBudgetForm, setNewBudgetForm] = useState({
    targetType: 'DEPARTMENT', targetId: '', targetName: '', monthlyLimit: '', yearlyLimit: '', currency: 'TL',
  });

  // Edit budget
  const [editBudgetId, setEditBudgetId] = useState(null);
  const [editBudgetForm, setEditBudgetForm] = useState({
    targetType: 'DEPARTMENT', targetId: '', targetName: '', monthlyLimit: '', yearlyLimit: '', currency: 'TL',
  });

  const showSuccess = (msg) => { setSuccessMessage(msg); setTimeout(() => setSuccessMessage(null), 3000); };
  const showError = (msg) => { setError(msg); setTimeout(() => setError(null), 5000); };

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  // ─── Fetch Functions ──────────────────────────────────────────────────────

  const fetchReports = useCallback(async () => {
    if (!accessToken) return;
    try {
      const params = new URLSearchParams();
      if (reportSearch) params.append('search', reportSearch);
      if (reportStatusFilter !== 'Tümü') params.append('status', reportStatusFilter);
      const url = `${API_BASE}/reports${params.toString() ? '?' + params : ''}`;
      const res = await fetch(url, { headers: authHeaders() });
      if (!res.ok) throw new Error('Masraf formları yüklenemedi');
      setReports(await res.json());
    } catch (err) { showError(err.message); }
  }, [accessToken, API_BASE, authHeaders, reportSearch, reportStatusFilter]);

  const fetchPending = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/reports/pending-approval`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Onay bekleyenler yüklenemedi');
      setPendingReports(await res.json());
    } catch (err) { showError(err.message); }
  }, [accessToken, API_BASE, authHeaders]);

  const fetchBudgets = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/budgets`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Bütçeler yüklenemedi');
      setBudgets(await res.json());
    } catch (err) { showError(err.message); }
  }, [accessToken, API_BASE, authHeaders]);

  const fetchDashboard = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [dashRes, kdvRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard`, { headers: authHeaders() }),
        fetch(`${API_BASE}/reports/kdv-summary`, { headers: authHeaders() }),
      ]);
      if (dashRes.ok) setDashboard(await dashRes.json());
      if (kdvRes.ok) setKdvSummary(await kdvRes.json());
    } catch (err) { console.error(err); }
  }, [accessToken, API_BASE, authHeaders]);

  const fetchEmployees = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${EMPLOYEE_API_BASE}/employees`, {
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      if (res.ok) setEmployees(await res.json());
    } catch (err) { console.error('Çalışanlar yüklenemedi:', err); }
  }, [accessToken, EMPLOYEE_API_BASE]);

  const fetchProjects = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${PROJECT_API_BASE}/projects`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.filter(p => p.status !== 'CANCELLED').map(p => ({
          id: p.id,
          code: p.projectNo,
          name: p.title,
          description: p.description || '',
          customerName: p.customerName || '',
          status: p.status,
          budget: p.budget,
          isActive: true,
        })));
      }
    } catch (err) { console.error('Projeler yüklenemedi:', err); }
  }, [accessToken, PROJECT_API_BASE, authHeaders]);

  useEffect(() => {
    if (!accessToken) return;
    setIsLoading(true);
    Promise.all([fetchReports(), fetchPending(), fetchBudgets(), fetchDashboard(), fetchEmployees(), fetchProjects()])
      .finally(() => setIsLoading(false));
  }, [accessToken]);

  useEffect(() => { if (accessToken) fetchReports(); }, [reportSearch, reportStatusFilter]);

  // Refresh data when switching tabs
  useEffect(() => {
    if (!accessToken) return;
    if (activeTab === 'budgets') fetchBudgets();
    if (activeTab === 'approvals') fetchPending();
    if (activeTab === 'reports') fetchDashboard();
    if (activeTab === 'projects') fetchProjects();
  }, [activeTab]);

  // ─── Receipt Scanning ─────────────────────────────────────────────────────

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setReceiptFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setReceiptPreview(ev.target.result);
      reader.readAsDataURL(file);
      setScanResult(null);
    }
  };

  const handleScanReceipt = async () => {
    if (!receiptFile) return;
    setIsScanning(true);
    try {
      const formData = new FormData();
      formData.append('file', receiptFile);
      const res = await fetch(`${AI_API_BASE}/api/v1/analyze-receipt`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}` },
        body: formData,
      });
      if (!res.ok) throw new Error('Fiş analizi başarısız');
      const data = await res.json();
      setScanResult(data);
      showSuccess('Fiş başarıyla analiz edildi!');
    } catch (err) {
      showError(err.message);
    } finally {
      setIsScanning(false);
    }
  };

  const addScanResultAsItem = async () => {
    if (!scanResult || !selectedReport) return;
    setIsLoading(true);
    try {
      // Convert dd/mm/yyyy to yyyy-MM-dd for backend
      let isoDate = new Date().toISOString().split('T')[0];
      if (scanResult.tarih) {
        const parts = scanResult.tarih.split('/');
        if (parts.length === 3) {
          isoDate = `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
        }
      }
      const body = {
        receiptAnalysisId: scanResult.id,
        date: isoDate,
        category: scanResult.kategori || 'DIGER',
        description: scanResult.satici_bilgisi || 'AI ile taranan fiş',
        amount: scanResult.tutar || 0,
        kdvAmount: scanResult.kdv_tutari || 0,
        kdvRate: scanResult.kdv_orani || 0,
        vendorName: scanResult.satici_bilgisi || '',
        vendorTaxNo: scanResult.vergi_no || '',
        receiptNo: scanResult.fis_no || '',
        accountingCode: scanResult.muhasebe_kodu || '',
        receiptImageUrl: scanResult.file_url || '',
        aiConfidenceScore: scanResult.confidence_score || 0,
        manuallyEdited: false,
      };
      const res = await fetch(`${API_BASE}/reports/${selectedReport.id}/items`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Kalem eklenemedi');
      showSuccess('AI taranan fiş masraf formuna eklendi!');
      setScanResult(null);
      setReceiptFile(null);
      setReceiptPreview(null);
      setIsReceiptScanModalOpen(false);
      await fetchReports();
      // Refresh selected report
      const updated = await fetch(`${API_BASE}/reports/${selectedReport.id}`, { headers: authHeaders() });
      if (updated.ok) setSelectedReport(await updated.json());
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  // ─── CRUD Handlers ────────────────────────────────────────────────────────

  const handleCreateReport = async (e) => {
    e.preventDefault();
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ ...newReportForm, items: [] }),
      });
      if (!res.ok) throw new Error('Masraf formu oluşturulamadı');
      showSuccess('Masraf formu oluşturuldu');
      setIsNewReportModalOpen(false);
      setNewReportForm({ employeeId: '', employeeName: '', departmentId: '', title: '', description: '', currency: 'TL', periodStart: '', periodEnd: '', projectId: '', projectName: '' });
      await fetchReports();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleDeleteReport = async (id) => {
    if (!window.confirm('Bu masraf formunu silmek istediğinize emin misiniz?')) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Masraf formu silinemedi');
      showSuccess('Masraf formu silindi');
      if (selectedReport?.id === id) setSelectedReport(null);
      await fetchReports();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleSubmitForApproval = async (id) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/${id}/submit`, { method: 'PUT', headers: authHeaders() });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || 'Onaya gönderilemedi');
      }
      showSuccess('Masraf formu onaya gönderildi');
      await Promise.all([fetchReports(), fetchPending()]);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleManagerApprove = async (id) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/${id}/manager-approve`, { method: 'PUT', headers: authHeaders() });
      if (!res.ok) throw new Error('Yönetici onayı başarısız');
      showSuccess('Yönetici onayı verildi');
      await Promise.all([fetchReports(), fetchPending()]);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleFinanceApprove = async (id) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/${id}/finance-approve`, { method: 'PUT', headers: authHeaders() });
      if (!res.ok) throw new Error('Muhasebe onayı başarısız');
      showSuccess('Muhasebe onayı verildi');
      await Promise.all([fetchReports(), fetchPending(), fetchDashboard()]);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleReject = async () => {
    if (!rejectReportId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/${rejectReportId}/reject`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify({ reason: rejectReason }),
      });
      if (!res.ok) throw new Error('Red işlemi başarısız');
      showSuccess('Masraf formu reddedildi');
      setIsRejectModalOpen(false);
      setRejectReason('');
      setRejectReportId(null);
      await Promise.all([fetchReports(), fetchPending()]);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleMarkAsPaid = async (id) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/${id}/mark-paid`, { method: 'PUT', headers: authHeaders() });
      if (!res.ok) throw new Error('Ödendi işareti başarısız');
      showSuccess('Masraf formu ödendi olarak işaretlendi');
      await Promise.all([fetchReports(), fetchPending(), fetchDashboard()]);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  // Budget handlers
  const handleCreateBudget = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/budgets`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          ...newBudgetForm,
          monthlyLimit: parseFloat(newBudgetForm.monthlyLimit),
          yearlyLimit: parseFloat(newBudgetForm.yearlyLimit),
        }),
      });
      if (!res.ok) throw new Error('Bütçe limiti oluşturulamadı');
      showSuccess('Bütçe limiti oluşturuldu');
      setIsNewBudgetModalOpen(false);
      setNewBudgetForm({ targetType: 'DEPARTMENT', targetId: '', targetName: '', monthlyLimit: '', yearlyLimit: '', currency: 'TL' });
      await fetchBudgets();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleUpdateBudget = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/budgets/${editBudgetId}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({
          ...editBudgetForm,
          monthlyLimit: parseFloat(editBudgetForm.monthlyLimit),
          yearlyLimit: parseFloat(editBudgetForm.yearlyLimit),
        }),
      });
      if (!res.ok) throw new Error('Bütçe limiti güncellenemedi');
      showSuccess('Bütçe limiti güncellendi');
      setEditBudgetId(null);
      await fetchBudgets();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const openEditBudget = (b) => {
    setEditBudgetId(b.id);
    setEditBudgetForm({
      targetType: b.targetType,
      targetId: b.targetId,
      targetName: b.targetName,
      monthlyLimit: b.monthlyLimit || '',
      yearlyLimit: b.yearlyLimit || '',
      currency: b.currency || 'TL',
    });
  };

  const handleDeleteBudget = async (id) => {
    if (!window.confirm('Bu bütçe limitini silmek istediğinize emin misiniz?')) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/budgets/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Bütçe limiti silinemedi');
      showSuccess('Bütçe limiti silindi');
      await fetchBudgets();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  // ─── Client-side Filters ──────────────────────────────────────────────────

  const filteredReports = reports.filter(r =>
    (reportStatusFilter === 'Tümü' || r.status === reportStatusFilter) &&
    ((r.reportNo || '').toLowerCase().includes(reportSearch.toLowerCase()) ||
     (r.employeeName || '').toLowerCase().includes(reportSearch.toLowerCase()) ||
     (r.title || '').toLowerCase().includes(reportSearch.toLowerCase()))
  );

  const tabs = [
    { key: 'my-reports', label: 'Masraf Formlarım',    icon: FileTextIcon     },
    { key: 'approvals',  label: 'Onay Bekleyenler',    icon: ClipboardListIcon },
    { key: 'budgets',    label: 'Bütçe Yönetimi',      icon: DollarSignIcon   },
    { key: 'reports',    label: 'Raporlar',             icon: BarChart3Icon    },
    { key: 'projects',   label: 'Projeler',              icon: FolderIcon       },
  ];

  const totalExpenses = reports.reduce((s, r) => s + (r.totalAmount || 0), 0);
  const pendingCount = pendingReports.length;
  const draftCount = reports.filter(r => r.status === 'TASLAK').length;
  const paidCount = reports.filter(r => r.status === 'ODENDI').length;

  return (
    <div className="dashboard-root">
      <Sidebar />

      <div className="stock-container">
        {/* Header */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon"><WalletIcon size={28} /></div>
              <div>
                <h1 className="stock-title">Masraf Yönetimi</h1>
                <p className="stock-subtitle">
                  {isLoading ? <LoaderIcon size={14} className="inline animate-spin" /> : `${pendingCount} onay bekleyen`} &bull; Toplam: ₺{fmt(totalExpenses)}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Alerts */}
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

        {/* KPI Cards */}
        <div style={{ display: 'flex', gap: '16px', padding: '0 24px 24px', flexWrap: 'wrap' }}>
          {[
            { label: 'Toplam Masraf Formu', value: reports.length,  color: '#5EEAD4', bg: 'rgba(94,234,212,0.1)' },
            { label: 'Taslak',              value: draftCount,      color: '#94A3B8', bg: 'rgba(148,163,184,0.1)' },
            { label: 'Onay Bekleyen',       value: pendingCount,    color: '#FBBF24', bg: 'rgba(251,191,36,0.1)' },
            { label: 'Ödenen',              value: paidCount,       color: '#4ADE80', bg: 'rgba(74,222,128,0.1)' },
          ].map(c => (
            <div key={c.label} style={{ background: c.bg, borderRadius: '12px', padding: '16px 24px', flex: '1', minWidth: '120px', border: '1px solid rgba(148,163,184,0.15)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px' }}>{c.label}</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ padding: '0 24px' }}>
          <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid rgba(148,163,184,0.15)', marginBottom: '24px' }}>
            {tabs.map(({ key, label, icon: Icon }) => (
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

          {/* ══════════ TAB 1: MASRAF FORMLARIM ══════════ */}
          {activeTab === 'my-reports' && (
            <>
              <div className="stock-toolbar">
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="stock-search" style={{ minWidth: '260px' }}>
                    <SearchIcon size={20} className="stock-search__icon" />
                    <input type="text" placeholder="Form no, çalışan veya başlık ara..." value={reportSearch} onChange={e => setReportSearch(e.target.value)} className="stock-search__input" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FilterIcon size={16} style={{ color: '#94A3B8' }} />
                    {['Tümü', 'TASLAK', 'ONAY_BEKLIYOR', 'YONETICI_ONAYLADI', 'MUHASEBE_ONAYLADI', 'ODENDI', 'REDDEDILDI'].map(f => (
                      <button key={f} onClick={() => setReportStatusFilter(f)} style={{
                        padding: '5px 12px', borderRadius: '20px', fontSize: '12px', border: '1px solid',
                        cursor: 'pointer', fontWeight: reportStatusFilter === f ? '600' : '400',
                        background: reportStatusFilter === f ? '#14B8A6' : 'rgba(31,41,55,0.6)',
                        color: reportStatusFilter === f ? '#0F172A' : '#CBD5E1',
                        borderColor: reportStatusFilter === f ? '#14B8A6' : 'rgba(148,163,184,0.2)', transition: 'all .15s',
                      }}>{f === 'Tümü' ? f : (statusStyle[f]?.label || f)}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => setIsNewReportModalOpen(true)} className="btn-add-stock" disabled={isLoading}>
                    <PlusIcon size={20} /><span>Yeni Masraf Formu</span>
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: selectedReport ? '1fr 1fr' : '1fr', gap: '20px' }}>
                <div className="stock-table-container">
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>Form No</th>
                        <th>Başlık</th>
                        <th>Çalışan</th>
                        <th>Toplam Tutar</th>
                        <th>KDV</th>
                        <th>Durum</th>
                        <th>İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.length === 0 ? (
                        <tr><td colSpan="7" className="stock-table__empty">{isLoading ? 'Yükleniyor...' : 'Masraf formu bulunamadı'}</td></tr>
                      ) : filteredReports.map(r => (
                        <tr key={r.id}
                          onClick={() => setSelectedReport(selectedReport?.id === r.id ? null : r)}
                          style={{ cursor: 'pointer', background: selectedReport?.id === r.id ? 'rgba(94,234,212,0.08)' : 'inherit' }}>
                          <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{r.reportNo}</span></td>
                          <td style={{ fontWeight: '500' }}>{r.title}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>{r.employeeName}</td>
                          <td style={{ fontWeight: '600' }}>₺{fmt(r.totalAmount)}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>₺{fmt(r.totalKdv)}</td>
                          <td><Badge status={r.status} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', justifyContent: 'center' }}>
                              {r.status === 'TASLAK' && (
                                <>
                                  <button onClick={(e) => { e.stopPropagation(); setSelectedReport(r); setIsReceiptScanModalOpen(true); }}
                                    title="Fiş Tara" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A78BFA', padding: '2px' }}>
                                    <CameraIcon size={15} />
                                  </button>
                                  <button onClick={(e) => { e.stopPropagation(); handleSubmitForApproval(r.id); }}
                                    title="Onaya Gönder" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#FBBF24', padding: '2px' }}>
                                    <SendIcon size={15} />
                                  </button>
                                  <button onClick={(e) => { e.stopPropagation(); handleDeleteReport(r.id); }}
                                    title="Sil" disabled={isLoading} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F87171', padding: '2px' }}>
                                    <Trash2Icon size={15} />
                                  </button>
                                </>
                              )}
                              {r.status === 'MUHASEBE_ONAYLADI' && (
                                <button onClick={(e) => { e.stopPropagation(); handleMarkAsPaid(r.id); }}
                                  title="Ödendi İşaretle" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4ADE80', padding: '2px' }}>
                                  <CheckCircleIcon size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Detail Panel */}
                {selectedReport && (
                  <div style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', overflow: 'hidden', alignSelf: 'start' }}>
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(148,163,184,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(94,234,212,0.08)' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '15px', color: '#5EEAD4' }}>{selectedReport.reportNo}</div>
                        <div style={{ fontSize: '13px', color: '#94A3B8' }}>{selectedReport.title} &bull; {selectedReport.employeeName}</div>
                      </div>
                      <button onClick={() => setSelectedReport(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={18} /></button>
                    </div>

                    {/* Report info */}
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
                        <div><span style={{ color: '#64748B' }}>Durum:</span> <Badge status={selectedReport.status} /></div>
                        <div><span style={{ color: '#64748B' }}>Para Birimi:</span> <span style={{ color: '#E2E8F0' }}>{selectedReport.currency}</span></div>
                        <div><span style={{ color: '#64748B' }}>Toplam:</span> <span style={{ color: '#5EEAD4', fontWeight: '700' }}>₺{fmt(selectedReport.totalAmount)}</span></div>
                        <div><span style={{ color: '#64748B' }}>KDV:</span> <span style={{ color: '#E2E8F0' }}>₺{fmt(selectedReport.totalKdv)}</span></div>
                        {selectedReport.projectName && <div><span style={{ color: '#64748B' }}>Proje:</span> <span style={{ color: '#E2E8F0' }}>{selectedReport.projectName}</span></div>}
                        {selectedReport.anomalyFlags && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <span style={{ color: '#F87171' }}><AlertTriangleIcon size={12} style={{ display: 'inline' }} /> Anomali: {selectedReport.anomalyFlags}</span>
                          </div>
                        )}
                        {selectedReport.rejectionReason && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <span style={{ color: '#F87171' }}>Red Sebebi: {selectedReport.rejectionReason}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Items */}
                    {selectedReport.items && selectedReport.items.length > 0 && (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                          <thead>
                            <tr style={{ background: 'rgba(15,23,42,0.8)' }}>
                              {['Kategori', 'Açıklama', 'Satıcı', 'Tutar', 'KDV'].map(h => (
                                <th key={h} style={{ padding: '10px 14px', textAlign: h === 'Kategori' || h === 'Açıklama' || h === 'Satıcı' ? 'left' : 'right', fontWeight: '600', color: '#94A3B8', borderBottom: '1px solid rgba(148,163,184,0.15)' }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {selectedReport.items.map((item, i) => (
                              <tr key={item.id || i} style={{ borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                                <td style={{ padding: '10px 14px' }}>
                                  <span style={{ background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '600' }}>
                                    {categoryLabels[item.category] || item.category}
                                  </span>
                                </td>
                                <td style={{ padding: '10px 14px', color: '#E2E8F0' }}>{item.description}</td>
                                <td style={{ padding: '10px 14px', color: '#CBD5E1', fontSize: '12px' }}>{item.vendorName}</td>
                                <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: '600', color: '#F9FAFB' }}>₺{fmt(item.amount)}</td>
                                <td style={{ padding: '10px 14px', textAlign: 'right', color: '#CBD5E1' }}>₺{fmt(item.kdvAmount)}</td>
                              </tr>
                            ))}
                            <tr style={{ background: 'rgba(94,234,212,0.08)', fontWeight: '700' }}>
                              <td colSpan="3" style={{ padding: '10px 14px', textAlign: 'right', color: '#94A3B8' }}>Toplam</td>
                              <td style={{ padding: '10px 14px', textAlign: 'right', color: '#5EEAD4' }}>₺{fmt(selectedReport.totalAmount)}</td>
                              <td style={{ padding: '10px 14px', textAlign: 'right', color: '#5EEAD4' }}>₺{fmt(selectedReport.totalKdv)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Actions */}
                    {selectedReport.status === 'TASLAK' && (
                      <div style={{ padding: '16px 20px', display: 'flex', gap: '8px', borderTop: '1px solid rgba(148,163,184,0.1)' }}>
                        <button onClick={() => setIsReceiptScanModalOpen(true)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid rgba(167,139,250,0.3)', background: 'rgba(167,139,250,0.1)', color: '#A78BFA', cursor: 'pointer', fontWeight: '600', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <CameraIcon size={16} /> AI Fiş Tara
                        </button>
                        <button onClick={() => handleSubmitForApproval(selectedReport.id)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(251,191,36,0.1)', color: '#FBBF24', cursor: 'pointer', fontWeight: '600', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <SendIcon size={16} /> Onaya Gönder
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════ TAB 2: ONAY BEKLEYENLER ══════════ */}
          {activeTab === 'approvals' && (
            <>
              <div className="stock-toolbar">
                <div style={{ fontSize: '14px', color: '#94A3B8' }}>
                  Onay bekleyen {pendingReports.length} masraf formu
                </div>
                <button onClick={fetchPending} className="btn-add-stock" disabled={isLoading} style={{ background: 'rgba(94,234,212,0.1)', border: '1px solid rgba(94,234,212,0.3)' }}>
                  <LoaderIcon size={16} className={isLoading ? 'animate-spin' : ''} /><span>Yenile</span>
                </button>
              </div>

              <div className="stock-table-container">
                <table className="stock-table">
                  <thead>
                    <tr>
                      <th>Form No</th>
                      <th>Başlık</th>
                      <th>Çalışan</th>
                      <th>Departman</th>
                      <th>Toplam</th>
                      <th>Durum</th>
                      <th>Anomali</th>
                      <th>İşlem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingReports.length === 0 ? (
                      <tr><td colSpan="8" className="stock-table__empty">Onay bekleyen masraf formu yok</td></tr>
                    ) : pendingReports.map(r => (
                      <tr key={r.id}>
                        <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{r.reportNo}</span></td>
                        <td style={{ fontWeight: '500' }}>{r.title}</td>
                        <td style={{ color: '#94A3B8', fontSize: '13px' }}>{r.employeeName}</td>
                        <td style={{ color: '#94A3B8', fontSize: '13px' }}>{r.departmentId}</td>
                        <td style={{ fontWeight: '600' }}>₺{fmt(r.totalAmount)}</td>
                        <td><Badge status={r.status} /></td>
                        <td>
                          {r.anomalyFlags ? (
                            <span style={{ color: '#F87171', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <AlertTriangleIcon size={12} /> Var
                            </span>
                          ) : (
                            <span style={{ color: '#34D399', fontSize: '12px' }}>Yok</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', justifyContent: 'center' }}>
                            {r.status === 'ONAY_BEKLIYOR' && (
                              <button onClick={() => handleManagerApprove(r.id)}
                                title="Yönetici Onayla" disabled={isLoading}
                                style={{ background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.3)', borderRadius: '6px', cursor: 'pointer', color: '#34D399', padding: '4px 8px', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <ThumbsUpIcon size={12} /> Onayla
                              </button>
                            )}
                            {r.status === 'YONETICI_ONAYLADI' && (
                              <button onClick={() => handleFinanceApprove(r.id)}
                                title="Muhasebe Onayla" disabled={isLoading}
                                style={{ background: 'rgba(56,189,248,0.15)', border: '1px solid rgba(56,189,248,0.3)', borderRadius: '6px', cursor: 'pointer', color: '#38BDF8', padding: '4px 8px', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <ThumbsUpIcon size={12} /> Muhasebe Onayı
                              </button>
                            )}
                            {r.status === 'MUHASEBE_ONAYLADI' && (
                              <button onClick={() => handleMarkAsPaid(r.id)}
                                title="Ödendi İşaretle" disabled={isLoading}
                                style={{ background: 'rgba(74,222,128,0.15)', border: '1px solid rgba(74,222,128,0.3)', borderRadius: '6px', cursor: 'pointer', color: '#4ADE80', padding: '4px 8px', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <CheckCircleIcon size={12} /> Ödendi İşaretle
                              </button>
                            )}
                            {r.status !== 'MUHASEBE_ONAYLADI' && (
                            <button onClick={() => { setRejectReportId(r.id); setIsRejectModalOpen(true); }}
                              title="Reddet" disabled={isLoading}
                              style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: '6px', cursor: 'pointer', color: '#F87171', padding: '4px 8px', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <ThumbsDownIcon size={12} /> Reddet
                            </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════ TAB 3: BÜTÇE YÖNETİMİ ══════════ */}
          {activeTab === 'budgets' && (
            <>
              <div className="stock-toolbar">
                <div style={{ fontSize: '14px', color: '#94A3B8' }}>
                  {budgets.length} bütçe limiti tanımlı
                </div>
                <button onClick={() => setIsNewBudgetModalOpen(true)} className="btn-add-stock" disabled={isLoading}>
                  <PlusIcon size={20} /><span>Yeni Bütçe Limiti</span>
                </button>
              </div>

              {budgets.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: '#64748B', background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)' }}>Bütçe limiti tanımlanmamış</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                  {budgets.map(b => {
                    const monthPct = b.monthlyLimit > 0 ? Math.min((b.currentMonthSpent / b.monthlyLimit) * 100, 100) : 0;
                    const yearPct = b.yearlyLimit > 0 ? Math.min((b.currentYearSpent / b.yearlyLimit) * 100, 100) : 0;
                    const monthColor = monthPct > 90 ? '#F87171' : monthPct > 70 ? '#FBBF24' : '#34D399';
                    const yearColor = yearPct > 90 ? '#F87171' : yearPct > 70 ? '#FBBF24' : '#34D399';
                    return (
                      <div key={b.id} style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', padding: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                          <div>
                            <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '20px', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', fontWeight: '600' }}>
                              {b.targetType === 'DEPARTMENT' ? 'Departman' : b.targetType === 'EMPLOYEE' ? 'Çalışan' : 'Proje'}
                            </span>
                            <div style={{ fontWeight: '700', fontSize: '15px', color: '#F9FAFB', marginTop: '8px' }}>{b.targetName}</div>
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => openEditBudget(b)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#38BDF8' }}>
                              <EditIcon size={15} />
                            </button>
                            <button onClick={() => handleDeleteBudget(b.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F87171' }}>
                              <Trash2Icon size={15} />
                            </button>
                          </div>
                        </div>
                        {/* Monthly progress */}
                        <div style={{ marginBottom: '12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#94A3B8', marginBottom: '6px' }}>
                            <span>Aylık</span>
                            <span style={{ color: monthColor }}>₺{fmt(b.currentMonthSpent)} / ₺{fmt(b.monthlyLimit)}</span>
                          </div>
                          <div style={{ height: '6px', borderRadius: '3px', background: 'rgba(148,163,184,0.15)' }}>
                            <div style={{ height: '100%', borderRadius: '3px', background: monthColor, width: `${monthPct}%`, transition: 'width 0.3s' }} />
                          </div>
                        </div>
                        {/* Yearly progress */}
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#94A3B8', marginBottom: '6px' }}>
                            <span>Yıllık</span>
                            <span style={{ color: yearColor }}>₺{fmt(b.currentYearSpent)} / ₺{fmt(b.yearlyLimit)}</span>
                          </div>
                          <div style={{ height: '6px', borderRadius: '3px', background: 'rgba(148,163,184,0.15)' }}>
                            <div style={{ height: '100%', borderRadius: '3px', background: yearColor, width: `${yearPct}%`, transition: 'width 0.3s' }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ══════════ TAB 4: RAPORLAR ══════════ */}
          {activeTab === 'reports' && (
            <>
              {dashboard && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                  {[
                    { label: 'Toplam Masraf Formu', value: dashboard.totalReports, color: '#5EEAD4' },
                    { label: 'Onay Bekleyen', value: dashboard.pendingApproval, color: '#FBBF24' },
                    { label: 'Onaylanan', value: dashboard.approvedReports, color: '#34D399' },
                    { label: 'Reddedilen', value: dashboard.rejectedReports, color: '#F87171' },
                    { label: 'Ödenen', value: dashboard.paidReports, color: '#4ADE80' },
                    { label: 'Toplam Masraf Tutarı', value: `₺${fmt(dashboard.totalExpenseAmount)}`, color: '#5EEAD4', big: true },
                    { label: 'Toplam KDV', value: `₺${fmt(dashboard.totalKdvAmount)}`, color: '#A78BFA' },
                    { label: 'Bu Ay Masraf', value: `₺${fmt(dashboard.monthlyExpenseAmount)}`, color: '#38BDF8' },
                  ].map(c => (
                    <div key={c.label} style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', padding: '16px 20px', border: '1px solid rgba(148,163,184,0.15)' }}>
                      <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px' }}>{c.label}</div>
                      <div style={{ fontSize: c.big ? '24px' : '22px', fontWeight: '700', color: c.color }}>{c.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* KDV Summary */}
              {kdvSummary && kdvSummary.groups && kdvSummary.groups.length > 0 && (
                <div style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', overflow: 'hidden' }}>
                  <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(148,163,184,0.15)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <PieChartIcon size={18} style={{ color: '#A78BFA' }} />
                    <span style={{ fontWeight: '700', color: '#F9FAFB' }}>KDV Özet Raporu</span>
                    <span style={{ marginLeft: 'auto', color: '#A78BFA', fontWeight: '600' }}>Toplam KDV: ₺{fmt(kdvSummary.totalKdv)}</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                      <tr style={{ background: 'rgba(15,23,42,0.8)' }}>
                        <th style={{ padding: '10px 20px', textAlign: 'left', fontWeight: '600', color: '#94A3B8' }}>KDV Oranı</th>
                        <th style={{ padding: '10px 20px', textAlign: 'right', fontWeight: '600', color: '#94A3B8' }}>KDV Tutarı</th>
                        <th style={{ padding: '10px 20px', textAlign: 'right', fontWeight: '600', color: '#94A3B8' }}>Kalem Sayısı</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kdvSummary.groups.map((g, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                          <td style={{ padding: '10px 20px', color: '#E2E8F0' }}>%{g.kdvRate}</td>
                          <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: '600', color: '#A78BFA' }}>₺{fmt(g.totalKdvAmount)}</td>
                          <td style={{ padding: '10px 20px', textAlign: 'right', color: '#94A3B8' }}>{g.itemCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* ══════════ TAB 5: PROJELER ══════════ */}
          {activeTab === 'projects' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#F9FAFB' }}>Projeler</h3>
                <p style={{ fontSize: '13px', color: '#94A3B8' }}>Projeler, Proje Yönetimi sayfasından yönetilir</p>
              </div>
              <div style={{ background: 'rgba(31,41,55,0.8)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ background: 'rgba(15,23,42,0.8)' }}>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontWeight: '600', color: '#94A3B8' }}>Proje No</th>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontWeight: '600', color: '#94A3B8' }}>Proje Adı</th>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontWeight: '600', color: '#94A3B8' }}>Müşteri</th>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontWeight: '600', color: '#94A3B8' }}>Durum</th>
                      <th style={{ padding: '12px 20px', textAlign: 'right', fontWeight: '600', color: '#94A3B8' }}>Bütçe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.length === 0 ? (
                      <tr><td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#64748B' }}>Henüz proje eklenmemiş. Proje Yönetimi sayfasından proje ekleyebilirsiniz.</td></tr>
                    ) : projects.map(proj => (
                      <tr key={proj.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                        <td style={{ padding: '12px 20px', color: '#5EEAD4', fontFamily: 'monospace', fontWeight: '600' }}>{proj.code}</td>
                        <td style={{ padding: '12px 20px', color: '#E2E8F0', fontWeight: '600' }}>{proj.name}</td>
                        <td style={{ padding: '12px 20px', color: '#94A3B8' }}>{proj.customerName || '-'}</td>
                        <td style={{ padding: '12px 20px' }}>
                          <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '600',
                            background: proj.status === 'IN_PROGRESS' ? 'rgba(20,184,166,0.15)' : proj.status === 'COMPLETED' ? 'rgba(34,197,94,0.15)' : proj.status === 'PLANNING' ? 'rgba(59,130,246,0.15)' : 'rgba(251,191,36,0.15)',
                            color: proj.status === 'IN_PROGRESS' ? '#14B8A6' : proj.status === 'COMPLETED' ? '#22C55E' : proj.status === 'PLANNING' ? '#60A5FA' : '#FBBF24',
                          }}>{proj.status === 'IN_PROGRESS' ? 'Devam Ediyor' : proj.status === 'COMPLETED' ? 'Tamamlandı' : proj.status === 'PLANNING' ? 'Planlama' : proj.status === 'ON_HOLD' ? 'Beklemede' : proj.status}</span>
                        </td>
                        <td style={{ padding: '12px 20px', textAlign: 'right', color: '#E2E8F0', fontWeight: '500' }}>{proj.budget ? `₺${Number(proj.budget).toLocaleString('tr-TR')}` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

        </main>
      </div>

      {/* ══════════ MODALS ══════════ */}

      {/* New Report Modal */}
      {isNewReportModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setIsNewReportModalOpen(false)}>
          <div style={{ background: '#1E293B', borderRadius: '16px', width: '560px', maxHeight: '90vh', overflow: 'auto', border: '1px solid rgba(148,163,184,0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(148,163,184,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#F9FAFB' }}>Yeni Masraf Formu</h2>
              <button onClick={() => setIsNewReportModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleCreateReport} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Çalışan *</label>
                <select required value={newReportForm.employeeId}
                  onChange={e => {
                    const emp = employees.find(em => String(em.id) === e.target.value);
                    setNewReportForm(p => ({
                      ...p,
                      employeeId: e.target.value,
                      employeeName: emp ? (emp.fullName || `${emp.firstName} ${emp.lastName}`) : '',
                      departmentId: emp ? (emp.departmentId || '') : p.departmentId,
                    }));
                  }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }}>
                  <option value="">-- Çalışan Seçin --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName || `${emp.firstName} ${emp.lastName}`} {emp.position ? `(${emp.position})` : ''} {emp.departmentId ? `- ${emp.departmentId}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Departman</label>
                  <input readOnly value={newReportForm.departmentId} placeholder="Çalışan seçilince otomatik dolar"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.5)', color: '#94A3B8', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Para Birimi</label>
                  <select value={newReportForm.currency} onChange={e => setNewReportForm(p => ({...p, currency: e.target.value}))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }}>
                    <option value="TL">TL</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Başlık *</label>
                <input required value={newReportForm.title} onChange={e => setNewReportForm(p => ({...p, title: e.target.value}))}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Açıklama</label>
                <textarea value={newReportForm.description} onChange={e => setNewReportForm(p => ({...p, description: e.target.value}))} rows={3}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Dönem Başlangıç</label>
                  <input type="date" value={newReportForm.periodStart} onChange={e => setNewReportForm(p => ({...p, periodStart: e.target.value}))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Dönem Bitiş</label>
                  <input type="date" value={newReportForm.periodEnd} onChange={e => setNewReportForm(p => ({...p, periodEnd: e.target.value}))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Proje (Opsiyonel)</label>
                <select value={newReportForm.projectId}
                  onChange={e => {
                    const proj = projects.find(p => String(p.id) === e.target.value);
                    setNewReportForm(p => ({
                      ...p,
                      projectId: e.target.value,
                      projectName: proj ? proj.name : '',
                    }));
                  }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }}>
                  <option value="">-- Proje Seçin (Opsiyonel) --</option>
                  {projects.map(proj => (
                    <option key={proj.id} value={proj.id}>
                      [{proj.code}] {proj.name}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={isLoading} style={{ padding: '12px', borderRadius: '8px', border: 'none', background: '#14B8A6', color: '#0F172A', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                {isLoading ? 'Oluşturuluyor...' : 'Masraf Formu Oluştur'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Scan Modal */}
      {isReceiptScanModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => { setIsReceiptScanModalOpen(false); setScanResult(null); setReceiptFile(null); setReceiptPreview(null); }}>
          <div style={{ background: '#1E293B', borderRadius: '16px', width: '600px', maxHeight: '90vh', overflow: 'auto', border: '1px solid rgba(148,163,184,0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(148,163,184,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#F9FAFB', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CameraIcon size={20} style={{ color: '#A78BFA' }} /> AI Fiş / Fatura Tarama
              </h2>
              <button onClick={() => { setIsReceiptScanModalOpen(false); setScanResult(null); setReceiptFile(null); setReceiptPreview(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={20} /></button>
            </div>
            <div style={{ padding: '24px' }}>
              {/* Upload area */}
              <div style={{ border: '2px dashed rgba(167,139,250,0.3)', borderRadius: '12px', padding: '32px', textAlign: 'center', marginBottom: '20px', background: receiptPreview ? 'none' : 'rgba(167,139,250,0.05)' }}>
                {receiptPreview ? (
                  <img src={receiptPreview} alt="Fiş" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px', margin: '0 auto' }} />
                ) : (
                  <>
                    <UploadIcon size={40} style={{ color: '#A78BFA', margin: '0 auto 12px' }} />
                    <p style={{ color: '#94A3B8', fontSize: '14px' }}>Fiş veya fatura fotoğrafını yükleyin</p>
                    <p style={{ color: '#64748B', fontSize: '12px' }}>PNG, JPG, JPEG (Max 10MB)</p>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handleFileChange}
                  style={{ marginTop: '16px', fontSize: '13px', color: '#94A3B8' }} />
              </div>

              {/* Scan button */}
              <button onClick={handleScanReceipt} disabled={!receiptFile || isScanning}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: receiptFile ? '#A78BFA' : 'rgba(148,163,184,0.2)', color: receiptFile ? '#0F172A' : '#64748B', fontWeight: '700', fontSize: '14px', cursor: receiptFile ? 'pointer' : 'default', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {isScanning ? <><LoaderIcon size={16} className="animate-spin" /> Gemini AI Analiz Ediyor...</> : <><CameraIcon size={16} /> AI ile Tara</>}
              </button>

              {/* Scan result */}
              {scanResult && (
                <div style={{ background: 'rgba(15,23,42,0.8)', borderRadius: '12px', border: '1px solid rgba(167,139,250,0.2)', padding: '20px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#A78BFA', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircleIcon size={16} /> AI Analiz Sonucu
                    {scanResult.confidence_score && (
                      <span style={{ marginLeft: 'auto', fontSize: '12px', color: scanResult.confidence_score > 0.8 ? '#34D399' : '#FBBF24' }}>
                        Güven: %{Math.round(scanResult.confidence_score * 100)}
                      </span>
                    )}
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
                    {scanResult.tarih && <div><span style={{ color: '#64748B' }}>Tarih:</span> <span style={{ color: '#E2E8F0' }}>{scanResult.tarih}</span></div>}
                    {scanResult.tutar && <div><span style={{ color: '#64748B' }}>Tutar:</span> <span style={{ color: '#5EEAD4', fontWeight: '700' }}>{scanResult.tutar} {scanResult.para_birimi}</span></div>}
                    {scanResult.kdv_tutari && <div><span style={{ color: '#64748B' }}>KDV:</span> <span style={{ color: '#E2E8F0' }}>{scanResult.kdv_tutari} (%{scanResult.kdv_orani})</span></div>}
                    {scanResult.satici_bilgisi && <div><span style={{ color: '#64748B' }}>Satıcı:</span> <span style={{ color: '#E2E8F0' }}>{scanResult.satici_bilgisi}</span></div>}
                    {scanResult.fis_no && <div><span style={{ color: '#64748B' }}>Fiş No:</span> <span style={{ color: '#E2E8F0' }}>{scanResult.fis_no}</span></div>}
                    {scanResult.vergi_no && <div><span style={{ color: '#64748B' }}>Vergi No:</span> <span style={{ color: '#E2E8F0' }}>{scanResult.vergi_no}</span></div>}
                    {scanResult.kategori && <div><span style={{ color: '#64748B' }}>Kategori:</span> <span style={{ color: '#E2E8F0' }}>{categoryLabels[scanResult.kategori] || scanResult.kategori}</span></div>}
                    {scanResult.muhasebe_kodu && <div><span style={{ color: '#64748B' }}>Muhasebe Kodu:</span> <span style={{ color: '#E2E8F0' }}>{scanResult.muhasebe_kodu}</span></div>}
                  </div>

                  {selectedReport && (
                    <button onClick={addScanResultAsItem} disabled={isLoading}
                      style={{ width: '100%', marginTop: '16px', padding: '10px', borderRadius: '8px', border: 'none', background: '#14B8A6', color: '#0F172A', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                      {isLoading ? 'Ekleniyor...' : `"${selectedReport.reportNo}" Formuna Ekle`}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Budget Modal */}
      {isNewBudgetModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setIsNewBudgetModalOpen(false)}>
          <div style={{ background: '#1E293B', borderRadius: '16px', width: '480px', border: '1px solid rgba(148,163,184,0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(148,163,184,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#F9FAFB' }}>Yeni Bütçe Limiti</h2>
              <button onClick={() => setIsNewBudgetModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleCreateBudget} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Hedef Tipi *</label>
                <select required value={newBudgetForm.targetType} onChange={e => setNewBudgetForm(p => ({...p, targetType: e.target.value, targetId: '', targetName: ''}))}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }}>
                  <option value="DEPARTMENT">Departman</option>
                  <option value="EMPLOYEE">Çalışan</option>
                  <option value="PROJECT">Proje</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>
                  {newBudgetForm.targetType === 'DEPARTMENT' ? 'Departman Seçin *' : newBudgetForm.targetType === 'EMPLOYEE' ? 'Çalışan Seçin *' : 'Proje Seçin *'}
                </label>
                {newBudgetForm.targetType === 'EMPLOYEE' ? (
                  <select required value={newBudgetForm.targetId}
                    onChange={e => {
                      const emp = employees.find(em => String(em.id) === e.target.value);
                      setNewBudgetForm(p => ({
                        ...p,
                        targetId: e.target.value,
                        targetName: emp ? (emp.fullName || `${emp.firstName} ${emp.lastName}`) : '',
                      }));
                    }}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }}>
                    <option value="">-- Çalışan Seçin --</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName || `${emp.firstName} ${emp.lastName}`} {emp.position ? `(${emp.position})` : ''}
                      </option>
                    ))}
                  </select>
                ) : newBudgetForm.targetType === 'PROJECT' ? (
                  <select required value={newBudgetForm.targetId}
                    onChange={e => {
                      const proj = projects.find(p => String(p.id) === e.target.value);
                      setNewBudgetForm(p => ({
                        ...p,
                        targetId: e.target.value,
                        targetName: proj ? proj.name : '',
                      }));
                    }}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }}>
                    <option value="">-- Proje Seçin --</option>
                    {projects.map(proj => (
                      <option key={proj.id} value={proj.id}>
                        [{proj.code}] {proj.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select required value={newBudgetForm.targetId}
                    onChange={e => {
                      setNewBudgetForm(p => ({
                        ...p,
                        targetId: e.target.value,
                        targetName: e.target.value,
                      }));
                    }}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }}>
                    <option value="">-- Departman Seçin --</option>
                    {[...new Set(employees.map(e => e.departmentId).filter(Boolean))].sort().map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                )}
              </div>
              {newBudgetForm.targetName && (
                <div style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(94,234,212,0.08)', border: '1px solid rgba(94,234,212,0.15)', fontSize: '13px', color: '#5EEAD4' }}>
                  Seçilen: <strong>{newBudgetForm.targetName}</strong>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Aylık Limit (₺) *</label>
                  <input required type="number" step="0.01" value={newBudgetForm.monthlyLimit} onChange={e => setNewBudgetForm(p => ({...p, monthlyLimit: e.target.value}))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Yıllık Limit (₺) *</label>
                  <input required type="number" step="0.01" value={newBudgetForm.yearlyLimit} onChange={e => setNewBudgetForm(p => ({...p, yearlyLimit: e.target.value}))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }} />
                </div>
              </div>
              <button type="submit" disabled={isLoading} style={{ padding: '12px', borderRadius: '8px', border: 'none', background: '#14B8A6', color: '#0F172A', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                {isLoading ? 'Oluşturuluyor...' : 'Bütçe Limiti Oluştur'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Budget Modal */}
      {editBudgetId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setEditBudgetId(null)}>
          <div style={{ background: '#1E293B', borderRadius: '16px', width: '480px', border: '1px solid rgba(148,163,184,0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(148,163,184,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#F9FAFB' }}>Bütçe Limiti Düzenle</h2>
              <button onClick={() => setEditBudgetId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleUpdateBudget} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(94,234,212,0.08)', border: '1px solid rgba(94,234,212,0.15)', fontSize: '13px', color: '#5EEAD4' }}>
                {editBudgetForm.targetType === 'DEPARTMENT' ? 'Departman' : editBudgetForm.targetType === 'EMPLOYEE' ? 'Çalışan' : 'Proje'}: <strong>{editBudgetForm.targetName}</strong>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Aylık Limit (₺) *</label>
                  <input required type="number" step="0.01" value={editBudgetForm.monthlyLimit} onChange={e => setEditBudgetForm(p => ({...p, monthlyLimit: e.target.value}))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Yıllık Limit (₺) *</label>
                  <input required type="number" step="0.01" value={editBudgetForm.yearlyLimit} onChange={e => setEditBudgetForm(p => ({...p, yearlyLimit: e.target.value}))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button type="button" onClick={() => setEditBudgetId(null)}
                  style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'none', color: '#94A3B8', cursor: 'pointer', fontWeight: '600' }}>
                  İptal
                </button>
                <button type="submit" disabled={isLoading}
                  style={{ flex: 1, padding: '12px', borderRadius: '8px', border: 'none', background: '#14B8A6', color: '#0F172A', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
                  {isLoading ? 'Güncelleniyor...' : 'Güncelle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {isRejectModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => { setIsRejectModalOpen(false); setRejectReason(''); }}>
          <div style={{ background: '#1E293B', borderRadius: '16px', width: '440px', border: '1px solid rgba(148,163,184,0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(148,163,184,0.15)' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#F87171' }}>Masraf Formu Reddet</h2>
            </div>
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px', display: 'block' }}>Red Sebebi *</label>
                <textarea required value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={4}
                  placeholder="Red sebebini belirtiniz..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(15,23,42,0.8)', color: '#E2E8F0', fontSize: '14px', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => { setIsRejectModalOpen(false); setRejectReason(''); }}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'none', color: '#94A3B8', cursor: 'pointer', fontWeight: '600' }}>
                  İptal
                </button>
                <button onClick={handleReject} disabled={!rejectReason.trim() || isLoading}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#F87171', color: '#0F172A', fontWeight: '700', cursor: rejectReason.trim() ? 'pointer' : 'default' }}>
                  {isLoading ? 'Reddediliyor...' : 'Reddet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ExpenseManagementPage;
