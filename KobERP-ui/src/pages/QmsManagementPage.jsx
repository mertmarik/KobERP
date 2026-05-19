import { useState, useCallback, useEffect } from 'react';
import {
  ShieldCheckIcon,
  FileTextIcon,
  AlertTriangleIcon,
  UploadIcon,
  DownloadIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
  CheckCircleIcon,
  ClockIcon,
  ArchiveIcon,
  RefreshCwIcon,
  ChevronRightIcon,
  TrashIcon,
  EditIcon,
  UserIcon,
  CalendarIcon,
  TagIcon,
  BarChart2Icon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Sidebar from '../components/Sidebar';

const API_BASE = import.meta.env.VITE_API_QMS_URL || 'http://localhost:8000/api/qms';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const docStatusConfig = {
  TASLAK:  { label: 'Taslak',  color: '#94A3B8', bg: 'rgba(148,163,184,0.15)' },
  AKTIF:   { label: 'Aktif',   color: '#22C55E', bg: 'rgba(34,197,94,0.15)'   },
  REVIZE:  { label: 'Revize',  color: '#F59E0B', bg: 'rgba(245,158,11,0.15)'  },
  ARSIV:   { label: 'Arşiv',   color: '#EF4444', bg: 'rgba(239,68,68,0.15)'   },
};

const dofStatusConfig = {
  ACIK:    { label: 'Açık',    color: '#EF4444', bg: 'rgba(239,68,68,0.15)'   },
  ANALIZ:  { label: 'Analiz',  color: '#F59E0B', bg: 'rgba(245,158,11,0.15)'  },
  AKSIYON: { label: 'Aksiyon', color: '#3B82F6', bg: 'rgba(59,130,246,0.15)'  },
  KAPALI:  { label: 'Kapalı',  color: '#22C55E', bg: 'rgba(34,197,94,0.15)'   },
};

const dofSeverityConfig = {
  DUSUK:  { label: 'Düşük',  color: '#22C55E', bg: 'rgba(34,197,94,0.15)'   },
  ORTA:   { label: 'Orta',   color: '#F59E0B', bg: 'rgba(245,158,11,0.15)'  },
  YUKSEK: { label: 'Yüksek', color: '#F97316', bg: 'rgba(249,115,22,0.15)'  },
  KRITIK: { label: 'Kritik', color: '#EF4444', bg: 'rgba(239,68,68,0.15)'   },
};

const docCategoryLabels = {
  PROSEDUR: 'Prosedür', TALIMAT: 'Talimat', FORM: 'Form', POLITIKA: 'Politika',
};

const dofTypeLabels = {
  DUZELTICI: 'Düzeltici', ONLEYICI: 'Önleyici', GOZLEMSEL: 'Gözlemsel',
};

const dofSourceLabels = {
  MUSTERI_SIKAYETI: 'Müşteri Şikayeti',
  IC_DENETIM: 'İç Denetim',
  DIS_DENETIM: 'Dış Denetim',
  URUN_UYGUNSUZLUK: 'Ürün Uygunsuzluğu',
  PROSES: 'Proses',
};

const taskStatusConfig = {
  BEKLIYOR:    { label: 'Bekliyor',    color: '#94A3B8' },
  DEVAM_EDIYOR:{ label: 'Devam Ediyor',color: '#F59E0B' },
  TAMAMLANDI:  { label: 'Tamamlandı',  color: '#22C55E' },
};

function StatusBadge({ value, configMap }) {
  const cfg = configMap[value] || { label: value, color: '#94A3B8', bg: 'rgba(148,163,184,0.15)' };
  return (
    <span style={{
      background: cfg.bg,
      color: cfg.color,
      border: `1px solid ${cfg.color}40`,
      borderRadius: 6,
      padding: '2px 10px',
      fontSize: 12,
      fontWeight: 600,
    }}>
      {cfg.label}
    </span>
  );
}

function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, type === 'error' ? 5000 : 3000);
    return () => clearTimeout(t);
  }, [onClose, type]);
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      background: type === 'error' ? '#EF4444' : '#22C55E',
      color: '#fff', borderRadius: 10, padding: '12px 20px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.3)', maxWidth: 380,
      display: 'flex', alignItems: 'center', gap: 10,
    }}>
      {type === 'error' ? <AlertTriangleIcon size={18} /> : <CheckCircleIcon size={18} />}
      <span style={{ flex: 1 }}>{message}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
        <XIcon size={16} />
      </button>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
const QmsManagementPage = () => {
  const { accessToken, user } = useAuth();
  const [activeTab, setActiveTab] = useState('documents');
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  const jsonHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  // ─── DOCUMENT STATE ──────────────────────────────────────────────────────────
  const [documents, setDocuments] = useState([]);
  const [docLoading, setDocLoading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [docFilters, setDocFilters] = useState({ status: '', category: '', department: '', search: '' });
  const [showDocModal, setShowDocModal] = useState(false);
  const [showReviseModal, setShowReviseModal] = useState(false);
  const [docReviseTarget, setDocReviseTarget] = useState(null);
  const [docForm, setDocForm] = useState({
    title: '', description: '', category: 'PROSEDUR', department: '',
    preparedBy: '', reviewedBy: '', approvedBy: '', effectiveDate: '', expiryDate: '',
  });
  const [docFile, setDocFile] = useState(null);
  const [reviseFile, setReviseFile] = useState(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [docSaving, setDocSaving] = useState(false);

  const fetchDocuments = useCallback(async () => {
    setDocLoading(true);
    try {
      const params = new URLSearchParams();
      if (docFilters.status) params.append('status', docFilters.status);
      if (docFilters.category) params.append('category', docFilters.category);
      if (docFilters.department) params.append('department', docFilters.department);
      if (docFilters.search) params.append('search', docFilters.search);
      const res = await fetch(`${API_BASE}/documents?${params}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Dokümanlar yüklenemedi');
      setDocuments(await res.json());
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDocLoading(false);
    }
  }, [authHeaders, docFilters, showToast]);

  useEffect(() => { if (activeTab === 'documents') fetchDocuments(); }, [activeTab, fetchDocuments]);

  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!docFile) return showToast('Lütfen bir dosya seçin', 'error');
    setDocSaving(true);
    try {
      const fd = new FormData();
      fd.append('file', docFile);
      fd.append('data', new Blob([JSON.stringify(docForm)], { type: 'application/json' }));
      const res = await fetch(`${API_BASE}/documents`, {
        method: 'POST', headers: authHeaders(), body: fd,
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Yükleme hatası'); }
      showToast('Doküman başarıyla yüklendi');
      setShowDocModal(false);
      resetDocForm();
      fetchDocuments();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDocSaving(false);
    }
  };

  const handleDocStatusChange = async (doc, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/documents/${doc.id}/status`, {
        method: 'PUT',
        headers: jsonHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Durum değiştirilemedi'); }
      showToast(`Durum güncellendi: ${docStatusConfig[newStatus]?.label}`);
      fetchDocuments();
      if (selectedDoc?.id === doc.id) setSelectedDoc(await res.json());
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleDocDownload = async (doc) => {
    try {
      const res = await fetch(`${API_BASE}/documents/${doc.id}/url`, { headers: authHeaders() });
      if (!res.ok) throw new Error('İndirme bağlantısı alınamadı');
      const { downloadUrl } = await res.json();
      window.open(downloadUrl, '_blank');
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleRevise = async (e) => {
    e.preventDefault();
    if (!reviseFile) return showToast('Lütfen yeni dosya seçin', 'error');
    setDocSaving(true);
    try {
      const fd = new FormData();
      fd.append('file', reviseFile);
      if (revisionNote) fd.append('revisionNote', revisionNote);
      const res = await fetch(`${API_BASE}/documents/${docReviseTarget.id}/revise`, {
        method: 'POST', headers: authHeaders(), body: fd,
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Revizyon hatası'); }
      showToast('Revizyon başarıyla oluşturuldu');
      setShowReviseModal(false);
      setReviseFile(null);
      setRevisionNote('');
      setDocReviseTarget(null);
      fetchDocuments();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDocSaving(false);
    }
  };

  const handleDocDelete = async (doc) => {
    if (!window.confirm(`"${doc.title}" dokümanını silmek istediğinize emin misiniz?`)) return;
    try {
      const res = await fetch(`${API_BASE}/documents/${doc.id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Silinemedi');
      showToast('Doküman silindi');
      if (selectedDoc?.id === doc.id) setSelectedDoc(null);
      fetchDocuments();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const resetDocForm = () => {
    setDocForm({ title: '', description: '', category: 'PROSEDUR', department: '', preparedBy: '', reviewedBy: '', approvedBy: '', effectiveDate: '', expiryDate: '' });
    setDocFile(null);
  };

  // ─── DÖF STATE ───────────────────────────────────────────────────────────────
  const [dofs, setDofs] = useState([]);
  const [dofLoading, setDofLoading] = useState(false);
  const [selectedDof, setSelectedDof] = useState(null);
  const [dofFilters, setDofFilters] = useState({ status: '', severity: '', dofType: '', department: '', search: '' });
  const [showDofModal, setShowDofModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [dofStatusTarget, setDofStatusTarget] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [stats, setStats] = useState(null);
  const [dofForm, setDofForm] = useState({
    title: '', description: '', dofType: 'DUZELTICI', sourceType: 'MUSTERI_SIKAYETI',
    severity: 'ORTA', department: '', detectedBy: '', detectedAt: '', targetDate: '',
  });
  const [statusForm, setStatusForm] = useState({
    status: '', rootCauseAnalysis: '', correctiveAction: '', preventiveAction: '', closureReport: '',
  });
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignedTo: '', dueDate: '', notes: '' });
  const [dofSaving, setDofSaving] = useState(false);

  const fetchDofs = useCallback(async () => {
    setDofLoading(true);
    try {
      const params = new URLSearchParams();
      if (dofFilters.status) params.append('status', dofFilters.status);
      if (dofFilters.severity) params.append('severity', dofFilters.severity);
      if (dofFilters.dofType) params.append('dofType', dofFilters.dofType);
      if (dofFilters.department) params.append('department', dofFilters.department);
      if (dofFilters.search) params.append('search', dofFilters.search);
      const res = await fetch(`${API_BASE}/dof?${params}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('DÖF listesi yüklenemedi');
      setDofs(await res.json());
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDofLoading(false);
    }
  }, [authHeaders, dofFilters, showToast]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/dof/stats`, { headers: authHeaders() });
      if (res.ok) setStats(await res.json());
    } catch {}
  }, [authHeaders]);

  useEffect(() => {
    if (activeTab === 'dof') { fetchDofs(); fetchStats(); }
  }, [activeTab, fetchDofs, fetchStats]);

  const handleDofCreate = async (e) => {
    e.preventDefault();
    setDofSaving(true);
    try {
      const payload = { ...dofForm };
      if (payload.detectedAt) payload.detectedAt = new Date(payload.detectedAt).toISOString();
      const res = await fetch(`${API_BASE}/dof`, {
        method: 'POST', headers: jsonHeaders(), body: JSON.stringify(payload),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'DÖF oluşturulamadı'); }
      showToast('DÖF kaydı oluşturuldu');
      setShowDofModal(false);
      resetDofForm();
      fetchDofs(); fetchStats();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDofSaving(false);
    }
  };

  const handleDofStatusUpdate = async (e) => {
    e.preventDefault();
    setDofSaving(true);
    try {
      const res = await fetch(`${API_BASE}/dof/${dofStatusTarget.id}/status`, {
        method: 'PUT', headers: jsonHeaders(), body: JSON.stringify(statusForm),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Durum güncellenemedi'); }
      showToast('DÖF durumu güncellendi');
      setShowStatusModal(false);
      const updated = await res.json();
      setSelectedDof(updated);
      fetchDofs(); fetchStats();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDofSaving(false);
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!selectedDof) return;
    setDofSaving(true);
    try {
      const res = await fetch(`${API_BASE}/dof/${selectedDof.id}/tasks`, {
        method: 'POST', headers: jsonHeaders(), body: JSON.stringify(taskForm),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Görev eklenemedi'); }
      showToast('Görev eklendi');
      setShowTaskModal(false);
      setTaskForm({ title: '', description: '', assignedTo: '', dueDate: '', notes: '' });
      // Refresh selected DOF
      const dofRes = await fetch(`${API_BASE}/dof/${selectedDof.id}`, { headers: authHeaders() });
      if (dofRes.ok) setSelectedDof(await dofRes.json());
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDofSaving(false);
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      const res = await fetch(`${API_BASE}/dof/${selectedDof.id}/tasks/${taskId}/complete`, {
        method: 'PUT', headers: authHeaders(),
      });
      if (!res.ok) throw new Error('Görev tamamlanamadı');
      showToast('Görev tamamlandı');
      const dofRes = await fetch(`${API_BASE}/dof/${selectedDof.id}`, { headers: authHeaders() });
      if (dofRes.ok) setSelectedDof(await dofRes.json());
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleDofDelete = async (dof) => {
    if (!window.confirm(`"${dof.title}" DÖF kaydını silmek istediğinize emin misiniz?`)) return;
    try {
      await fetch(`${API_BASE}/dof/${dof.id}`, { method: 'DELETE', headers: authHeaders() });
      showToast('DÖF silindi');
      if (selectedDof?.id === dof.id) setSelectedDof(null);
      fetchDofs(); fetchStats();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const getNextDofStatus = (current) => {
    const flow = { ACIK: 'ANALIZ', ANALIZ: 'AKSIYON', AKSIYON: 'KAPALI' };
    return flow[current] || null;
  };

  const resetDofForm = () => {
    setDofForm({ title: '', description: '', dofType: 'DUZELTICI', sourceType: 'MUSTERI_SIKAYETI', severity: 'ORTA', department: '', detectedBy: '', detectedAt: '', targetDate: '' });
  };

  // ─── THEME ────────────────────────────────────────────────────────────────────
  const { theme } = useTheme();
  const isLight = theme === 'light' || (theme === 'system' && !window.matchMedia('(prefers-color-scheme: dark)').matches);
  const L = isLight;
  const border = L ? 'rgba(15,23,42,0.12)' : '#334155';
  const cardBg  = L ? '#FFFFFF'  : '#1E293B';
  const pageBg  = L ? '#F8FAFC'  : '#0F172A';
  const inputBg = L ? '#F8FAFC'  : '#0F172A';
  const textPrimary   = L ? '#0F172A'  : '#F1F5F9';
  const textSecondary = L ? '#64748B'  : '#94A3B8';
  const textBody      = L ? '#334155'  : '#CBD5E1';

  // ─── STYLES ──────────────────────────────────────────────────────────────────
  const s = {
    page: { minHeight: '100vh', background: pageBg, color: L ? '#0F172A' : '#E2E8F0' },
    header: { background: cardBg, borderBottom: `1px solid ${border}`, padding: '20px 24px 20px 88px', display: 'flex', alignItems: 'center', gap: 12 },
    headerTitle: { fontSize: 22, fontWeight: 700, color: textPrimary, margin: 0 },
    headerSub: { fontSize: 13, color: textSecondary, margin: 0 },
    tabs: { display: 'flex', gap: 4, padding: '16px 24px 0', borderBottom: `1px solid ${border}`, background: cardBg },
    tab: (active) => ({
      padding: '10px 20px', borderRadius: '8px 8px 0 0', border: 'none', cursor: 'pointer',
      background: active ? pageBg : 'transparent',
      color: active ? '#14B8A6' : textSecondary,
      fontWeight: active ? 700 : 400, fontSize: 14,
      borderBottom: active ? '2px solid #14B8A6' : '2px solid transparent',
    }),
    content: { padding: 24 },
    card: { background: cardBg, borderRadius: 12, border: `1px solid ${border}`, overflow: 'hidden' },
    toolbar: { display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' },
    input: {
      background: inputBg, border: `1px solid ${border}`, borderRadius: 8,
      color: L ? '#0F172A' : '#E2E8F0', padding: '8px 12px', fontSize: 14, outline: 'none',
    },
    select: {
      background: inputBg, border: `1px solid ${border}`, borderRadius: 8,
      color: L ? '#0F172A' : '#E2E8F0', padding: '8px 12px', fontSize: 14, outline: 'none', cursor: 'pointer',
    },
    btn: (variant = 'primary') => ({
      padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13,
      fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6,
      background: variant === 'primary' ? '#14B8A6' : variant === 'danger' ? 'rgba(239,68,68,0.15)' : (L ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.15)'),
      color: variant === 'primary' ? '#0F172A' : variant === 'danger' ? '#EF4444' : (L ? '#6366F1' : '#A78BFA'),
    }),
    table: { width: '100%', borderCollapse: 'collapse' },
    th: { padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: `1px solid ${border}`, whiteSpace: 'nowrap' },
    td: { padding: '12px 14px', fontSize: 13, borderBottom: `1px solid ${L ? 'rgba(15,23,42,0.06)' : '#1E293B'}`, color: textBody },
    trHover: (active) => ({ background: active ? 'rgba(20,184,166,0.08)' : 'transparent', cursor: 'pointer' }),
    sidePanel: { background: cardBg, borderLeft: `1px solid ${border}`, padding: 20, overflowY: 'auto', minWidth: 340, maxWidth: 420 },
    label: { fontSize: 11, color: '#64748B', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4, display: 'block' },
    value: { fontSize: 13, color: textBody, marginBottom: 12 },
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
    modal: { background: cardBg, borderRadius: 14, border: `1px solid ${border}`, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', padding: 24 },
    formGroup: { marginBottom: 16 },
    formLabel: { display: 'block', fontSize: 12, color: textSecondary, fontWeight: 600, marginBottom: 6 },
    formInput: { width: '100%', background: inputBg, border: `1px solid ${border}`, borderRadius: 8, color: L ? '#0F172A' : '#E2E8F0', padding: '10px 12px', fontSize: 14, outline: 'none', boxSizing: 'border-box' },
    formTextarea: { width: '100%', background: inputBg, border: `1px solid ${border}`, borderRadius: 8, color: L ? '#0F172A' : '#E2E8F0', padding: '10px 12px', fontSize: 14, outline: 'none', boxSizing: 'border-box', resize: 'vertical', minHeight: 80 },
    formRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
    statCard: (color) => ({ background: L ? '#FFFFFF' : '#0F172A', border: `1px solid ${color}40`, borderRadius: 10, padding: '14px 18px', textAlign: 'center', boxShadow: L ? '0 2px 8px rgba(15,23,42,0.06)' : 'none' }),
    statNum: (color) => ({ fontSize: 28, fontWeight: 700, color, margin: 0 }),
    statLabel: { fontSize: 11, color: '#64748B', marginTop: 2 },
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────────
  return (
    <div style={s.page}>
      <Sidebar />

      {/* Header */}
      <div style={s.header}>
        <ShieldCheckIcon size={28} color="#14B8A6" />
        <div>
          <h1 style={s.headerTitle}>Kalite Yönetim Sistemi</h1>
          <p style={s.headerSub}>QMS — Doküman Yönetimi & DÖF (Düzenleyici ve Önleyici Faaliyetler)</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        <button style={s.tab(activeTab === 'documents')} onClick={() => setActiveTab('documents')}>
          <FileTextIcon size={15} style={{ display: 'inline', marginRight: 6 }} />
          Doküman Yönetimi
        </button>
        <button style={s.tab(activeTab === 'dof')} onClick={() => setActiveTab('dof')}>
          <AlertTriangleIcon size={15} style={{ display: 'inline', marginRight: 6 }} />
          DÖF Kayıtları
        </button>
      </div>

      {/* ═══ DOCUMENTS TAB ════════════════════════════════════════════════════════ */}
      {activeTab === 'documents' && (
        <div style={s.content}>
          {/* Toolbar */}
          <div style={s.toolbar}>
            <button style={s.btn('primary')} onClick={() => { resetDocForm(); setShowDocModal(true); }}>
              <UploadIcon size={15} /> Doküman Yükle
            </button>
            <button style={s.btn('secondary')} onClick={fetchDocuments}>
              <RefreshCwIcon size={15} /> Yenile
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: inputBg, border: `1px solid ${border}`, borderRadius: 8, padding: '6px 12px', flex: 1, minWidth: 180, maxWidth: 280 }}>
              <SearchIcon size={14} color="#64748B" />
              <input placeholder="Ara..." value={docFilters.search}
                onChange={e => setDocFilters(f => ({ ...f, search: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && fetchDocuments()}
                style={{ background: 'none', border: 'none', color: L ? '#0F172A' : '#E2E8F0', outline: 'none', fontSize: 13, width: '100%' }} />
            </div>
            <select style={s.select} value={docFilters.status} onChange={e => setDocFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">Tüm Durumlar</option>
              {Object.entries(docStatusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select style={s.select} value={docFilters.category} onChange={e => setDocFilters(f => ({ ...f, category: e.target.value }))}>
              <option value="">Tüm Kategoriler</option>
              {Object.entries(docCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button style={s.btn('secondary')} onClick={fetchDocuments}><SearchIcon size={14} /></button>
          </div>

          {/* Table + Side Panel */}
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ ...s.card, flex: 1, overflow: 'hidden' }}>
              {docLoading ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Yükleniyor...</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={s.table}>
                    <thead>
                      <tr style={{ background: L ? 'rgba(15,23,42,0.06)' : '#0F172A' }}>
                        <th style={s.th}>Başlık</th>
                        <th style={s.th}>Kategori</th>
                        <th style={s.th}>Versiyon</th>
                        <th style={s.th}>Durum</th>
                        <th style={s.th}>Departman</th>
                        <th style={s.th}>İşlemler</th>
                      </tr>
                    </thead>
                    <tbody>
                      {documents.length === 0 && (
                        <tr><td colSpan={7} style={{ ...s.td, textAlign: 'center', color: '#64748B', padding: 32 }}>Doküman bulunamadı</td></tr>
                      )}
                      {documents.map(doc => (
                        <tr key={doc.id} style={s.trHover(selectedDoc?.id === doc.id)}
                          onClick={() => setSelectedDoc(doc)}>
                          <td style={s.td}><span style={{ color: '#14B8A6', fontWeight: 600 }}>{doc.docNo}</span></td>
                          <td style={s.td}>{doc.title}</td>
                          <td style={s.td}><TagIcon size={12} style={{ marginRight: 4 }} />{docCategoryLabels[doc.category] || doc.category}</td>
                          <td style={s.td}>{doc.version}</td>
                          <td style={s.td}><StatusBadge value={doc.status} configMap={docStatusConfig} /></td>
                          <td style={s.td}>{doc.department || '—'}</td>
                          <td style={s.td} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <button title="İndir" style={{ ...s.btn('secondary'), padding: '5px 8px' }} onClick={() => handleDocDownload(doc)}>
                                <DownloadIcon size={13} />
                              </button>
                              <button title="Revizyon" style={{ ...s.btn('secondary'), padding: '5px 8px' }} onClick={() => { setDocReviseTarget(doc); setShowReviseModal(true); }}>
                                <RefreshCwIcon size={13} />
                              </button>
                              <button title="Sil" style={{ ...s.btn('danger'), padding: '5px 8px' }} onClick={() => handleDocDelete(doc)}>
                                <TrashIcon size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Document Detail Panel */}
            {selectedDoc && (
              <div style={s.sidePanel}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span style={{ fontWeight: 700, color: textPrimary, fontSize: 15 }}>Doküman Detayı</span>
                  <button onClick={() => setSelectedDoc(null)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}>
                    <XIcon size={18} />
                  </button>
                </div>
                <span style={s.label}>Dok No</span>
                <div style={{ ...s.value, color: '#14B8A6', fontWeight: 700 }}>{selectedDoc.docNo}</div>
                <span style={s.label}>Başlık</span>
                <div style={s.value}>{selectedDoc.title}</div>
                <span style={s.label}>Açıklama</span>
                <div style={s.value}>{selectedDoc.description || '—'}</div>
                <div style={s.formRow}>
                  <div>
                    <span style={s.label}>Kategori</span>
                    <div style={s.value}>{docCategoryLabels[selectedDoc.category]}</div>
                  </div>
                  <div>
                    <span style={s.label}>Versiyon</span>
                    <div style={s.value}>{selectedDoc.version}</div>
                  </div>
                </div>
                <span style={s.label}>Durum</span>
                <div style={{ marginBottom: 12 }}><StatusBadge value={selectedDoc.status} configMap={docStatusConfig} /></div>
                <span style={s.label}>Departman</span>
                <div style={s.value}>{selectedDoc.department || '—'}</div>
                <div style={s.formRow}>
                  <div>
                    <span style={s.label}>Hazırlayan</span>
                    <div style={s.value}>{selectedDoc.preparedBy || '—'}</div>
                  </div>
                  <div>
                    <span style={s.label}>Onaylayan</span>
                    <div style={s.value}>{selectedDoc.approvedBy || '—'}</div>
                  </div>
                </div>
                {selectedDoc.effectiveDate && (
                  <>
                    <span style={s.label}>Geçerlilik Tarihi</span>
                    <div style={s.value}>{selectedDoc.effectiveDate}</div>
                  </>
                )}
                {selectedDoc.revisionNote && (
                  <>
                    <span style={s.label}>Revizyon Notu</span>
                    <div style={s.value}>{selectedDoc.revisionNote}</div>
                  </>
                )}
                {/* Status actions */}
                <div style={{ marginTop: 12, borderTop: '1px solid #334155', paddingTop: 12 }}>
                  <span style={s.label}>Durum Değiştir</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {selectedDoc.status === 'TASLAK' && (
                      <button style={s.btn('primary')} onClick={() => handleDocStatusChange(selectedDoc, 'AKTIF')}>
                        <CheckCircleIcon size={13} /> Aktifleştir
                      </button>
                    )}
                    {selectedDoc.status === 'AKTIF' && (
                      <button style={s.btn('secondary')} onClick={() => handleDocStatusChange(selectedDoc, 'ARSIV')}>
                        <ArchiveIcon size={13} /> Arşivle
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ DÖF TAB ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'dof' && (
        <div style={s.content}>
          {/* Stats */}
          {stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12, marginBottom: 20 }}>
              <div style={s.statCard('#EF4444')}>
                <p style={s.statNum('#EF4444')}>{stats.dofAcik}</p>
                <p style={s.statLabel}>Açık DÖF</p>
              </div>
              <div style={s.statCard('#F59E0B')}>
                <p style={s.statNum('#F59E0B')}>{stats.dofAnaliz}</p>
                <p style={s.statLabel}>Analiz</p>
              </div>
              <div style={s.statCard('#3B82F6')}>
                <p style={s.statNum('#3B82F6')}>{stats.dofAksiyon}</p>
                <p style={s.statLabel}>Aksiyon</p>
              </div>
              <div style={s.statCard('#22C55E')}>
                <p style={s.statNum('#22C55E')}>{stats.dofKapali}</p>
                <p style={s.statLabel}>Kapalı</p>
              </div>
              <div style={s.statCard('#EF4444')}>
                <p style={s.statNum('#EF4444')}>{stats.dofKritik}</p>
                <p style={s.statLabel}>Kritik</p>
              </div>
              <div style={s.statCard('#14B8A6')}>
                <p style={s.statNum('#14B8A6')}>{stats.docAktif}</p>
                <p style={s.statLabel}>Aktif Doküman</p>
              </div>
            </div>
          )}

          {/* Toolbar */}
          <div style={s.toolbar}>
            <button style={s.btn('primary')} onClick={() => { resetDofForm(); setShowDofModal(true); }}>
              <PlusIcon size={15} /> Yeni DÖF
            </button>
            <button style={s.btn('secondary')} onClick={() => { fetchDofs(); fetchStats(); }}>
              <RefreshCwIcon size={15} /> Yenile
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: inputBg, border: `1px solid ${border}`, borderRadius: 8, padding: '6px 12px', flex: 1, minWidth: 180, maxWidth: 280 }}>
              <SearchIcon size={14} color="#64748B" />
              <input placeholder="Ara..." value={dofFilters.search}
                onChange={e => setDofFilters(f => ({ ...f, search: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && fetchDofs()}
                style={{ background: 'none', border: 'none', color: L ? '#0F172A' : '#E2E8F0', outline: 'none', fontSize: 13, width: '100%' }} />
            </div>
            <select style={s.select} value={dofFilters.status} onChange={e => setDofFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">Tüm Durumlar</option>
              {Object.entries(dofStatusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select style={s.select} value={dofFilters.severity} onChange={e => setDofFilters(f => ({ ...f, severity: e.target.value }))}>
              <option value="">Tüm Şiddetler</option>
              {Object.entries(dofSeverityConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button style={s.btn('secondary')} onClick={fetchDofs}><SearchIcon size={14} /></button>
          </div>

          {/* Table + Side Panel */}
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ ...s.card, flex: 1, overflow: 'hidden' }}>
              {dofLoading ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Yükleniyor...</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={s.table}>
                    <thead>
                      <tr style={{ background: L ? 'rgba(15,23,42,0.06)' : '#0F172A' }}>
                        <th style={s.th}>DÖF No</th>
                        <th style={s.th}>Başlık</th>
                        <th style={s.th}>Tip</th>
                        <th style={s.th}>Şiddet</th>
                        <th style={s.th}>Durum</th>
                        <th style={s.th}>Departman</th>
                        <th style={s.th}>Hedef Tarih</th>
                        <th style={s.th}>İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dofs.length === 0 && (
                        <tr><td colSpan={8} style={{ ...s.td, textAlign: 'center', color: '#64748B', padding: 32 }}>DÖF kaydı bulunamadı</td></tr>
                      )}
                      {dofs.map(dof => (
                        <tr key={dof.id} style={s.trHover(selectedDof?.id === dof.id)}
                          onClick={() => setSelectedDof(dof)}>
                          <td style={s.td}><span style={{ color: '#14B8A6', fontWeight: 600 }}>{dof.dofNo}</span></td>
                          <td style={s.td}>{dof.title}</td>
                          <td style={s.td}>{dofTypeLabels[dof.dofType] || dof.dofType}</td>
                          <td style={s.td}><StatusBadge value={dof.severity} configMap={dofSeverityConfig} /></td>
                          <td style={s.td}><StatusBadge value={dof.status} configMap={dofStatusConfig} /></td>
                          <td style={s.td}>{dof.department || '—'}</td>
                          <td style={s.td}>{dof.targetDate || '—'}</td>
                          <td style={s.td} onClick={e => e.stopPropagation()}>
                            <button style={{ ...s.btn('danger'), padding: '5px 8px' }} onClick={() => handleDofDelete(dof)}>
                              <TrashIcon size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* DÖF Detail Panel */}
            {selectedDof && (
              <div style={s.sidePanel}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span style={{ fontWeight: 700, color: textPrimary, fontSize: 15 }}>DÖF Detayı</span>
                  <button onClick={() => setSelectedDof(null)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}>
                    <XIcon size={18} />
                  </button>
                </div>
                <span style={{ ...s.value, color: '#14B8A6', fontWeight: 700, fontSize: 14 }}>{selectedDof.dofNo}</span>
                <span style={s.label}>Başlık</span>
                <div style={s.value}>{selectedDof.title}</div>
                <span style={s.label}>Açıklama</span>
                <div style={s.value}>{selectedDof.description}</div>
                <div style={s.formRow}>
                  <div>
                    <span style={s.label}>Tip</span>
                    <div style={s.value}>{dofTypeLabels[selectedDof.dofType]}</div>
                  </div>
                  <div>
                    <span style={s.label}>Kaynak</span>
                    <div style={s.value}>{dofSourceLabels[selectedDof.sourceType] || selectedDof.sourceType}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <StatusBadge value={selectedDof.severity} configMap={dofSeverityConfig} />
                  <StatusBadge value={selectedDof.status} configMap={dofStatusConfig} />
                </div>
                <span style={s.label}>Departman</span>
                <div style={s.value}>{selectedDof.department || '—'}</div>
                {selectedDof.detectedBy && (
                  <>
                    <span style={s.label}>Tespit Eden</span>
                    <div style={s.value}>{selectedDof.detectedBy}</div>
                  </>
                )}
                {selectedDof.rootCauseAnalysis && (
                  <>
                    <span style={s.label}>Kök Neden Analizi</span>
                    <div style={s.value}>{selectedDof.rootCauseAnalysis}</div>
                  </>
                )}
                {selectedDof.correctiveAction && (
                  <>
                    <span style={s.label}>Düzeltici Faaliyet</span>
                    <div style={s.value}>{selectedDof.correctiveAction}</div>
                  </>
                )}
                {selectedDof.closureReport && (
                  <>
                    <span style={s.label}>Kapatma Raporu</span>
                    <div style={s.value}>{selectedDof.closureReport}</div>
                  </>
                )}

                {/* Status Progression */}
                {selectedDof.status !== 'KAPALI' && (
                  <div style={{ marginTop: 12, borderTop: '1px solid #334155', paddingTop: 12 }}>
                    <button style={s.btn('primary')} onClick={() => {
                      const next = getNextDofStatus(selectedDof.status);
                      if (next) { setStatusForm({ status: next, rootCauseAnalysis: '', correctiveAction: '', preventiveAction: '', closureReport: '' }); setDofStatusTarget(selectedDof); setShowStatusModal(true); }
                    }}>
                      <ChevronRightIcon size={14} /> Sonraki Aşamaya Geçir
                    </button>
                  </div>
                )}

                {/* Tasks */}
                <div style={{ marginTop: 16, borderTop: '1px solid #334155', paddingTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#94A3B8' }}>
                      Görevler ({selectedDof.tasks?.length || 0})
                    </span>
                    <button style={{ ...s.btn('secondary'), padding: '4px 10px', fontSize: 12 }} onClick={() => setShowTaskModal(true)}>
                      <PlusIcon size={12} /> Ekle
                    </button>
                  </div>
                  {(selectedDof.tasks || []).length === 0 && (
                    <div style={{ fontSize: 12, color: '#475569', padding: '8px 0' }}>Henüz görev eklenmemiş</div>
                  )}
                  {(selectedDof.tasks || []).map(task => (
                    <div key={task.id} style={{ background: L ? '#F8FAFC' : '#0F172A', borderRadius: 8, padding: 10, marginBottom: 8, border: `1px solid ${border}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span style={{ fontSize: 13, color: L ? '#0F172A' : '#E2E8F0', fontWeight: 500 }}>{task.title}</span>
                        <span style={{ fontSize: 11, color: taskStatusConfig[task.status]?.color || '#94A3B8', fontWeight: 600 }}>
                          {taskStatusConfig[task.status]?.label || task.status}
                        </span>
                      </div>
                      {task.assignedTo && <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}><UserIcon size={10} style={{ marginRight: 3 }} />{task.assignedTo}</div>}
                      {task.dueDate && <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}><CalendarIcon size={10} style={{ marginRight: 3 }} />{task.dueDate}</div>}
                      {task.status !== 'TAMAMLANDI' && (
                        <button style={{ marginTop: 6, ...s.btn('primary'), padding: '3px 10px', fontSize: 11 }} onClick={() => handleCompleteTask(task.id)}>
                          <CheckCircleIcon size={11} /> Tamamla
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MODALS ─────────────────────────────────────────────────────────────── */}

      {/* Document Upload Modal */}
      {showDocModal && (
        <div style={s.modalOverlay} onClick={() => setShowDocModal(false)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: textPrimary }}>Doküman Yükle</h2>
              <button onClick={() => setShowDocModal(false)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleDocUpload}>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Dosya Seç *</label>
                <input type="file" required onChange={e => setDocFile(e.target.files[0])}
                  style={{ ...s.formInput, padding: '8px' }} />
              </div>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Başlık *</label>
                <input required style={s.formInput} value={docForm.title}
                  onChange={e => setDocForm(f => ({ ...f, title: e.target.value }))} placeholder="Doküman başlığı" />
              </div>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Açıklama</label>
                <textarea style={s.formTextarea} value={docForm.description}
                  onChange={e => setDocForm(f => ({ ...f, description: e.target.value }))} placeholder="Kısa açıklama..." />
              </div>
              <div style={{ ...s.formGroup, ...s.formRow }}>
                <div>
                  <label style={s.formLabel}>Kategori *</label>
                  <select required style={{ ...s.formInput }} value={docForm.category}
                    onChange={e => setDocForm(f => ({ ...f, category: e.target.value }))}>
                    {Object.entries(docCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label style={s.formLabel}>Departman *</label>
                  <input required style={s.formInput} value={docForm.department}
                    onChange={e => setDocForm(f => ({ ...f, department: e.target.value }))} placeholder="Departman adı" />
                </div>
              </div>
              <div style={{ ...s.formGroup, ...s.formRow }}>
                <div>
                  <label style={s.formLabel}>Hazırlayan</label>
                  <input style={s.formInput} value={docForm.preparedBy}
                    onChange={e => setDocForm(f => ({ ...f, preparedBy: e.target.value }))} />
                </div>
                <div>
                  <label style={s.formLabel}>Onaylayan</label>
                  <input style={s.formInput} value={docForm.approvedBy}
                    onChange={e => setDocForm(f => ({ ...f, approvedBy: e.target.value }))} />
                </div>
              </div>
              <div style={{ ...s.formGroup, ...s.formRow }}>
                <div>
                  <label style={s.formLabel}>Geçerlilik Tarihi</label>
                  <input type="date" style={s.formInput} value={docForm.effectiveDate}
                    onChange={e => setDocForm(f => ({ ...f, effectiveDate: e.target.value }))} />
                </div>
                <div>
                  <label style={s.formLabel}>Bitiş Tarihi</label>
                  <input type="date" style={s.formInput} value={docForm.expiryDate}
                    onChange={e => setDocForm(f => ({ ...f, expiryDate: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" style={s.btn('secondary')} onClick={() => setShowDocModal(false)}>İptal</button>
                <button type="submit" style={s.btn('primary')} disabled={docSaving}>
                  <UploadIcon size={14} /> {docSaving ? 'Yükleniyor...' : 'Yükle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revise Modal */}
      {showReviseModal && (
        <div style={s.modalOverlay} onClick={() => setShowReviseModal(false)}>
          <div style={{ ...s.modal, maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: textPrimary }}>Revizyon Oluştur</h2>
              <button onClick={() => setShowReviseModal(false)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}><XIcon size={20} /></button>
            </div>
            <div style={{ marginBottom: 16, padding: 10, background: L ? '#F0FDF9' : '#0F172A', borderRadius: 8, border: `1px solid ${border}` }}>
              <div style={{ fontSize: 12, color: '#64748B' }}>Mevcut doküman:</div>
              <div style={{ fontSize: 13, color: '#14B8A6', fontWeight: 600 }}>{docReviseTarget?.docNo} — {docReviseTarget?.title}</div>
            </div>
            <form onSubmit={handleRevise}>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Yeni Dosya *</label>
                <input type="file" required onChange={e => setReviseFile(e.target.files[0])} style={{ ...s.formInput, padding: '8px' }} />
              </div>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Revizyon Notu</label>
                <textarea style={s.formTextarea} value={revisionNote}
                  onChange={e => setRevisionNote(e.target.value)} placeholder="Bu revizyonda ne değiştirildi?" />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" style={s.btn('secondary')} onClick={() => setShowReviseModal(false)}>İptal</button>
                <button type="submit" style={s.btn('primary')} disabled={docSaving}>
                  <RefreshCwIcon size={14} /> {docSaving ? 'İşleniyor...' : 'Revizyon Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DÖF Create Modal */}
      {showDofModal && (
        <div style={s.modalOverlay} onClick={() => setShowDofModal(false)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: textPrimary }}>Yeni DÖF Kaydı</h2>
              <button onClick={() => setShowDofModal(false)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleDofCreate}>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Başlık *</label>
                <input required style={s.formInput} value={dofForm.title}
                  onChange={e => setDofForm(f => ({ ...f, title: e.target.value }))} placeholder="DÖF başlığı" />
              </div>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Açıklama *</label>
                <textarea required style={s.formTextarea} value={dofForm.description}
                  onChange={e => setDofForm(f => ({ ...f, description: e.target.value }))} placeholder="Uygunsuzluk detayları..." />
              </div>
              <div style={{ ...s.formGroup, ...s.formRow }}>
                <div>
                  <label style={s.formLabel}>DÖF Tipi *</label>
                  <select required style={s.formInput} value={dofForm.dofType}
                    onChange={e => setDofForm(f => ({ ...f, dofType: e.target.value }))}>
                    {Object.entries(dofTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label style={s.formLabel}>Kaynak Tipi *</label>
                  <select required style={s.formInput} value={dofForm.sourceType}
                    onChange={e => setDofForm(f => ({ ...f, sourceType: e.target.value }))}>
                    {Object.entries(dofSourceLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ ...s.formGroup, ...s.formRow }}>
                <div>
                  <label style={s.formLabel}>Şiddet *</label>
                  <select required style={s.formInput} value={dofForm.severity}
                    onChange={e => setDofForm(f => ({ ...f, severity: e.target.value }))}>
                    {Object.entries(dofSeverityConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={s.formLabel}>Departman *</label>
                  <input required style={s.formInput} value={dofForm.department}
                    onChange={e => setDofForm(f => ({ ...f, department: e.target.value }))} placeholder="Departman" />
                </div>
              </div>
              <div style={{ ...s.formGroup, ...s.formRow }}>
                <div>
                  <label style={s.formLabel}>Tespit Eden</label>
                  <input style={s.formInput} value={dofForm.detectedBy}
                    onChange={e => setDofForm(f => ({ ...f, detectedBy: e.target.value }))} />
                </div>
                <div>
                  <label style={s.formLabel}>Hedef Tarih</label>
                  <input type="date" style={s.formInput} value={dofForm.targetDate}
                    onChange={e => setDofForm(f => ({ ...f, targetDate: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" style={s.btn('secondary')} onClick={() => setShowDofModal(false)}>İptal</button>
                <button type="submit" style={s.btn('primary')} disabled={dofSaving}>
                  <PlusIcon size={14} /> {dofSaving ? 'Kaydediliyor...' : 'DÖF Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DÖF Status Update Modal */}
      {showStatusModal && dofStatusTarget && (
        <div style={s.modalOverlay} onClick={() => setShowStatusModal(false)}>
          <div style={{ ...s.modal, maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: textPrimary }}>
                DÖF Aşama Geçişi → <StatusBadge value={statusForm.status} configMap={dofStatusConfig} />
              </h2>
              <button onClick={() => setShowStatusModal(false)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleDofStatusUpdate}>
              {(statusForm.status === 'ANALIZ' || statusForm.status === 'AKSIYON' || statusForm.status === 'KAPALI') && (
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Kök Neden Analizi</label>
                  <textarea style={s.formTextarea} value={statusForm.rootCauseAnalysis}
                    onChange={e => setStatusForm(f => ({ ...f, rootCauseAnalysis: e.target.value }))} placeholder="Sorunun kök nedeni..." />
                </div>
              )}
              {(statusForm.status === 'AKSIYON' || statusForm.status === 'KAPALI') && (
                <>
                  <div style={s.formGroup}>
                    <label style={s.formLabel}>Düzeltici Faaliyet</label>
                    <textarea style={s.formTextarea} value={statusForm.correctiveAction}
                      onChange={e => setStatusForm(f => ({ ...f, correctiveAction: e.target.value }))} placeholder="Alınan düzeltici önlemler..." />
                  </div>
                  <div style={s.formGroup}>
                    <label style={s.formLabel}>Önleyici Faaliyet</label>
                    <textarea style={s.formTextarea} value={statusForm.preventiveAction}
                      onChange={e => setStatusForm(f => ({ ...f, preventiveAction: e.target.value }))} placeholder="Tekrarlanmaması için alınan önlemler..." />
                  </div>
                </>
              )}
              {statusForm.status === 'KAPALI' && (
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Kapatma Raporu *</label>
                  <textarea required style={s.formTextarea} value={statusForm.closureReport}
                    onChange={e => setStatusForm(f => ({ ...f, closureReport: e.target.value }))} placeholder="DÖF kapatma özeti (zorunlu)..." />
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" style={s.btn('secondary')} onClick={() => setShowStatusModal(false)}>İptal</button>
                <button type="submit" style={s.btn('primary')} disabled={dofSaving}>
                  <CheckCircleIcon size={14} /> {dofSaving ? 'Güncelleniyor...' : 'Onayla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showTaskModal && (
        <div style={s.modalOverlay} onClick={() => setShowTaskModal(false)}>
          <div style={{ ...s.modal, maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: textPrimary }}>Görev Ekle</h2>
              <button onClick={() => setShowTaskModal(false)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleAddTask}>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Görev Başlığı *</label>
                <input required style={s.formInput} value={taskForm.title}
                  onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} placeholder="Görev başlığı" />
              </div>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Açıklama</label>
                <textarea style={s.formTextarea} value={taskForm.description}
                  onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} placeholder="Görev detayı..." />
              </div>
              <div style={{ ...s.formGroup, ...s.formRow }}>
                <div>
                  <label style={s.formLabel}>Sorumlu</label>
                  <input style={s.formInput} value={taskForm.assignedTo}
                    onChange={e => setTaskForm(f => ({ ...f, assignedTo: e.target.value }))} placeholder="Kişi adı" />
                </div>
                <div>
                  <label style={s.formLabel}>Bitiş Tarihi</label>
                  <input type="date" style={s.formInput} value={taskForm.dueDate}
                    onChange={e => setTaskForm(f => ({ ...f, dueDate: e.target.value }))} />
                </div>
              </div>
              <div style={s.formGroup}>
                <label style={s.formLabel}>Notlar</label>
                <textarea style={{ ...s.formTextarea, minHeight: 60 }} value={taskForm.notes}
                  onChange={e => setTaskForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" style={s.btn('secondary')} onClick={() => setShowTaskModal(false)}>İptal</button>
                <button type="submit" style={s.btn('primary')} disabled={dofSaving}>
                  <PlusIcon size={14} /> {dofSaving ? 'Ekleniyor...' : 'Görev Ekle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default QmsManagementPage;
