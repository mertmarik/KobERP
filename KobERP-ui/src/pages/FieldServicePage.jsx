import { useState, useEffect, useCallback } from 'react';
import {
  WrenchIcon,
  PlusIcon,
  XIcon,
  SearchIcon,
  FilterIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  LoaderIcon,
  Trash2Icon,
  ClipboardListIcon,
  BarChart3Icon,
  CpuIcon,
  CalendarIcon,
  MessageSquareIcon,
  Edit2Icon,
  EyeIcon,
  AlertTriangleIcon,
  SendIcon,
  SparklesIcon,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

// ─── Constants ─────────────────────────────────────────────────────────

const FIELDSERVICE_API = import.meta.env.VITE_API_FIELDSERVICE_URL || 'http://localhost:8090/api';
const EMPLOYEE_API = import.meta.env.VITE_API_EMPLOYEE_URL || 'http://localhost:8083';
const AI_API = import.meta.env.VITE_API_AI_URL || 'http://localhost:8004';

const TABS = [
  { key: 'tickets', label: 'Servis Talepleri', icon: ClipboardListIcon },
  { key: 'devices', label: 'Kurulu Cihazlar', icon: CpuIcon },
  { key: 'maintenance', label: 'Bakım Planları', icon: CalendarIcon },
  { key: 'dashboard', label: 'SLA Dashboard', icon: BarChart3Icon },
];

const ticketStatusStyle = {
  OPEN:             { bg: 'rgba(30,41,59,0.8)', color: '#94A3B8', label: 'Açık' },
  IN_PROGRESS:      { bg: 'rgba(56,189,248,0.15)', color: '#38BDF8', label: 'İşlemde' },
  WAITING_PARTS:    { bg: 'rgba(251,191,36,0.15)', color: '#FBBF24', label: 'Parça Bekliyor' },
  WAITING_CUSTOMER: { bg: 'rgba(251,191,36,0.15)', color: '#FBBF24', label: 'Müşteri Bekliyor' },
  RESOLVED:         { bg: 'rgba(52,211,153,0.15)', color: '#34D399', label: 'Çözüldü' },
  CLOSED:           { bg: 'rgba(107,114,128,0.15)', color: '#6B7280', label: 'Kapalı' },
};

const deviceStatusStyle = {
  ACTIVE:       { bg: 'rgba(52,211,153,0.15)', color: '#34D399', label: 'Aktif' },
  INACTIVE:     { bg: 'rgba(30,41,59,0.8)', color: '#94A3B8', label: 'Pasif' },
  UNDER_REPAIR: { bg: 'rgba(251,191,36,0.15)', color: '#FBBF24', label: 'Tamirde' },
  RETIRED:      { bg: 'rgba(248,113,113,0.15)', color: '#F87171', label: 'Kullanım Dışı' },
};

const maintenanceStatusStyle = {
  PLANNED:   { bg: 'rgba(30,41,59,0.8)', color: '#94A3B8', label: 'Planlandı' },
  COMPLETED: { bg: 'rgba(52,211,153,0.15)', color: '#34D399', label: 'Tamamlandı' },
  OVERDUE:   { bg: 'rgba(248,113,113,0.15)', color: '#F87171', label: 'Gecikmiş' },
  CANCELLED: { bg: 'rgba(107,114,128,0.15)', color: '#6B7280', label: 'İptal' },
};

const priorityStyle = {
  LOW:      { bg: 'rgba(30,41,59,0.8)', color: '#94A3B8', label: 'Düşük' },
  MEDIUM:   { bg: 'rgba(56,189,248,0.15)', color: '#38BDF8', label: 'Orta' },
  HIGH:     { bg: 'rgba(251,191,36,0.15)', color: '#FBBF24', label: 'Yüksek' },
  CRITICAL: { bg: 'rgba(248,113,113,0.15)', color: '#F87171', label: 'Kritik' },
};

const categoryLabels = {
  ARIZA: 'Arıza', BAKIM: 'Bakım', GARANTI: 'Garanti', BILGI: 'Bilgi', SIKAYET: 'Şikayet'
};
const channelLabels = {
  PHONE: 'Telefon', EMAIL: 'E-posta', WEB: 'Web', FIELD: 'Saha'
};

const Badge = ({ styleMap, value }) => {
  const s = styleMap[value] || { bg: 'rgba(107,114,128,0.15)', color: '#9CA3AF', label: value };
  return (
    <span style={{
      display: 'inline-block', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600',
      background: s.bg, color: s.color, border: `1px solid ${s.color}33`,
    }}>{s.label}</span>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────

const FieldServicePage = () => {
  const { getAccessTokenSilently, user } = useAuth();
  const [activeTab, setActiveTab] = useState('tickets');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Data
  const [tickets, setTickets] = useState([]);
  const [devices, setDevices] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [employees, setEmployees] = useState([]);

  // Search
  const [ticketSearch, setTicketSearch] = useState('');
  const [deviceSearch, setDeviceSearch] = useState('');

  // Modals
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketComments, setTicketComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingTicket, setEditingTicket] = useState(null);
  const [editingDevice, setEditingDevice] = useState(null);
  const [editingMaintenance, setEditingMaintenance] = useState(null);

  // AI
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  // Form data
  const emptyTicketForm = {
    serialNumber: '', customerName: '', customerPhone: '', customerEmail: '',
    channel: 'PHONE', category: 'ARIZA', priority: 'MEDIUM',
    subject: '', description: '', assignedTechnicianId: '', assignedTechnicianName: '',
    installedDeviceId: '',
  };
  const emptyDeviceForm = {
    serialNumber: '', stockName: '', customerName: '', customerPhone: '',
    customerEmail: '', customerAddress: '', installationDate: '',
    warrantyStartDate: '', warrantyEndDate: '', warrantyType: 'STANDARD',
    status: 'ACTIVE', location: '', notes: '',
  };
  const emptyMaintenanceForm = {
    installedDeviceId: '', scheduledDate: '', maintenanceType: 'PERIODIC',
    status: 'PLANNED', assignedTechnicianId: '', assignedTechnicianName: '', notes: '',
  };

  const [ticketForm, setTicketForm] = useState(emptyTicketForm);
  const [deviceForm, setDeviceForm] = useState(emptyDeviceForm);
  const [maintenanceForm, setMaintenanceForm] = useState(emptyMaintenanceForm);

  // ─── API Helper ────────────────────────────────────────────────────
  const apiFetch = useCallback(async (url, options = {}) => {
    const token = await getAccessTokenSilently();
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Company-Id': user?.companyId || 'default',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(errText || `HTTP ${res.status}`);
    }
    if (res.status === 204) return null;
    return res.json();
  }, [getAccessTokenSilently]);

  // ─── Fetch Functions ──────────────────────────────────────────────
  const fetchTickets = useCallback(async () => {
    try {
      const data = await apiFetch(`${FIELDSERVICE_API}/tickets`);
      setTickets(data || []);
    } catch (e) { console.error('Ticket fetch error:', e); }
  }, [apiFetch]);

  const fetchDevices = useCallback(async () => {
    try {
      const data = await apiFetch(`${FIELDSERVICE_API}/devices`);
      setDevices(data || []);
    } catch (e) { console.error('Device fetch error:', e); }
  }, [apiFetch]);

  const fetchMaintenance = useCallback(async () => {
    try {
      const data = await apiFetch(`${FIELDSERVICE_API}/maintenance`);
      setMaintenance(data || []);
    } catch (e) { console.error('Maintenance fetch error:', e); }
  }, [apiFetch]);

  const fetchDashboardStats = useCallback(async () => {
    try {
      const data = await apiFetch(`${FIELDSERVICE_API}/tickets/dashboard/stats`);
      setDashboardStats(data);
    } catch (e) { console.error('Dashboard stats error:', e); }
  }, [apiFetch]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await apiFetch(`${EMPLOYEE_API}/employees`);
      setEmployees(res || []);
    } catch (e) { console.error('Employee fetch error:', e); }
  }, [apiFetch]);

  const fetchComments = useCallback(async (ticketId) => {
    try {
      const data = await apiFetch(`${FIELDSERVICE_API}/tickets/${ticketId}/comments`);
      setTicketComments(data || []);
    } catch (e) { console.error('Comments fetch error:', e); }
  }, [apiFetch]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchTickets(), fetchDevices(), fetchMaintenance(), fetchEmployees(), fetchDashboardStats()])
      .finally(() => setLoading(false));
  }, [fetchTickets, fetchDevices, fetchMaintenance, fetchEmployees, fetchDashboardStats]);

  // ─── Ticket CRUD ──────────────────────────────────────────────────
  const handleCreateTicket = async () => {
    try {
      setLoading(true);
      setError('');
      const payload = { ...ticketForm };
      if (payload.assignedTechnicianId) payload.assignedTechnicianId = Number(payload.assignedTechnicianId);
      if (payload.installedDeviceId) payload.installedDeviceId = Number(payload.installedDeviceId);
      else delete payload.installedDeviceId;

      await apiFetch(`${FIELDSERVICE_API}/tickets`, { method: 'POST', body: JSON.stringify(payload) });
      setSuccess('Servis talebi oluşturuldu');
      setIsTicketModalOpen(false);
      setTicketForm(emptyTicketForm);
      setAiResult(null);
      fetchTickets();
      fetchDashboardStats();
    } catch (e) { setError('Talep oluşturulamadı: ' + e.message); }
    finally { setLoading(false); }
  };

  const handleUpdateTicket = async () => {
    try {
      setLoading(true);
      const payload = { ...ticketForm };
      if (payload.assignedTechnicianId) payload.assignedTechnicianId = Number(payload.assignedTechnicianId);
      if (payload.installedDeviceId) payload.installedDeviceId = Number(payload.installedDeviceId);

      await apiFetch(`${FIELDSERVICE_API}/tickets/${editingTicket.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      setSuccess('Talep güncellendi');
      setIsTicketModalOpen(false);
      setEditingTicket(null);
      setTicketForm(emptyTicketForm);
      fetchTickets();
    } catch (e) { setError('Güncelleme hatası: ' + e.message); }
    finally { setLoading(false); }
  };

  const handleUpdateTicketStatus = async (id, newStatus) => {
    try {
      await apiFetch(`${FIELDSERVICE_API}/tickets/${id}/status`, {
        method: 'PUT', body: JSON.stringify({ status: newStatus })
      });
      fetchTickets();
      fetchDashboardStats();
    } catch (e) { setError('Durum güncellenemedi: ' + e.message); }
  };

  const handleDeleteTicket = async (id) => {
    if (!window.confirm('Bu talep silinecek. Emin misiniz?')) return;
    try {
      await apiFetch(`${FIELDSERVICE_API}/tickets/${id}`, { method: 'DELETE' });
      fetchTickets();
      fetchDashboardStats();
    } catch (e) { setError('Silme hatası: ' + e.message); }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedTicket) return;
    try {
      await apiFetch(`${FIELDSERVICE_API}/tickets/${selectedTicket.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ comment: newComment, authorName: 'Kullanıcı', authorRole: 'AGENT', isInternal: false }),
      });
      setNewComment('');
      fetchComments(selectedTicket.id);
    } catch (e) { setError('Yorum eklenemedi: ' + e.message); }
  };

  // ─── Device CRUD ──────────────────────────────────────────────────
  const handleCreateDevice = async () => {
    try {
      setLoading(true);
      await apiFetch(`${FIELDSERVICE_API}/devices`, { method: 'POST', body: JSON.stringify(deviceForm) });
      setSuccess('Cihaz kaydedildi');
      setIsDeviceModalOpen(false);
      setDeviceForm(emptyDeviceForm);
      fetchDevices();
    } catch (e) { setError('Cihaz kaydedilemedi: ' + e.message); }
    finally { setLoading(false); }
  };

  const handleUpdateDevice = async () => {
    try {
      setLoading(true);
      await apiFetch(`${FIELDSERVICE_API}/devices/${editingDevice.id}`, { method: 'PUT', body: JSON.stringify(deviceForm) });
      setSuccess('Cihaz güncellendi');
      setIsDeviceModalOpen(false);
      setEditingDevice(null);
      setDeviceForm(emptyDeviceForm);
      fetchDevices();
    } catch (e) { setError('Güncelleme hatası: ' + e.message); }
    finally { setLoading(false); }
  };

  const handleDeleteDevice = async (id) => {
    if (!window.confirm('Bu cihaz silinecek. Emin misiniz?')) return;
    try {
      await apiFetch(`${FIELDSERVICE_API}/devices/${id}`, { method: 'DELETE' });
      fetchDevices();
    } catch (e) { setError('Silme hatası: ' + e.message); }
  };

  // ─── Maintenance CRUD ─────────────────────────────────────────────
  const handleCreateMaintenance = async () => {
    try {
      setLoading(true);
      const payload = { ...maintenanceForm };
      if (payload.installedDeviceId) payload.installedDeviceId = Number(payload.installedDeviceId);
      if (payload.assignedTechnicianId) payload.assignedTechnicianId = Number(payload.assignedTechnicianId);

      await apiFetch(`${FIELDSERVICE_API}/maintenance`, { method: 'POST', body: JSON.stringify(payload) });
      setSuccess('Bakım planı oluşturuldu');
      setIsMaintenanceModalOpen(false);
      setMaintenanceForm(emptyMaintenanceForm);
      fetchMaintenance();
    } catch (e) { setError('Bakım planı oluşturulamadı: ' + e.message); }
    finally { setLoading(false); }
  };

  const handleUpdateMaintenance = async () => {
    try {
      setLoading(true);
      const payload = { ...maintenanceForm };
      if (payload.installedDeviceId) payload.installedDeviceId = Number(payload.installedDeviceId);
      if (payload.assignedTechnicianId) payload.assignedTechnicianId = Number(payload.assignedTechnicianId);

      await apiFetch(`${FIELDSERVICE_API}/maintenance/${editingMaintenance.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      setSuccess('Bakım planı güncellendi');
      setIsMaintenanceModalOpen(false);
      setEditingMaintenance(null);
      setMaintenanceForm(emptyMaintenanceForm);
      fetchMaintenance();
    } catch (e) { setError('Güncelleme hatası: ' + e.message); }
    finally { setLoading(false); }
  };

  const handleCompleteMaintenance = async (id) => {
    try {
      await apiFetch(`${FIELDSERVICE_API}/maintenance/${id}/complete`, { method: 'PUT' });
      fetchMaintenance();
    } catch (e) { setError('Tamamlama hatası: ' + e.message); }
  };

  const handleDeleteMaintenance = async (id) => {
    if (!window.confirm('Bu bakım planı silinecek. Emin misiniz?')) return;
    try {
      await apiFetch(`${FIELDSERVICE_API}/maintenance/${id}`, { method: 'DELETE' });
      fetchMaintenance();
    } catch (e) { setError('Silme hatası: ' + e.message); }
  };

  // ─── AI Classification ────────────────────────────────────────────
  const handleAIClassify = async () => {
    if (!ticketForm.subject) return;
    try {
      setAiLoading(true);
      const token = await getAccessTokenSilently();
      const res = await fetch(`${AI_API}/api/v1/analyze/ticket-classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subject: ticketForm.subject, description: ticketForm.description }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiResult(data);
        if (data.suggestedCategory) setTicketForm(f => ({ ...f, category: data.suggestedCategory }));
        if (data.suggestedPriority) setTicketForm(f => ({ ...f, priority: data.suggestedPriority }));
      }
    } catch (e) { console.error('AI classification error:', e); }
    finally { setAiLoading(false); }
  };

  // ─── Open edit modals ─────────────────────────────────────────────
  const openEditTicket = (t) => {
    setEditingTicket(t);
    setTicketForm({
      serialNumber: t.serialNumber || '', customerName: t.customerName || '',
      customerPhone: t.customerPhone || '', customerEmail: t.customerEmail || '',
      channel: t.channel, category: t.category, priority: t.priority,
      subject: t.subject, description: t.description || '',
      assignedTechnicianId: t.assignedTechnicianId || '',
      assignedTechnicianName: t.assignedTechnicianName || '',
      installedDeviceId: t.installedDeviceId || '',
    });
    setIsTicketModalOpen(true);
  };

  const openEditDevice = (d) => {
    setEditingDevice(d);
    setDeviceForm({
      serialNumber: d.serialNumber, stockName: d.stockName || '',
      customerName: d.customerName || '', customerPhone: d.customerPhone || '',
      customerEmail: d.customerEmail || '', customerAddress: d.customerAddress || '',
      installationDate: d.installationDate || '', warrantyStartDate: d.warrantyStartDate || '',
      warrantyEndDate: d.warrantyEndDate || '', warrantyType: d.warrantyType,
      status: d.status, location: d.location || '', notes: d.notes || '',
    });
    setIsDeviceModalOpen(true);
  };

  const openEditMaintenance = (m) => {
    setEditingMaintenance(m);
    setMaintenanceForm({
      installedDeviceId: m.installedDeviceId || '',
      scheduledDate: m.scheduledDate || '', maintenanceType: m.maintenanceType,
      status: m.status, assignedTechnicianId: m.assignedTechnicianId || '',
      assignedTechnicianName: m.assignedTechnicianName || '', notes: m.notes || '',
    });
    setIsMaintenanceModalOpen(true);
  };

  const openTicketDetail = (t) => {
    setSelectedTicket(t);
    setIsDetailModalOpen(true);
    fetchComments(t.id);
  };

  // ─── Filtered Data ────────────────────────────────────────────────
  const filteredTickets = tickets.filter(t =>
    (t.ticketNo || '').toLowerCase().includes(ticketSearch.toLowerCase()) ||
    (t.customerName || '').toLowerCase().includes(ticketSearch.toLowerCase()) ||
    (t.subject || '').toLowerCase().includes(ticketSearch.toLowerCase())
  );

  const filteredDevices = devices.filter(d =>
    (d.serialNumber || '').toLowerCase().includes(deviceSearch.toLowerCase()) ||
    (d.customerName || '').toLowerCase().includes(deviceSearch.toLowerCase()) ||
    (d.stockName || '').toLowerCase().includes(deviceSearch.toLowerCase())
  );

  // Overdue maintenance count
  const overdueCount = maintenance.filter(m =>
    m.status === 'PLANNED' && new Date(m.scheduledDate) < new Date()
  ).length;

  // ─── Auto-clear messages ─────────────────────────────────────────
  useEffect(() => { if (success) { const t = setTimeout(() => setSuccess(''), 4000); return () => clearTimeout(t); } }, [success]);
  useEffect(() => { if (error) { const t = setTimeout(() => setError(''), 6000); return () => clearTimeout(t); } }, [error]);

  // ─── Render ───────────────────────────────────────────────────────
  return (
    <div className="dashboard-root">
      <Sidebar />

      <div className="stock-container">
        {/* Header */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon">
                <WrenchIcon size={28} />
              </div>
              <div>
                <h1 className="stock-title">Saha Servis Yönetimi</h1>
                <p className="stock-subtitle">
                  {loading ? 'Yükleniyor...' : `${dashboardStats?.openTickets ?? 0} açık talep`} &bull; {overdueCount} gecikmiş bakım
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Alerts */}
        {success && (
          <div className="alert alert--success">
            <CheckCircleIcon size={20} /><span>{success}</span>
            <button onClick={() => setSuccess('')} className="alert-close"><XIcon size={16} /></button>
          </div>
        )}
        {error && (
          <div className="alert alert--error">
            <AlertCircleIcon size={20} /><span>{error}</span>
            <button onClick={() => setError('')} className="alert-close"><XIcon size={16} /></button>
          </div>
        )}

        {/* KPI Cards */}
        <div style={{ display: 'flex', gap: '16px', padding: '0 24px 24px', flexWrap: 'wrap' }}>
          {[
            { label: 'Açık Talepler', value: dashboardStats?.openTickets ?? '—', color: '#38BDF8', bg: 'rgba(56,189,248,0.1)' },
            { label: 'İşlemde',        value: dashboardStats?.inProgressTickets ?? '—', color: '#FBBF24', bg: 'rgba(251,191,36,0.1)' },
            { label: 'SLA İhlali',     value: dashboardStats?.slaBreached ?? '—', color: '#F87171', bg: 'rgba(248,113,113,0.1)' },
            { label: 'Gecikmiş Bakım', value: overdueCount, color: '#FB923C', bg: 'rgba(251,146,60,0.1)' },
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
            {TABS.map(({ key, label, icon: Icon }) => (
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

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}><LoaderIcon size={32} style={{ color: '#5EEAD4', animation: 'spin 1s linear infinite' }} /></div>
        )}

        {/* ═══ TAB: Tickets ═══════════════════════════════════════════ */}
        {activeTab === 'tickets' && !loading && (
          <main className="stock-main">
            <div className="stock-toolbar">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="stock-search" style={{ minWidth: '260px' }}>
                  <SearchIcon size={20} className="stock-search__icon" />
                  <input value={ticketSearch} onChange={e => setTicketSearch(e.target.value)}
                    placeholder="Talep no, müşteri veya konu ara..."
                    className="stock-search__input" />
                </div>
              </div>
              <button onClick={() => { setEditingTicket(null); setTicketForm(emptyTicketForm); setAiResult(null); setIsTicketModalOpen(true); }}
                className="btn-add-stock">
                <PlusIcon size={20} /><span>Yeni Talep</span>
              </button>
            </div>

            <div className="stock-table-container">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th>Talep No</th>
                    <th>Müşteri</th>
                    <th>Konu</th>
                    <th>Kategori</th>
                    <th>Öncelik</th>
                    <th>Durum</th>
                    <th>Teknisyen</th>
                    <th>Tarih</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.length === 0 ? (
                    <tr><td colSpan={9} className="stock-table__empty">Servis talebi bulunamadı</td></tr>
                  ) : filteredTickets.map(t => (
                    <tr key={t.id} style={{ cursor: 'pointer' }}>
                      <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{t.ticketNo}</span></td>
                      <td style={{ fontWeight: '500' }}>{t.customerName}</td>
                      <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.subject}</td>
                      <td><span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', border: '1px solid rgba(94,234,212,0.3)' }}>{categoryLabels[t.category] || t.category}</span></td>
                      <td><Badge styleMap={priorityStyle} value={t.priority} /></td>
                      <td><Badge styleMap={ticketStatusStyle} value={t.status} /></td>
                      <td style={{ color: '#94A3B8' }}>{t.assignedTechnicianName || '—'}</td>
                      <td style={{ fontSize: '13px', color: '#94A3B8' }}>{t.createdAt ? new Date(t.createdAt).toLocaleDateString('tr-TR') : '—'}</td>
                      <td>
                        <div className="stock-actions">
                          <button onClick={() => openTicketDetail(t)} className="stock-action-btn stock-action-btn--edit" title="Detay"><EyeIcon size={14} /></button>
                          <button onClick={() => openEditTicket(t)} className="stock-action-btn stock-action-btn--edit" title="Düzenle"><Edit2Icon size={14} /></button>
                          <button onClick={() => handleDeleteTicket(t.id)} className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }} title="Sil"><Trash2Icon size={14} /></button>
                          {t.status === 'OPEN' && (
                            <button onClick={() => handleUpdateTicketStatus(t.id, 'IN_PROGRESS')} className="stock-action-btn stock-action-btn--increase" title="İşleme Al"><CheckCircleIcon size={14} /></button>
                          )}
                          {t.status === 'IN_PROGRESS' && (
                            <button onClick={() => handleUpdateTicketStatus(t.id, 'RESOLVED')} className="stock-action-btn stock-action-btn--increase" title="Çözüldü"><CheckCircleIcon size={14} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </main>
        )}

        {/* ═══ TAB: Devices ═══════════════════════════════════════════ */}
        {activeTab === 'devices' && !loading && (
          <main className="stock-main">
            <div className="stock-toolbar">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="stock-search" style={{ minWidth: '260px' }}>
                  <SearchIcon size={20} className="stock-search__icon" />
                  <input value={deviceSearch} onChange={e => setDeviceSearch(e.target.value)}
                    placeholder="Seri no, müşteri veya ürün ara..."
                    className="stock-search__input" />
                </div>
              </div>
              <button onClick={() => { setEditingDevice(null); setDeviceForm(emptyDeviceForm); setIsDeviceModalOpen(true); }}
                className="btn-add-stock">
                <PlusIcon size={20} /><span>Yeni Cihaz</span>
              </button>
            </div>

            <div className="stock-table-container">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th>Seri No</th>
                    <th>Ürün</th>
                    <th>Müşteri</th>
                    <th>Garanti</th>
                    <th>Garanti Bitiş</th>
                    <th>Durum</th>
                    <th>Konum</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.length === 0 ? (
                    <tr><td colSpan={8} className="stock-table__empty">Cihaz bulunamadı</td></tr>
                  ) : filteredDevices.map(d => {
                    const warrantyExpired = d.warrantyEndDate && new Date(d.warrantyEndDate) < new Date();
                    return (
                      <tr key={d.id}>
                        <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{d.serialNumber}</span></td>
                        <td style={{ fontWeight: '500' }}>{d.stockName || '—'}</td>
                        <td>{d.customerName}</td>
                        <td>
                          <span style={{
                            display: 'inline-block', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500',
                            background: d.warrantyType === 'EXTENDED' ? 'rgba(168,85,247,0.15)' : d.warrantyType === 'STANDARD' ? 'rgba(56,189,248,0.15)' : 'rgba(107,114,128,0.15)',
                            color: d.warrantyType === 'EXTENDED' ? '#A855F7' : d.warrantyType === 'STANDARD' ? '#38BDF8' : '#9CA3AF',
                          }}>
                            {d.warrantyType === 'STANDARD' ? 'Standart' : d.warrantyType === 'EXTENDED' ? 'Uzatılmış' : 'Yok'}
                          </span>
                        </td>
                        <td style={{ fontSize: '13px', color: warrantyExpired ? '#F87171' : '#94A3B8' }}>
                          {d.warrantyEndDate || '—'}
                          {warrantyExpired && <AlertTriangleIcon size={12} style={{ display: 'inline', marginLeft: '4px' }} />}
                        </td>
                        <td><Badge styleMap={deviceStatusStyle} value={d.status} /></td>
                        <td style={{ color: '#94A3B8' }}>{d.location || '—'}</td>
                        <td>
                          <div className="stock-actions">
                            <button onClick={() => openEditDevice(d)} className="stock-action-btn stock-action-btn--edit" title="Düzenle"><Edit2Icon size={14} /></button>
                            <button onClick={() => handleDeleteDevice(d.id)} className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }} title="Sil"><Trash2Icon size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </main>
        )}

        {/* ═══ TAB: Maintenance ═══════════════════════════════════════ */}
        {activeTab === 'maintenance' && !loading && (
          <main className="stock-main">
            <div className="stock-toolbar">
              <div style={{ fontSize: '14px', color: '#94A3B8' }}>
                {overdueCount > 0 && <span style={{ color: '#F87171', fontWeight: '600' }}>⚠ {overdueCount} gecikmiş bakım var</span>}
              </div>
              <button onClick={() => { setEditingMaintenance(null); setMaintenanceForm(emptyMaintenanceForm); setIsMaintenanceModalOpen(true); }}
                className="btn-add-stock">
                <PlusIcon size={20} /><span>Yeni Bakım Planı</span>
              </button>
            </div>

            <div className="stock-table-container">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th>Cihaz (S/N)</th>
                    <th>Müşteri</th>
                    <th>Tip</th>
                    <th>Planlanan Tarih</th>
                    <th>Durum</th>
                    <th>Teknisyen</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {maintenance.length === 0 ? (
                    <tr><td colSpan={7} className="stock-table__empty">Bakım planı bulunamadı</td></tr>
                  ) : maintenance.map(m => {
                    const isOverdue = m.status === 'PLANNED' && new Date(m.scheduledDate) < new Date();
                    return (
                      <tr key={m.id} style={isOverdue ? { background: 'rgba(248,113,113,0.05)' } : undefined}>
                        <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{m.deviceSerialNumber || '—'}</span></td>
                        <td>{m.customerName || '—'}</td>
                        <td>
                          <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', border: '1px solid rgba(94,234,212,0.3)' }}>
                            {m.maintenanceType === 'PERIODIC' ? 'Periyodik' : m.maintenanceType === 'CONDITIONAL' ? 'Koşullu' : 'Önleyici'}
                          </span>
                        </td>
                        <td style={{ fontSize: '13px', color: isOverdue ? '#F87171' : '#94A3B8', fontWeight: isOverdue ? '600' : '400' }}>
                          {m.scheduledDate}{isOverdue && ' ⚠'}
                        </td>
                        <td><Badge styleMap={maintenanceStatusStyle} value={m.status} /></td>
                        <td style={{ color: '#94A3B8' }}>{m.assignedTechnicianName || '—'}</td>
                        <td>
                          <div className="stock-actions">
                            <button onClick={() => openEditMaintenance(m)} className="stock-action-btn stock-action-btn--edit" title="Düzenle"><Edit2Icon size={14} /></button>
                            {m.status === 'PLANNED' && (
                              <button onClick={() => handleCompleteMaintenance(m.id)} className="stock-action-btn stock-action-btn--increase" title="Tamamla"><CheckCircleIcon size={14} /></button>
                            )}
                            <button onClick={() => handleDeleteMaintenance(m.id)} className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }} title="Sil"><Trash2Icon size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </main>
        )}

        {/* ═══ TAB: SLA Dashboard ═════════════════════════════════════ */}
        {activeTab === 'dashboard' && !loading && (
          <main className="stock-main">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              {/* Category Breakdown */}
              <div style={{ background: 'rgba(31,41,55,0.6)', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '16px', padding: '24px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#E2E8F0', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FilterIcon size={16} style={{ color: '#5EEAD4' }} />Kategori Dağılımı
                </h3>
                {dashboardStats?.categoryBreakdown?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {dashboardStats.categoryBreakdown.map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '14px', color: '#94A3B8' }}>{categoryLabels[item[0]] || item[0]}</span>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#F9FAFB' }}>{item[1]}</span>
                      </div>
                    ))}
                  </div>
                ) : <p style={{ color: '#64748B', fontSize: '14px' }}>Veri yok</p>}
              </div>

              {/* Priority Breakdown */}
              <div style={{ background: 'rgba(31,41,55,0.6)', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '16px', padding: '24px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#E2E8F0', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangleIcon size={16} style={{ color: '#FBBF24' }} />Öncelik Dağılımı (Açık)
                </h3>
                {dashboardStats?.priorityBreakdown?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {dashboardStats.priorityBreakdown.map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Badge styleMap={priorityStyle} value={item[0]} />
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#F9FAFB' }}>{item[1]}</span>
                      </div>
                    ))}
                  </div>
                ) : <p style={{ color: '#64748B', fontSize: '14px' }}>Veri yok</p>}
              </div>

              {/* Overall Stats */}
              <div style={{ gridColumn: '1 / -1', background: 'rgba(31,41,55,0.6)', border: '1px solid rgba(148,163,184,0.15)', borderRadius: '16px', padding: '24px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#E2E8F0', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BarChart3Icon size={16} style={{ color: '#5EEAD4' }} />Genel İstatistikler
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px' }}>
                  {[
                    { label: 'Toplam Talep', value: dashboardStats?.totalTickets, color: '#F9FAFB' },
                    { label: 'Açık', value: dashboardStats?.openTickets, color: '#38BDF8' },
                    { label: 'İşlemde', value: dashboardStats?.inProgressTickets, color: '#FBBF24' },
                    { label: 'Çözüldü', value: dashboardStats?.resolvedTickets, color: '#34D399' },
                    { label: 'Kapalı', value: dashboardStats?.closedTickets, color: '#94A3B8' },
                  ].map((s, i) => (
                    <div key={i} style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '28px', fontWeight: '700', color: s.color }}>{s.value ?? '—'}</div>
                      <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* ═══ MODAL: Ticket Create/Edit ═════════════════════════════ */}
        {isTicketModalOpen && (
          <div className="modal-overlay" onClick={() => { setIsTicketModalOpen(false); setEditingTicket(null); }}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
              <div className="modal-header">
                <h2>{editingTicket ? 'Talep Düzenle' : 'Yeni Servis Talebi'}</h2>
                <button onClick={() => { setIsTicketModalOpen(false); setEditingTicket(null); }} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Müşteri Adı *</label>
                    <input value={ticketForm.customerName} onChange={e => setTicketForm(f => ({ ...f, customerName: e.target.value }))}
                      className="form-input" placeholder="Müşteri adı" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Telefon</label>
                    <input value={ticketForm.customerPhone} onChange={e => setTicketForm(f => ({ ...f, customerPhone: e.target.value }))}
                      className="form-input" placeholder="Telefon" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">E-posta</label>
                    <input value={ticketForm.customerEmail} onChange={e => setTicketForm(f => ({ ...f, customerEmail: e.target.value }))}
                      className="form-input" placeholder="E-posta" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Seri No</label>
                    <input value={ticketForm.serialNumber} onChange={e => setTicketForm(f => ({ ...f, serialNumber: e.target.value }))}
                      className="form-input" placeholder="Seri numarası" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Cihaz</label>
                    <select value={ticketForm.installedDeviceId} onChange={e => setTicketForm(f => ({ ...f, installedDeviceId: e.target.value }))}
                      className="form-input">
                      <option value="">Seçiniz</option>
                      {devices.map(d => <option key={d.id} value={d.id}>{d.serialNumber} - {d.customerName}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kanal</label>
                    <select value={ticketForm.channel} onChange={e => setTicketForm(f => ({ ...f, channel: e.target.value }))}
                      className="form-input">
                      {Object.entries(channelLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kategori</label>
                    <select value={ticketForm.category} onChange={e => setTicketForm(f => ({ ...f, category: e.target.value }))}
                      className="form-input">
                      {Object.entries(categoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Öncelik</label>
                    <select value={ticketForm.priority} onChange={e => setTicketForm(f => ({ ...f, priority: e.target.value }))}
                      className="form-input">
                      {Object.entries(priorityStyle).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Atanan Teknisyen</label>
                    <select value={ticketForm.assignedTechnicianId}
                      onChange={e => {
                        const emp = employees.find(x => String(x.id) === e.target.value);
                        setTicketForm(f => ({
                          ...f,
                          assignedTechnicianId: e.target.value,
                          assignedTechnicianName: emp ? `${emp.firstName} ${emp.lastName}` : ''
                        }));
                      }}
                      className="form-input">
                      <option value="">Atanmamış</option>
                      {employees.map((e, i) => <option key={e.id ?? i} value={e.id}>{e.firstName} {e.lastName} - {e.position}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Konu *</label>
                  <input value={ticketForm.subject} onChange={e => setTicketForm(f => ({ ...f, subject: e.target.value }))}
                    className="form-input" placeholder="Konu başlığı" />
                </div>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Açıklama</label>
                  <textarea value={ticketForm.description} onChange={e => setTicketForm(f => ({ ...f, description: e.target.value }))}
                    rows={3} className="form-input" style={{ resize: 'none' }} placeholder="Detaylı açıklama..." />
                </div>

                {/* AI Classification */}
                <div style={{ padding: '16px', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '12px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <SparklesIcon size={14} style={{ color: '#A855F7' }} />AI Sınıflandırma
                    </span>
                    <button onClick={handleAIClassify} disabled={aiLoading || !ticketForm.subject}
                      className="btn-analyze-stock" style={{ padding: '6px 14px', fontSize: '13px' }}>
                      {aiLoading ? <LoaderIcon size={12} style={{ animation: 'spin 1s linear infinite' }} /> : <SparklesIcon size={12} />}
                      Sınıflandır
                    </button>
                  </div>
                  {aiResult && (
                    <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <p style={{ color: '#E2E8F0' }}><span style={{ color: '#64748B' }}>Sonuç:</span> {aiResult.classification}</p>
                      <p style={{ color: '#E2E8F0' }}><span style={{ color: '#64748B' }}>Öneri:</span> {categoryLabels[aiResult.suggestedCategory]} / {priorityStyle[aiResult.suggestedPriority]?.label}</p>
                      {aiResult.reasoning && <p style={{ color: '#64748B' }}>{aiResult.reasoning}</p>}
                    </div>
                  )}
                </div>

                <div className="modal-actions">
                  <button onClick={() => { setIsTicketModalOpen(false); setEditingTicket(null); }} className="btn-cancel">İptal</button>
                  <button onClick={editingTicket ? handleUpdateTicket : handleCreateTicket}
                    disabled={!ticketForm.customerName || !ticketForm.subject}
                    className="btn-save">
                    {editingTicket ? 'Güncelle' : 'Oluştur'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Ticket Detail ══════════════════════════════════ */}
        {isDetailModalOpen && selectedTicket && (
          <div className="modal-overlay" onClick={() => setIsDetailModalOpen(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
              <div className="modal-header">
                <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontFamily: 'monospace', color: '#5EEAD4' }}>{selectedTicket.ticketNo}</span>
                  <Badge styleMap={ticketStatusStyle} value={selectedTicket.status} />
                </h2>
                <button onClick={() => setIsDetailModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px', fontSize: '14px' }}>
                  <div><span style={{ color: '#64748B' }}>Müşteri:</span> <span style={{ color: '#F9FAFB', marginLeft: '4px' }}>{selectedTicket.customerName}</span></div>
                  <div><span style={{ color: '#64748B' }}>Telefon:</span> <span style={{ color: '#F9FAFB', marginLeft: '4px' }}>{selectedTicket.customerPhone || '—'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Kategori:</span> <span style={{ marginLeft: '4px' }}>{categoryLabels[selectedTicket.category]}</span></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ color: '#64748B' }}>Öncelik:</span> <Badge styleMap={priorityStyle} value={selectedTicket.priority} /></div>
                  <div><span style={{ color: '#64748B' }}>Teknisyen:</span> <span style={{ color: '#F9FAFB', marginLeft: '4px' }}>{selectedTicket.assignedTechnicianName || 'Atanmamış'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Kanal:</span> <span style={{ color: '#F9FAFB', marginLeft: '4px' }}>{channelLabels[selectedTicket.channel]}</span></div>
                  {selectedTicket.slaDeadline && (
                    <div style={{ gridColumn: '1 / -1' }}><span style={{ color: '#64748B' }}>SLA Deadline:</span>
                      <span style={{ marginLeft: '4px', color: new Date(selectedTicket.slaDeadline) < new Date() ? '#F87171' : '#34D399' }}>
                        {new Date(selectedTicket.slaDeadline).toLocaleString('tr-TR')}
                      </span>
                    </div>
                  )}
                  {selectedTicket.aiClassification && (
                    <div style={{ gridColumn: '1 / -1' }}><span style={{ color: '#64748B' }}>AI:</span> <span style={{ color: '#A855F7', marginLeft: '4px' }}>{selectedTicket.aiClassification}</span></div>
                  )}
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#E2E8F0', marginBottom: '4px' }}>Konu</h4>
                  <p style={{ fontSize: '14px', color: '#F9FAFB' }}>{selectedTicket.subject}</p>
                  {selectedTicket.description && <p style={{ fontSize: '14px', color: '#94A3B8', marginTop: '4px' }}>{selectedTicket.description}</p>}
                </div>

                {/* Status actions */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                  {['OPEN', 'IN_PROGRESS', 'WAITING_PARTS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'].map(s => (
                    <button key={s} disabled={selectedTicket.status === s}
                      onClick={() => { handleUpdateTicketStatus(selectedTicket.id, s); setSelectedTicket(prev => ({ ...prev, status: s })); }}
                      style={{
                        padding: '5px 12px', borderRadius: '20px', fontSize: '12px', cursor: 'pointer',
                        border: '1px solid rgba(148,163,184,0.2)',
                        background: selectedTicket.status === s ? '#14B8A6' : 'rgba(31,41,55,0.6)',
                        color: selectedTicket.status === s ? '#0F172A' : '#CBD5E1',
                        opacity: selectedTicket.status === s ? 0.5 : 1,
                        fontWeight: selectedTicket.status === s ? '600' : '400',
                      }}>
                      {ticketStatusStyle[s]?.label || s}
                    </button>
                  ))}
                </div>

                {/* Comments */}
                <div style={{ borderTop: '1px solid rgba(148,163,184,0.15)', paddingTop: '16px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#E2E8F0', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}><MessageSquareIcon size={14} />Yorumlar</h4>
                  <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                    {ticketComments.length === 0 ? (
                      <p style={{ fontSize: '13px', color: '#64748B' }}>Henüz yorum yok</p>
                    ) : ticketComments.map(c => (
                      <div key={c.id} style={{ background: 'rgba(15,23,42,0.6)', padding: '10px 12px', borderRadius: '10px', fontSize: '13px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ color: '#5EEAD4', fontWeight: '500' }}>{c.authorName}</span>
                          <span style={{ color: '#4B5563' }}>{c.createdAt ? new Date(c.createdAt).toLocaleString('tr-TR') : ''}</span>
                        </div>
                        <p style={{ color: '#E2E8F0' }}>{c.comment}</p>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input value={newComment} onChange={e => setNewComment(e.target.value)}
                      placeholder="Yorum yaz..."
                      onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                      className="form-input" style={{ flex: '1' }} />
                    <button onClick={handleAddComment} disabled={!newComment.trim()} className="btn-save" style={{ padding: '10px 16px' }}>
                      <SendIcon size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Device Create/Edit ═════════════════════════════ */}
        {isDeviceModalOpen && (
          <div className="modal-overlay" onClick={() => { setIsDeviceModalOpen(false); setEditingDevice(null); }}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
              <div className="modal-header">
                <h2>{editingDevice ? 'Cihaz Düzenle' : 'Yeni Cihaz Kaydı'}</h2>
                <button onClick={() => { setIsDeviceModalOpen(false); setEditingDevice(null); }} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Seri Numarası *</label>
                    <input value={deviceForm.serialNumber} onChange={e => setDeviceForm(f => ({ ...f, serialNumber: e.target.value }))}
                      className="form-input" placeholder="Seri numarası" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ürün Adı</label>
                    <input value={deviceForm.stockName} onChange={e => setDeviceForm(f => ({ ...f, stockName: e.target.value }))}
                      className="form-input" placeholder="Ürün adı" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Müşteri Adı *</label>
                    <input value={deviceForm.customerName} onChange={e => setDeviceForm(f => ({ ...f, customerName: e.target.value }))}
                      className="form-input" placeholder="Müşteri adı" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Telefon</label>
                    <input value={deviceForm.customerPhone} onChange={e => setDeviceForm(f => ({ ...f, customerPhone: e.target.value }))}
                      className="form-input" placeholder="Telefon" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">E-posta</label>
                    <input value={deviceForm.customerEmail} onChange={e => setDeviceForm(f => ({ ...f, customerEmail: e.target.value }))}
                      className="form-input" placeholder="E-posta" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Adres</label>
                    <input value={deviceForm.customerAddress} onChange={e => setDeviceForm(f => ({ ...f, customerAddress: e.target.value }))}
                      className="form-input" placeholder="Adres" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kurulum Tarihi</label>
                    <input type="date" value={deviceForm.installationDate} onChange={e => setDeviceForm(f => ({ ...f, installationDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Garanti Başlangıç</label>
                    <input type="date" value={deviceForm.warrantyStartDate} onChange={e => setDeviceForm(f => ({ ...f, warrantyStartDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Garanti Bitiş</label>
                    <input type="date" value={deviceForm.warrantyEndDate} onChange={e => setDeviceForm(f => ({ ...f, warrantyEndDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Garanti Tipi</label>
                    <select value={deviceForm.warrantyType} onChange={e => setDeviceForm(f => ({ ...f, warrantyType: e.target.value }))}
                      className="form-input">
                      <option value="STANDARD">Standart</option>
                      <option value="EXTENDED">Uzatılmış</option>
                      <option value="NONE">Yok</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Durum</label>
                    <select value={deviceForm.status} onChange={e => setDeviceForm(f => ({ ...f, status: e.target.value }))}
                      className="form-input">
                      {Object.entries(deviceStatusStyle).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Konum</label>
                    <input value={deviceForm.location} onChange={e => setDeviceForm(f => ({ ...f, location: e.target.value }))}
                      className="form-input" placeholder="Konum" />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Notlar</label>
                  <textarea value={deviceForm.notes} onChange={e => setDeviceForm(f => ({ ...f, notes: e.target.value }))}
                    rows={2} className="form-input" style={{ resize: 'none' }} placeholder="İsteğe bağlı not..." />
                </div>

                <div className="modal-actions">
                  <button onClick={() => { setIsDeviceModalOpen(false); setEditingDevice(null); }} className="btn-cancel">İptal</button>
                  <button onClick={editingDevice ? handleUpdateDevice : handleCreateDevice}
                    disabled={!deviceForm.serialNumber || !deviceForm.customerName}
                    className="btn-save">
                    {editingDevice ? 'Güncelle' : 'Kaydet'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Maintenance Create/Edit ════════════════════════ */}
        {isMaintenanceModalOpen && (
          <div className="modal-overlay" onClick={() => { setIsMaintenanceModalOpen(false); setEditingMaintenance(null); }}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h2>{editingMaintenance ? 'Bakım Planı Düzenle' : 'Yeni Bakım Planı'}</h2>
                <button onClick={() => { setIsMaintenanceModalOpen(false); setEditingMaintenance(null); }} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Cihaz *</label>
                  <select value={maintenanceForm.installedDeviceId}
                    onChange={e => setMaintenanceForm(f => ({ ...f, installedDeviceId: e.target.value }))}
                    className="form-input">
                    <option value="">Seçiniz</option>
                    {devices.map(d => <option key={d.id} value={d.id}>{d.serialNumber} - {d.customerName}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Planlanan Tarih *</label>
                  <input type="date" value={maintenanceForm.scheduledDate}
                    onChange={e => setMaintenanceForm(f => ({ ...f, scheduledDate: e.target.value }))}
                    className="form-input" />
                </div>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Bakım Tipi</label>
                  <select value={maintenanceForm.maintenanceType}
                    onChange={e => setMaintenanceForm(f => ({ ...f, maintenanceType: e.target.value }))}
                    className="form-input">
                    <option value="PERIODIC">Periyodik</option>
                    <option value="CONDITIONAL">Koşullu</option>
                    <option value="PREVENTIVE">Önleyici</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Teknisyen</label>
                  <select value={maintenanceForm.assignedTechnicianId}
                    onChange={e => {
                      const emp = employees.find(x => String(x.id) === e.target.value);
                      setMaintenanceForm(f => ({
                        ...f,
                        assignedTechnicianId: e.target.value,
                        assignedTechnicianName: emp ? `${emp.firstName} ${emp.lastName}` : ''
                      }));
                    }}
                    className="form-input">
                    <option value="">Atanmamış</option>
                    {employees.map((e, i) => <option key={e.id ?? i} value={e.id}>{e.firstName} {e.lastName}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Notlar</label>
                  <textarea value={maintenanceForm.notes}
                    onChange={e => setMaintenanceForm(f => ({ ...f, notes: e.target.value }))}
                    rows={2} className="form-input" style={{ resize: 'none' }} placeholder="İsteğe bağlı not..." />
                </div>

                <div className="modal-actions">
                  <button onClick={() => { setIsMaintenanceModalOpen(false); setEditingMaintenance(null); }} className="btn-cancel">İptal</button>
                  <button onClick={editingMaintenance ? handleUpdateMaintenance : handleCreateMaintenance}
                    disabled={!maintenanceForm.installedDeviceId || !maintenanceForm.scheduledDate}
                    className="btn-save">
                    {editingMaintenance ? 'Güncelle' : 'Oluştur'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default FieldServicePage;
