import { useState, useEffect, useCallback } from 'react';
import {
  TruckIcon, PlusIcon, SearchIcon, EditIcon, Trash2Icon,
  AlertTriangleIcon, AlertCircleIcon, CheckCircleIcon,
  FuelIcon, WrenchIcon, BarChart3Icon, XIcon, RefreshCwIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';

const API_BASE = import.meta.env.VITE_API_FLEET_URL || 'http://localhost:8093/api/fleet';
const EMPLOYEE_API = import.meta.env.VITE_API_EMPLOYEE_URL || 'http://localhost:8083';

const VEHICLE_TYPES = ['OWNED', 'RENTED'];
const VEHICLE_TYPE_LABELS = { OWNED: 'Şirkete Ait', RENTED: 'Kiralık' };
const FUEL_TYPES = ['BENZIN', 'MOTORIN', 'LPG', 'ELEKTRIK'];
const MAINTENANCE_TYPES = ['BAKIM', 'MUAYENE', 'TRAFIK_SIGORTASI', 'KASKO', 'DIGER'];
const MAINTENANCE_TYPE_LABELS = {
  BAKIM: 'Periyodik Bakım', MUAYENE: 'Muayene',
  TRAFIK_SIGORTASI: 'Trafik Sigortası', KASKO: 'Kasko', DIGER: 'Diğer'
};

const emptyVehicleForm = {
  plateNumber: '', vehicleType: 'OWNED', brand: '', model: '', modelYear: '',
  registrationNo: '', assignedEmployeeId: '', assignedEmployeeName: '',
  currentKm: '', status: 'ACTIVE',
  trafficInsuranceExpiry: '', kaskoExpiry: '', inspectionExpiry: '',
  nextMaintenanceDate: '', nextMaintenanceKm: '', notes: ''
};

const emptyMaintenanceForm = {
  vehicleId: '', maintenanceType: 'BAKIM', description: '',
  maintenanceDate: '', cost: '', serviceProvider: '', currentKm: '', nextDate: '', notes: ''
};

const emptyFuelForm = {
  vehicleId: '', fuelDate: '', currentKm: '', liters: '',
  pricePerLiter: '', totalCost: '', station: '', fuelType: 'MOTORIN', notes: ''
};

export default function FleetManagementPage() {
  const { accessToken, user } = useAuth();
  const [activeTab, setActiveTab] = useState('vehicles');

  // Dashboard
  const [dashboard, setDashboard] = useState(null);

  // Vehicles
  const [vehicles, setVehicles] = useState([]);
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState('');
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [vehicleForm, setVehicleForm] = useState(emptyVehicleForm);
  const [editingVehicle, setEditingVehicle] = useState(null);

  // Alerts
  const [alerts, setAlerts] = useState([]);

  // Maintenance
  const [maintenance, setMaintenance] = useState([]);
  const [maintenanceVehicleFilter, setMaintenanceVehicleFilter] = useState('');
  const [maintenanceTypeFilter, setMaintenanceTypeFilter] = useState('');
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState(emptyMaintenanceForm);
  const [editingMaintenance, setEditingMaintenance] = useState(null);

  // Fuel
  const [fuel, setFuel] = useState([]);
  const [fuelVehicleFilter, setFuelVehicleFilter] = useState('');
  const [fuelTypeFilter, setFuelTypeFilter] = useState('');
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [fuelForm, setFuelForm] = useState(emptyFuelForm);
  const [editingFuel, setEditingFuel] = useState(null);

  // Reports
  const [costReport, setCostReport] = useState([]);
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');

  // Employees
  const [employees, setEmployees] = useState([]);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  // ─── Fetch Helpers ────────────────────────────────────
  const fetchEmployees = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${EMPLOYEE_API}/employees`, { headers: authHeaders() });
      if (res.ok) setEmployees(await res.json());
    } catch { /* silent */ }
  }, [accessToken, authHeaders]);

  const fetchDashboard = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/dashboard`, { headers: authHeaders() });
      if (res.ok) setDashboard(await res.json());
    } catch { /* silent */ }
  }, [accessToken, authHeaders]);

  const fetchVehicles = useCallback(async () => {
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (vehicleSearch) params.append('search', vehicleSearch);
      if (vehicleStatusFilter) params.append('status', vehicleStatusFilter);
      const res = await fetch(`${API_BASE}/vehicles${params.toString() ? '?' + params : ''}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Araçlar yüklenemedi');
      setVehicles(await res.json());
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsLoading(false); }
  }, [accessToken, authHeaders, vehicleSearch, vehicleStatusFilter]);

  const fetchAlerts = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/alerts`, { headers: authHeaders() });
      if (res.ok) setAlerts(await res.json());
    } catch { /* silent */ }
  }, [accessToken, authHeaders]);

  const fetchMaintenance = useCallback(async () => {
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (maintenanceVehicleFilter) params.append('vehicleId', maintenanceVehicleFilter);
      if (maintenanceTypeFilter) params.append('type', maintenanceTypeFilter);
      const res = await fetch(`${API_BASE}/maintenance${params.toString() ? '?' + params : ''}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Bakım kayıtları yüklenemedi');
      setMaintenance(await res.json());
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsLoading(false); }
  }, [accessToken, authHeaders, maintenanceVehicleFilter, maintenanceTypeFilter]);

  const fetchFuel = useCallback(async () => {
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (fuelVehicleFilter) params.append('vehicleId', fuelVehicleFilter);
      if (fuelTypeFilter) params.append('fuelType', fuelTypeFilter);
      const res = await fetch(`${API_BASE}/fuel${params.toString() ? '?' + params : ''}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Yakıt kayıtları yüklenemedi');
      setFuel(await res.json());
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsLoading(false); }
  }, [accessToken, authHeaders, fuelVehicleFilter, fuelTypeFilter]);

  const fetchCostReport = useCallback(async () => {
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (reportStartDate) params.append('startDate', reportStartDate);
      if (reportEndDate) params.append('endDate', reportEndDate);
      const res = await fetch(`${API_BASE}/reports/vehicle-costs${params.toString() ? '?' + params : ''}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Rapor yüklenemedi');
      setCostReport(await res.json());
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsLoading(false); }
  }, [accessToken, authHeaders, reportStartDate, reportEndDate]);

  useEffect(() => {
    fetchDashboard();
    fetchAlerts();
    fetchEmployees();
  }, [fetchDashboard, fetchAlerts, fetchEmployees]);

  useEffect(() => { if (activeTab === 'vehicles') fetchVehicles(); }, [activeTab, fetchVehicles]);
  useEffect(() => { if (activeTab === 'maintenance') fetchMaintenance(); }, [activeTab, fetchMaintenance]);
  useEffect(() => { if (activeTab === 'fuel') fetchFuel(); }, [activeTab, fetchFuel]);
  useEffect(() => { if (activeTab === 'reports') fetchCostReport(); }, [activeTab, fetchCostReport]);

  // ─── Vehicle CRUD ────────────────────────────────────
  const handleVehicleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const body = {
        ...vehicleForm,
        modelYear: vehicleForm.modelYear ? parseInt(vehicleForm.modelYear) : null,
        currentKm: vehicleForm.currentKm ? parseInt(vehicleForm.currentKm) : null,
        nextMaintenanceKm: vehicleForm.nextMaintenanceKm ? parseInt(vehicleForm.nextMaintenanceKm) : null,
        trafficInsuranceExpiry: vehicleForm.trafficInsuranceExpiry || null,
        kaskoExpiry: vehicleForm.kaskoExpiry || null,
        inspectionExpiry: vehicleForm.inspectionExpiry || null,
        nextMaintenanceDate: vehicleForm.nextMaintenanceDate || null,
      };
      const url = editingVehicle ? `${API_BASE}/vehicles/${editingVehicle.id}` : `${API_BASE}/vehicles`;
      const method = editingVehicle ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || err.errors ? JSON.stringify(err.errors) : 'Hata oluştu');
      }
      showToast(editingVehicle ? 'Araç güncellendi' : 'Araç eklendi');
      setVehicleModalOpen(false);
      setEditingVehicle(null);
      setVehicleForm(emptyVehicleForm);
      await fetchVehicles();
      await fetchDashboard();
      await fetchAlerts();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsLoading(false); }
  };

  const handleEditVehicle = (v) => {
    setEditingVehicle(v);
    setVehicleForm({
      plateNumber: v.plateNumber || '', vehicleType: v.vehicleType || 'OWNED',
      brand: v.brand || '', model: v.model || '',
      modelYear: v.modelYear?.toString() || '', registrationNo: v.registrationNo || '',
      assignedEmployeeId: v.assignedEmployeeId || '', assignedEmployeeName: v.assignedEmployeeName || '',
      currentKm: v.currentKm?.toString() || '', status: v.status || 'ACTIVE',
      trafficInsuranceExpiry: v.trafficInsuranceExpiry || '', kaskoExpiry: v.kaskoExpiry || '',
      inspectionExpiry: v.inspectionExpiry || '', nextMaintenanceDate: v.nextMaintenanceDate || '',
      nextMaintenanceKm: v.nextMaintenanceKm?.toString() || '', notes: v.notes || ''
    });
    setVehicleModalOpen(true);
  };

  const handleDeleteVehicle = async (id) => {
    if (!window.confirm('Bu aracı silmek istediğinizden emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/vehicles/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Araç silinemedi');
      showToast('Araç silindi');
      await fetchVehicles();
      await fetchDashboard();
    } catch (e) { showToast(e.message, 'error'); }
  };

  // ─── Maintenance CRUD ────────────────────────────────
  const handleMaintenanceSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const body = {
        ...maintenanceForm,
        vehicleId: parseInt(maintenanceForm.vehicleId),
        cost: maintenanceForm.cost ? parseFloat(maintenanceForm.cost) : null,
        currentKm: maintenanceForm.currentKm ? parseInt(maintenanceForm.currentKm) : null,
        maintenanceDate: maintenanceForm.maintenanceDate || null,
        nextDate: maintenanceForm.nextDate || null,
      };
      const url = editingMaintenance ? `${API_BASE}/maintenance/${editingMaintenance.id}` : `${API_BASE}/maintenance`;
      const method = editingMaintenance ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Hata oluştu');
      }
      showToast(editingMaintenance ? 'Bakım kaydı güncellendi' : 'Bakım kaydı eklendi');
      setMaintenanceModalOpen(false);
      setEditingMaintenance(null);
      setMaintenanceForm(emptyMaintenanceForm);
      await fetchMaintenance();
      await fetchAlerts();
      await fetchDashboard();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsLoading(false); }
  };

  const handleEditMaintenance = (m) => {
    setEditingMaintenance(m);
    setMaintenanceForm({
      vehicleId: m.vehicleId?.toString() || '', maintenanceType: m.maintenanceType || 'BAKIM',
      description: m.description || '', maintenanceDate: m.maintenanceDate || '',
      cost: m.cost?.toString() || '', serviceProvider: m.serviceProvider || '',
      currentKm: m.currentKm?.toString() || '', nextDate: m.nextDate || '', notes: m.notes || ''
    });
    setMaintenanceModalOpen(true);
  };

  const handleDeleteMaintenance = async (id) => {
    if (!window.confirm('Bu bakım kaydını silmek istediğinizden emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/maintenance/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Bakım kaydı silinemedi');
      showToast('Bakım kaydı silindi');
      await fetchMaintenance();
    } catch (e) { showToast(e.message, 'error'); }
  };

  // ─── Fuel CRUD ────────────────────────────────────────
  const handleFuelSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const liters = parseFloat(fuelForm.liters);
      const pricePerLiter = parseFloat(fuelForm.pricePerLiter);
      const body = {
        ...fuelForm,
        vehicleId: parseInt(fuelForm.vehicleId),
        currentKm: parseInt(fuelForm.currentKm),
        liters,
        pricePerLiter,
        totalCost: fuelForm.totalCost ? parseFloat(fuelForm.totalCost) : +(liters * pricePerLiter).toFixed(2),
      };
      const url = editingFuel ? `${API_BASE}/fuel/${editingFuel.id}` : `${API_BASE}/fuel`;
      const method = editingFuel ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Hata oluştu');
      }
      showToast(editingFuel ? 'Yakıt kaydı güncellendi' : 'Yakıt kaydı eklendi');
      setFuelModalOpen(false);
      setEditingFuel(null);
      setFuelForm(emptyFuelForm);
      await fetchFuel();
      await fetchDashboard();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setIsLoading(false); }
  };

  const handleEditFuel = (f) => {
    setEditingFuel(f);
    setFuelForm({
      vehicleId: f.vehicleId?.toString() || '', fuelDate: f.fuelDate || '',
      currentKm: f.currentKm?.toString() || '', liters: f.liters?.toString() || '',
      pricePerLiter: f.pricePerLiter?.toString() || '', totalCost: f.totalCost?.toString() || '',
      station: f.station || '', fuelType: f.fuelType || 'MOTORIN', notes: f.notes || ''
    });
    setFuelModalOpen(true);
  };

  const handleDeleteFuel = async (id) => {
    if (!window.confirm('Bu yakıt kaydını silmek istediğinizden emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/fuel/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Yakıt kaydı silinemedi');
      showToast('Yakıt kaydı silindi');
      await fetchFuel();
    } catch (e) { showToast(e.message, 'error'); }
  };

  // ─── Helpers ────────────────────────────────────────
  const getAlertBadge = (v) => {
    if (v.alertLevel === 'DANGER') return <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-300">⚠ ACİL</span>;
    if (v.alertLevel === 'WARNING') return <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 border border-yellow-300">⚠ UYARI</span>;
    return null;
  };

  const fmt = (val) => val != null ? Number(val).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-';

  const tabs = [
    { id: 'vehicles', label: 'Araçlar', icon: TruckIcon },
    { id: 'maintenance', label: 'Bakım & Sigorta', icon: WrenchIcon },
    { id: 'fuel', label: 'Yakıt Tüketimi', icon: FuelIcon },
    { id: 'reports', label: 'Raporlar', icon: BarChart3Icon },
  ];

  // ─── Inline style helpers ─────────────────────────────
  const S = {
    input: { width:'100%', padding:'10px 14px', background:'rgba(31,41,55,0.6)', border:'1px solid rgba(148,163,184,0.2)', borderRadius:'10px', color:'#F9FAFB', fontSize:'0.9rem', outline:'none' },
    select: { width:'100%', padding:'10px 14px', background:'rgba(31,41,55,0.8)', border:'1px solid rgba(148,163,184,0.2)', borderRadius:'10px', color:'#F9FAFB', fontSize:'0.9rem', outline:'none' },
    label: { display:'block', fontSize:'0.75rem', fontWeight:'600', color:'#94A3B8', marginBottom:'6px', textTransform:'uppercase', letterSpacing:'0.04em' },
    card: { background:'#1E293B', borderRadius:'14px', border:'1px solid rgba(148,163,184,0.15)', padding:'20px 24px' },
    th: { padding:'0 16px 12px 0', fontSize:'0.72rem', fontWeight:'700', color:'#64748B', textTransform:'uppercase', letterSpacing:'0.05em', borderBottom:'1px solid rgba(148,163,184,0.15)', whiteSpace:'nowrap' },
    td: { padding:'14px 16px 14px 0', fontSize:'0.88rem', color:'#CBD5E1', borderBottom:'1px solid rgba(148,163,184,0.08)' },
    btnPrimary: { display:'flex', alignItems:'center', gap:'8px', padding:'10px 18px', background:'linear-gradient(135deg,#4FD1C5,#38B2AC)', border:'none', borderRadius:'10px', color:'#fff', fontSize:'0.9rem', fontWeight:'600', cursor:'pointer' },
    btnSecondary: { padding:'10px 14px', background:'rgba(148,163,184,0.1)', border:'1px solid rgba(148,163,184,0.25)', borderRadius:'10px', color:'#94A3B8', fontSize:'0.9rem', cursor:'pointer' },
    btnDanger: { padding:'6px 8px', background:'rgba(239,68,68,0.1)', border:'none', borderRadius:'8px', color:'#F87171', cursor:'pointer' },
    btnEdit: { padding:'6px 8px', background:'rgba(79,209,197,0.1)', border:'none', borderRadius:'8px', color:'#4FD1C5', cursor:'pointer' },
  };

  return (
    <div className="dashboard-root">
      <Sidebar />

      {/* Toast */}
      {toast && (
        <div style={{ position:'fixed', top:'20px', right:'20px', zIndex:9999, padding:'12px 20px', borderRadius:'10px', color:'#fff', fontWeight:'600', fontSize:'0.9rem', background: toast.type==='error' ? '#EF4444' : '#4FD1C5' }}>
          {toast.message}
        </div>
      )}

      <div className="stock-container">
        {/* Header */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon"><TruckIcon size={28} /></div>
              <div>
                <h1 className="stock-title">Filo ve Lojistik Yönetimi</h1>
                <p className="stock-subtitle">Araç kartları, bakım/sigorta takibi ve yakıt tüketim analizi</p>
              </div>
            </div>
          </div>
        </header>

        {/* Alert Messages */}
        {toast?.type === 'error' && (
          <div className="alert alert--error">
            <AlertCircleIcon size={18} /><span>{toast.message}</span>
          </div>
        )}

        {/* KPI Cards */}
        {dashboard && (
          <div style={{ display:'flex', gap:'16px', padding:'24px 24px 0', flexWrap:'wrap' }}>
            {[
              { label:'Toplam Araç', value: dashboard.totalVehicles, sub:`${dashboard.activeVehicles} aktif`, color:'#5EEAD4', bg:'rgba(94,234,212,0.1)' },
              { label:'Acil Uyarı', value: dashboard.urgentAlerts, sub:`${dashboard.warningAlerts} yaklaşan`, color: dashboard.urgentAlerts > 0 ? '#F87171' : '#5EEAD4', bg: dashboard.urgentAlerts > 0 ? 'rgba(239,68,68,0.1)' : 'rgba(94,234,212,0.08)' },
              { label:'Aylık Yakıt', value:`₺${fmt(dashboard.totalMonthlyFuelCost)}`, sub:'bu ay', color:'#38BDF8', bg:'rgba(56,189,248,0.1)' },
              { label:'Aylık Toplam', value:`₺${fmt(dashboard.totalMonthlyCost)}`, sub:`+₺${fmt(dashboard.totalMonthlyMaintenanceCost)} bakım`, color:'#4FD1C5', bg:'rgba(79,209,197,0.1)' },
            ].map(c => (
              <div key={c.label} style={{ background:c.bg, borderRadius:'12px', padding:'16px 24px', flex:'1', minWidth:'140px', border:'1px solid rgba(148,163,184,0.15)' }}>
                <div style={{ fontSize:'12px', color:'#94A3B8', marginBottom:'6px' }}>{c.label}</div>
                <div style={{ fontSize:'26px', fontWeight:'700', color:c.color }}>{c.value}</div>
                <div style={{ fontSize:'11px', color:'#64748B', marginTop:'4px' }}>{c.sub}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{ padding:'24px 24px 0' }}>
          <div style={{ display:'flex', gap:'4px', borderBottom:'2px solid rgba(148,163,184,0.15)', marginBottom:'24px' }}>
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)} style={{
                display:'flex', alignItems:'center', gap:'8px',
                padding:'10px 20px', border:'none', background:'none', cursor:'pointer',
                fontSize:'0.9rem', fontWeight:'600',
                color: activeTab === id ? '#4FD1C5' : '#64748B',
                borderBottom: activeTab === id ? '2px solid #4FD1C5' : '2px solid transparent',
                marginBottom:'-2px', transition:'all 0.2s',
              }}>
                <Icon size={16} />{label}
                {id === 'vehicles' && alerts.length > 0 && (
                  <span style={{ background:'#EF4444', color:'#fff', fontSize:'11px', borderRadius:'999px', padding:'1px 7px', marginLeft:'4px' }}>{alerts.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* ───── ARAÇLAR TAB ───── */}
          {activeTab === 'vehicles' && (
            <div>
              <div style={{ display:'flex', gap:'12px', marginBottom:'20px', flexWrap:'wrap' }}>
                <div style={{ position:'relative', flex:'1', minWidth:'220px' }}>
                  <SearchIcon size={16} style={{ position:'absolute', left:'14px', top:'50%', transform:'translateY(-50%)', color:'#64748B' }} />
                  <input value={vehicleSearch} onChange={e => setVehicleSearch(e.target.value)}
                    placeholder="Plaka, marka, model veya personel ara..."
                    style={{ ...S.input, paddingLeft:'42px' }} />
                </div>
                <select value={vehicleStatusFilter} onChange={e => setVehicleStatusFilter(e.target.value)} style={S.select}>
                  <option value="">Tüm Durumlar</option>
                  <option value="ACTIVE">Aktif</option>
                  <option value="PASSIVE">Pasif</option>
                </select>
                <button onClick={fetchVehicles} style={S.btnSecondary}><RefreshCwIcon size={16} /></button>
                <button onClick={() => { setEditingVehicle(null); setVehicleForm(emptyVehicleForm); setVehicleModalOpen(true); }} style={S.btnPrimary}>
                  <PlusIcon size={16} /> Araç Ekle
                </button>
              </div>

              {/* Alert Banner */}
              {alerts.length > 0 && (
                <div style={{ marginBottom:'20px', padding:'16px', background:'rgba(251,191,36,0.08)', border:'1px solid rgba(251,191,36,0.3)', borderRadius:'12px' }}>
                  <p style={{ fontSize:'0.85rem', fontWeight:'700', color:'#FCD34D', marginBottom:'10px', display:'flex', alignItems:'center', gap:'8px' }}>
                    <AlertTriangleIcon size={16} /> {alerts.length} yaklaşan/acil uyarı
                  </p>
                  {alerts.slice(0, 5).map((a, i) => (
                    <p key={i} style={{ fontSize:'0.8rem', color:'#94A3B8', marginBottom:'4px' }}>
                      <span style={{ fontWeight:'700', color: a.alertLevel === 'DANGER' ? '#F87171' : '#FCD34D' }}>{a.plateNumber}</span>
                      {' — '}{a.alertTypeLabel}: {a.daysRemaining <= 0 ? 'Süresi Dolmuş!' : `${a.daysRemaining} gün kaldı`}
                      {a.expiryDate && <span style={{ color:'#64748B' }}> ({a.expiryDate})</span>}
                    </p>
                  ))}
                  {alerts.length > 5 && <p style={{ fontSize:'0.78rem', color:'#FBBF24', fontWeight:'600' }}>+{alerts.length - 5} daha...</p>}
                </div>
              )}

              {isLoading ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#64748B' }}>Yükleniyor...</div>
              ) : vehicles.length === 0 ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#475569' }}>
                  <TruckIcon size={48} style={{ margin:'0 auto 12px', opacity:0.3 }} />
                  <p>Henüz araç kaydı yok</p>
                </div>
              ) : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse' }}>
                    <thead>
                      <tr>
                        {['Plaka','Marka/Model','Tip','Personel','KM','Sigorta/Muayene','Durum','İşlem'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {vehicles.map(v => (
                        <tr key={v.id} style={{ transition:'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background='rgba(148,163,184,0.05)'} onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                          <td style={S.td}>
                            <span style={{ fontFamily:'monospace', fontWeight:'700', color:'#4FD1C5' }}>{v.plateNumber}</span>
                            {v.alertLevel === 'DANGER' && <span style={{ display:'block', fontSize:'10px', color:'#F87171', fontWeight:'700' }}>⚠ ACİL</span>}
                            {v.alertLevel === 'WARNING' && <span style={{ display:'block', fontSize:'10px', color:'#FCD34D', fontWeight:'700' }}>⚠ UYARI</span>}
                          </td>
                          <td style={S.td}>
                            <span style={{ color:'#F1F5F9', fontWeight:'600' }}>{v.brand} {v.model}</span>
                            {v.modelYear && <span style={{ color:'#64748B', marginLeft:'6px', fontSize:'0.82rem' }}>({v.modelYear})</span>}
                          </td>
                          <td style={S.td}>
                            <span style={{ padding:'3px 10px', borderRadius:'999px', fontSize:'0.75rem', fontWeight:'600', background: v.vehicleType==='OWNED' ? 'rgba(56,189,248,0.15)' : 'rgba(168,85,247,0.15)', color: v.vehicleType==='OWNED' ? '#38BDF8' : '#A855F7' }}>
                              {VEHICLE_TYPE_LABELS[v.vehicleType] || v.vehicleType}
                            </span>
                          </td>
                          <td style={S.td}>{v.assignedEmployeeName || '—'}</td>
                          <td style={S.td}>{v.currentKm ? v.currentKm.toLocaleString('tr-TR') + ' km' : '—'}</td>
                          <td style={{ ...S.td, fontSize:'0.78rem' }}>
                            {v.trafficInsuranceExpiry && <div style={{ color: v.trafficInsuranceDaysRemaining <= 7 ? '#F87171' : v.trafficInsuranceDaysRemaining <= 30 ? '#FCD34D' : '#94A3B8' }}>Sig: {v.trafficInsuranceExpiry}</div>}
                            {v.inspectionExpiry && <div style={{ color: v.inspectionDaysRemaining <= 7 ? '#F87171' : v.inspectionDaysRemaining <= 30 ? '#FCD34D' : '#94A3B8' }}>Mua: {v.inspectionExpiry}</div>}
                            {!v.trafficInsuranceExpiry && !v.inspectionExpiry && '—'}
                          </td>
                          <td style={S.td}>
                            <span style={{ padding:'3px 10px', borderRadius:'999px', fontSize:'0.75rem', fontWeight:'600', background: v.status==='ACTIVE' ? 'rgba(74,222,128,0.15)' : 'rgba(148,163,184,0.15)', color: v.status==='ACTIVE' ? '#4ADE80' : '#94A3B8' }}>
                              {v.status==='ACTIVE' ? 'Aktif' : 'Pasif'}
                            </span>
                          </td>
                          <td style={S.td}>
                            <div style={{ display:'flex', gap:'6px' }}>
                              <button onClick={() => handleEditVehicle(v)} style={S.btnEdit}><EditIcon size={14} /></button>
                              <button onClick={() => handleDeleteVehicle(v.id)} style={S.btnDanger}><Trash2Icon size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ───── BAKIM TAB ───── */}
          {activeTab === 'maintenance' && (
            <div>
              <div style={{ display:'flex', gap:'12px', marginBottom:'20px', flexWrap:'wrap' }}>
                <select value={maintenanceVehicleFilter} onChange={e => setMaintenanceVehicleFilter(e.target.value)} style={{ ...S.select, flex:'1', minWidth:'200px' }}>
                  <option value="">Tüm Araçlar</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}
                </select>
                <select value={maintenanceTypeFilter} onChange={e => setMaintenanceTypeFilter(e.target.value)} style={S.select}>
                  <option value="">Tüm Tipler</option>
                  {MAINTENANCE_TYPES.map(t => <option key={t} value={t}>{MAINTENANCE_TYPE_LABELS[t]}</option>)}
                </select>
                <button onClick={fetchMaintenance} style={S.btnSecondary}><RefreshCwIcon size={16} /></button>
                <button onClick={() => { setEditingMaintenance(null); setMaintenanceForm(emptyMaintenanceForm); setMaintenanceModalOpen(true); }} style={S.btnPrimary}>
                  <PlusIcon size={16} /> Kayıt Ekle
                </button>
              </div>

              {isLoading ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#64748B' }}>Yükleniyor...</div>
              ) : maintenance.length === 0 ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#475569' }}>
                  <WrenchIcon size={48} style={{ margin:'0 auto 12px', opacity:0.3 }} />
                  <p>Henüz bakım/sigorta kaydı yok</p>
                </div>
              ) : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse' }}>
                    <thead>
                      <tr>
                        {['Plaka','Tip','Açıklama','Tarih','Sonraki','Maliyet','Servis','İşlem'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {maintenance.map(m => (
                        <tr key={m.id} onMouseEnter={e => e.currentTarget.style.background='rgba(148,163,184,0.05)'} onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                          <td style={S.td}><span style={{ fontFamily:'monospace', fontWeight:'700', color:'#4FD1C5' }}>{m.vehiclePlate}</span></td>
                          <td style={S.td}>
                            <span style={{ padding:'3px 10px', borderRadius:'999px', fontSize:'0.75rem', fontWeight:'600', background:'rgba(251,146,60,0.15)', color:'#FB923C' }}>
                              {MAINTENANCE_TYPE_LABELS[m.maintenanceType] || m.maintenanceType}
                            </span>
                          </td>
                          <td style={{ ...S.td, maxWidth:'200px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{m.description || '—'}</td>
                          <td style={S.td}>{m.maintenanceDate}</td>
                          <td style={S.td}>{m.nextDate || '—'}</td>
                          <td style={{ ...S.td, color:'#4FD1C5', fontWeight:'600' }}>{m.cost ? '₺' + fmt(m.cost) : '—'}</td>
                          <td style={S.td}>{m.serviceProvider || '—'}</td>
                          <td style={S.td}>
                            <div style={{ display:'flex', gap:'6px' }}>
                              <button onClick={() => handleEditMaintenance(m)} style={S.btnEdit}><EditIcon size={14} /></button>
                              <button onClick={() => handleDeleteMaintenance(m.id)} style={S.btnDanger}><Trash2Icon size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ───── YAKIT TAB ───── */}
          {activeTab === 'fuel' && (
            <div>
              <div style={{ display:'flex', gap:'12px', marginBottom:'20px', flexWrap:'wrap' }}>
                <select value={fuelVehicleFilter} onChange={e => setFuelVehicleFilter(e.target.value)} style={{ ...S.select, flex:'1', minWidth:'200px' }}>
                  <option value="">Tüm Araçlar</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}
                </select>
                <select value={fuelTypeFilter} onChange={e => setFuelTypeFilter(e.target.value)} style={S.select}>
                  <option value="">Tüm Yakıt Tipleri</option>
                  {FUEL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <button onClick={fetchFuel} style={S.btnSecondary}><RefreshCwIcon size={16} /></button>
                <button onClick={() => { setEditingFuel(null); setFuelForm(emptyFuelForm); setFuelModalOpen(true); }} style={S.btnPrimary}>
                  <PlusIcon size={16} /> Fiş Ekle
                </button>
              </div>

              {isLoading ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#64748B' }}>Yükleniyor...</div>
              ) : fuel.length === 0 ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#475569' }}>
                  <FuelIcon size={48} style={{ margin:'0 auto 12px', opacity:0.3 }} />
                  <p>Henüz yakıt kaydı yok</p>
                </div>
              ) : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse' }}>
                    <thead>
                      <tr>
                        {['Plaka','Tarih','KM','Tip','Litre','Lt Fiyatı','Toplam','İstasyon','İşlem'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {fuel.map(f => (
                        <tr key={f.id} onMouseEnter={e => e.currentTarget.style.background='rgba(148,163,184,0.05)'} onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                          <td style={S.td}><span style={{ fontFamily:'monospace', fontWeight:'700', color:'#4FD1C5' }}>{f.vehiclePlate}</span></td>
                          <td style={S.td}>{f.fuelDate}</td>
                          <td style={S.td}>{f.currentKm?.toLocaleString('tr-TR')}</td>
                          <td style={S.td}>
                            <span style={{ padding:'3px 10px', borderRadius:'999px', fontSize:'0.75rem', fontWeight:'600', background:'rgba(74,222,128,0.15)', color:'#4ADE80' }}>{f.fuelType}</span>
                          </td>
                          <td style={S.td}>{fmt(f.liters)} L</td>
                          <td style={S.td}>₺{fmt(f.pricePerLiter)}</td>
                          <td style={{ ...S.td, color:'#4FD1C5', fontWeight:'700' }}>₺{fmt(f.totalCost)}</td>
                          <td style={{ ...S.td, fontSize:'0.8rem' }}>{f.station || '—'}</td>
                          <td style={S.td}>
                            <div style={{ display:'flex', gap:'6px' }}>
                              <button onClick={() => handleEditFuel(f)} style={S.btnEdit}><EditIcon size={14} /></button>
                              <button onClick={() => handleDeleteFuel(f.id)} style={S.btnDanger}><Trash2Icon size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ───── RAPORLAR TAB ───── */}
          {activeTab === 'reports' && (
            <div>
              <div style={{ display:'flex', gap:'12px', marginBottom:'20px', flexWrap:'wrap', alignItems:'center' }}>
                <span style={{ color:'#94A3B8', fontSize:'0.85rem' }}>Başlangıç:</span>
                <input type="date" value={reportStartDate} onChange={e => setReportStartDate(e.target.value)} style={{ ...S.input, width:'auto' }} />
                <span style={{ color:'#94A3B8', fontSize:'0.85rem' }}>Bitiş:</span>
                <input type="date" value={reportEndDate} onChange={e => setReportEndDate(e.target.value)} style={{ ...S.input, width:'auto' }} />
                <button onClick={fetchCostReport} style={S.btnPrimary}><RefreshCwIcon size={16} /> Raporu Yenile</button>
              </div>

              {isLoading ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#64748B' }}>Yükleniyor...</div>
              ) : costReport.length === 0 ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#475569' }}>
                  <BarChart3Icon size={48} style={{ margin:'0 auto 12px', opacity:0.3 }} />
                  <p>Rapor verisi yok</p>
                </div>
              ) : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse' }}>
                    <thead>
                      <tr>
                        {['Araç','Personel','Yakıt Maliyeti','Bakım Maliyeti','Toplam Maliyet','Toplam Litre','KM Farkı','Ort. Tüketim'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {costReport.map(r => (
                        <tr key={r.vehicleId} onMouseEnter={e => e.currentTarget.style.background='rgba(148,163,184,0.05)'} onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                          <td style={S.td}>
                            <div style={{ fontFamily:'monospace', fontWeight:'700', color:'#4FD1C5' }}>{r.plateNumber}</div>
                            <div style={{ fontSize:'0.75rem', color:'#64748B' }}>{r.brand} {r.model}</div>
                          </td>
                          <td style={{ ...S.td, fontSize:'0.8rem' }}>{r.assignedEmployeeName || '—'}</td>
                          <td style={{ ...S.td, color:'#4ADE80', fontWeight:'600' }}>₺{fmt(r.totalFuelCost)}</td>
                          <td style={{ ...S.td, color:'#FB923C', fontWeight:'600' }}>₺{fmt(r.totalMaintenanceCost)}</td>
                          <td style={{ ...S.td, color:'#4FD1C5', fontWeight:'700', fontSize:'1rem' }}>₺{fmt(r.totalCost)}</td>
                          <td style={S.td}>{fmt(r.totalLiters)} L</td>
                          <td style={S.td}>{r.totalKmDriven != null ? r.totalKmDriven.toLocaleString('tr-TR') + ' km' : '—'}</td>
                          <td style={S.td}>
                            {r.avgFuelPer100km != null ? (
                              <span style={{ fontWeight:'600', color: parseFloat(r.avgFuelPer100km) > 15 ? '#F87171' : parseFloat(r.avgFuelPer100km) > 10 ? '#FCD34D' : '#4ADE80' }}>
                                {fmt(r.avgFuelPer100km)} L/100km
                              </span>
                            ) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ borderTop:'2px solid rgba(148,163,184,0.3)', background:'rgba(30,41,59,0.8)' }}>
                        <td colSpan={2} style={{ ...S.td, fontWeight:'700', color:'#F1F5F9' }}>TOPLAM</td>
                        <td style={{ ...S.td, color:'#4ADE80', fontWeight:'700' }}>₺{fmt(costReport.reduce((s,r) => s+(parseFloat(r.totalFuelCost)||0),0))}</td>
                        <td style={{ ...S.td, color:'#FB923C', fontWeight:'700' }}>₺{fmt(costReport.reduce((s,r) => s+(parseFloat(r.totalMaintenanceCost)||0),0))}</td>
                        <td style={{ ...S.td, color:'#4FD1C5', fontWeight:'700', fontSize:'1rem' }}>₺{fmt(costReport.reduce((s,r) => s+(parseFloat(r.totalCost)||0),0))}</td>
                        <td colSpan={3} />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ height:'48px' }} />
      </div>

      {/* ─── MODAL OVERLAY STYLE ─── */}
      {(vehicleModalOpen || maintenanceModalOpen || fuelModalOpen) && (
        <style>{`
          .fleet-modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; display:flex; align-items:center; justify-content:center; padding:20px; }
          .fleet-modal { background:#1E293B; border:1px solid rgba(148,163,184,0.2); border-radius:16px; width:100%; max-height:90vh; overflow-y:auto; }
          .fleet-modal-header { display:flex; align-items:center; justify-content:space-between; padding:20px 24px; border-bottom:1px solid rgba(148,163,184,0.15); }
          .fleet-modal-header h2 { margin:0; font-size:1.1rem; font-weight:700; color:#F9FAFB; }
          .fleet-modal-body { padding:24px; }
          .fleet-form-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
          .fleet-form-full { grid-column:1/-1; }
          .fleet-divider { grid-column:1/-1; border:none; border-top:1px solid rgba(148,163,184,0.15); margin:4px 0; }
          .fleet-divider-label { grid-column:1/-1; font-size:0.72rem; font-weight:700; color:#64748B; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:-4px; }
          .fleet-modal-footer { display:flex; justify-content:flex-end; gap:12px; padding-top:8px; grid-column:1/-1; }
        `}</style>
      )}

      {/* ─── ARAÇ MODAL ─── */}
      {vehicleModalOpen && (
        <div className="fleet-modal-overlay">
          <div className="fleet-modal" style={{ maxWidth:'640px' }}>
            <div className="fleet-modal-header">
              <h2>{editingVehicle ? 'Araç Düzenle' : 'Yeni Araç Ekle'}</h2>
              <button onClick={() => setVehicleModalOpen(false)} style={{ background:'none', border:'none', color:'#64748B', cursor:'pointer', padding:'4px' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleVehicleSubmit} className="fleet-modal-body">
              <div className="fleet-form-grid">
                <div><label style={S.label}>Plaka *</label><input required value={vehicleForm.plateNumber} onChange={e => setVehicleForm(f => ({ ...f, plateNumber: e.target.value.toUpperCase() }))} style={{ ...S.input, fontFamily:'monospace', fontWeight:'700', letterSpacing:'0.1em' }} /></div>
                <div><label style={S.label}>Araç Tipi *</label><select required value={vehicleForm.vehicleType} onChange={e => setVehicleForm(f => ({ ...f, vehicleType: e.target.value }))} style={S.select}>{VEHICLE_TYPES.map(t => <option key={t} value={t}>{VEHICLE_TYPE_LABELS[t]}</option>)}</select></div>
                <div><label style={S.label}>Marka</label><input value={vehicleForm.brand} onChange={e => setVehicleForm(f => ({ ...f, brand: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Model</label><input value={vehicleForm.model} onChange={e => setVehicleForm(f => ({ ...f, model: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Model Yılı</label><input type="number" min="1990" max="2030" value={vehicleForm.modelYear} onChange={e => setVehicleForm(f => ({ ...f, modelYear: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Ruhsat No</label><input value={vehicleForm.registrationNo} onChange={e => setVehicleForm(f => ({ ...f, registrationNo: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Zimmetli Personel</label><select value={vehicleForm.assignedEmployeeId} onChange={e => { const emp = employees.find(em => String(em.id) === e.target.value); setVehicleForm(f => ({ ...f, assignedEmployeeId: e.target.value, assignedEmployeeName: emp ? `${emp.firstName} ${emp.lastName}` : '' })); }} style={S.select}><option value="">— Seçiniz —</option>{employees.map(emp => <option key={emp.id} value={String(emp.id)}>{emp.firstName} {emp.lastName}</option>)}</select></div>
                <div><label style={S.label}>Güncel KM</label><input type="number" min="0" value={vehicleForm.currentKm} onChange={e => setVehicleForm(f => ({ ...f, currentKm: e.target.value }))} style={S.input} /></div>
                <hr className="fleet-divider" />
                <div className="fleet-divider-label">Sigorta & Muayene Tarihleri</div>
                <div><label style={S.label}>Trafik Sigortası Bitiş</label><input type="date" value={vehicleForm.trafficInsuranceExpiry} onChange={e => setVehicleForm(f => ({ ...f, trafficInsuranceExpiry: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Kasko Bitiş</label><input type="date" value={vehicleForm.kaskoExpiry} onChange={e => setVehicleForm(f => ({ ...f, kaskoExpiry: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Muayene Bitiş</label><input type="date" value={vehicleForm.inspectionExpiry} onChange={e => setVehicleForm(f => ({ ...f, inspectionExpiry: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Sonraki Bakım Tarihi</label><input type="date" value={vehicleForm.nextMaintenanceDate} onChange={e => setVehicleForm(f => ({ ...f, nextMaintenanceDate: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Sonraki Bakım KM</label><input type="number" min="0" value={vehicleForm.nextMaintenanceKm} onChange={e => setVehicleForm(f => ({ ...f, nextMaintenanceKm: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Durum</label><select value={vehicleForm.status} onChange={e => setVehicleForm(f => ({ ...f, status: e.target.value }))} style={S.select}><option value="ACTIVE">Aktif</option><option value="PASSIVE">Pasif</option></select></div>
                <div className="fleet-form-full"><label style={S.label}>Notlar</label><textarea value={vehicleForm.notes} onChange={e => setVehicleForm(f => ({ ...f, notes: e.target.value }))} rows={2} style={{ ...S.input, resize:'none' }} /></div>
                <div className="fleet-modal-footer">
                  <button type="button" onClick={() => setVehicleModalOpen(false)} style={S.btnSecondary}>İptal</button>
                  <button type="submit" disabled={isLoading} style={{ ...S.btnPrimary, opacity: isLoading ? 0.6 : 1 }}>{isLoading ? 'Kaydediliyor...' : editingVehicle ? 'Güncelle' : 'Kaydet'}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── BAKIM MODAL ─── */}
      {maintenanceModalOpen && (
        <div className="fleet-modal-overlay">
          <div className="fleet-modal" style={{ maxWidth:'520px' }}>
            <div className="fleet-modal-header">
              <h2>{editingMaintenance ? 'Bakım Kaydı Düzenle' : 'Yeni Bakım Kaydı'}</h2>
              <button onClick={() => setMaintenanceModalOpen(false)} style={{ background:'none', border:'none', color:'#64748B', cursor:'pointer' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleMaintenanceSubmit} className="fleet-modal-body">
              <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
                <div><label style={S.label}>Araç *</label><select required value={maintenanceForm.vehicleId} onChange={e => setMaintenanceForm(f => ({ ...f, vehicleId: e.target.value }))} style={S.select}><option value="">Araç Seçin</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}</select></div>
                <div><label style={S.label}>Bakım Tipi *</label><select required value={maintenanceForm.maintenanceType} onChange={e => setMaintenanceForm(f => ({ ...f, maintenanceType: e.target.value }))} style={S.select}>{MAINTENANCE_TYPES.map(t => <option key={t} value={t}>{MAINTENANCE_TYPE_LABELS[t]}</option>)}</select></div>
                <div><label style={S.label}>Açıklama</label><input value={maintenanceForm.description} onChange={e => setMaintenanceForm(f => ({ ...f, description: e.target.value }))} style={S.input} /></div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                  <div><label style={S.label}>İşlem Tarihi *</label><input type="date" required value={maintenanceForm.maintenanceDate} onChange={e => setMaintenanceForm(f => ({ ...f, maintenanceDate: e.target.value }))} style={S.input} /></div>
                  <div><label style={S.label}>Sonraki Tarih</label><input type="date" value={maintenanceForm.nextDate} onChange={e => setMaintenanceForm(f => ({ ...f, nextDate: e.target.value }))} style={S.input} /></div>
                  <div><label style={S.label}>Maliyet (₺)</label><input type="number" step="0.01" min="0" value={maintenanceForm.cost} onChange={e => setMaintenanceForm(f => ({ ...f, cost: e.target.value }))} style={S.input} /></div>
                  <div><label style={S.label}>KM (işlem anı)</label><input type="number" min="0" value={maintenanceForm.currentKm} onChange={e => setMaintenanceForm(f => ({ ...f, currentKm: e.target.value }))} style={S.input} /></div>
                </div>
                <div><label style={S.label}>Servis / Bakımcı</label><input value={maintenanceForm.serviceProvider} onChange={e => setMaintenanceForm(f => ({ ...f, serviceProvider: e.target.value }))} style={S.input} /></div>
                <div><label style={S.label}>Notlar</label><textarea value={maintenanceForm.notes} onChange={e => setMaintenanceForm(f => ({ ...f, notes: e.target.value }))} rows={2} style={{ ...S.input, resize:'none' }} /></div>
                <div style={{ display:'flex', justifyContent:'flex-end', gap:'12px' }}>
                  <button type="button" onClick={() => setMaintenanceModalOpen(false)} style={S.btnSecondary}>İptal</button>
                  <button type="submit" disabled={isLoading} style={{ ...S.btnPrimary, opacity: isLoading ? 0.6 : 1 }}>{isLoading ? 'Kaydediliyor...' : editingMaintenance ? 'Güncelle' : 'Kaydet'}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── YAKIT MODAL ─── */}
      {fuelModalOpen && (
        <div className="fleet-modal-overlay">
          <div className="fleet-modal" style={{ maxWidth:'520px' }}>
            <div className="fleet-modal-header">
              <h2>{editingFuel ? 'Yakıt Kaydı Düzenle' : 'Yeni Yakıt Fişi'}</h2>
              <button onClick={() => setFuelModalOpen(false)} style={{ background:'none', border:'none', color:'#64748B', cursor:'pointer' }}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleFuelSubmit} className="fleet-modal-body">
              <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
                <div><label style={S.label}>Araç *</label><select required value={fuelForm.vehicleId} onChange={e => setFuelForm(f => ({ ...f, vehicleId: e.target.value }))} style={S.select}><option value="">Araç Seçin</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}</select></div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                  <div><label style={S.label}>Tarih *</label><input type="date" required value={fuelForm.fuelDate} onChange={e => setFuelForm(f => ({ ...f, fuelDate: e.target.value }))} style={S.input} /></div>
                  <div><label style={S.label}>KM *</label><input type="number" required min="0" value={fuelForm.currentKm} onChange={e => setFuelForm(f => ({ ...f, currentKm: e.target.value }))} style={S.input} /></div>
                  <div><label style={S.label}>Yakıt Tipi *</label><select required value={fuelForm.fuelType} onChange={e => setFuelForm(f => ({ ...f, fuelType: e.target.value }))} style={S.select}>{FUEL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                  <div><label style={S.label}>Litre *</label><input type="number" required step="0.01" min="0.01" value={fuelForm.liters} onChange={e => { const l=e.target.value; const tot=fuelForm.pricePerLiter?(parseFloat(l)*parseFloat(fuelForm.pricePerLiter)).toFixed(2):fuelForm.totalCost; setFuelForm(f=>({...f,liters:l,totalCost:tot})); }} style={S.input} /></div>
                  <div><label style={S.label}>Litre Fiyatı (₺) *</label><input type="number" required step="0.0001" min="0.01" value={fuelForm.pricePerLiter} onChange={e => { const p=e.target.value; const tot=fuelForm.liters?(parseFloat(fuelForm.liters)*parseFloat(p)).toFixed(2):fuelForm.totalCost; setFuelForm(f=>({...f,pricePerLiter:p,totalCost:tot})); }} style={S.input} /></div>
                  <div><label style={S.label}>Toplam (₺)</label><input type="number" step="0.01" min="0" value={fuelForm.totalCost} onChange={e => setFuelForm(f => ({ ...f, totalCost: e.target.value }))} style={{ ...S.input, color:'#4FD1C5' }} /></div>
                </div>
                <div><label style={S.label}>Benzin İstasyonu</label><input value={fuelForm.station} onChange={e => setFuelForm(f => ({ ...f, station: e.target.value }))} placeholder="ör. Shell, BP, Opet..." style={S.input} /></div>
                <div><label style={S.label}>Notlar</label><textarea value={fuelForm.notes} onChange={e => setFuelForm(f => ({ ...f, notes: e.target.value }))} rows={2} style={{ ...S.input, resize:'none' }} /></div>
                <div style={{ display:'flex', justifyContent:'flex-end', gap:'12px' }}>
                  <button type="button" onClick={() => setFuelModalOpen(false)} style={S.btnSecondary}>İptal</button>
                  <button type="submit" disabled={isLoading} style={{ ...S.btnPrimary, opacity: isLoading ? 0.6 : 1 }}>{isLoading ? 'Kaydediliyor...' : editingFuel ? 'Güncelle' : 'Kaydet'}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
