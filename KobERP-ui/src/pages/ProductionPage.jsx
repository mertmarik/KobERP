import { useState, useEffect, useCallback } from 'react';
import {
  FactoryIcon,
  PlusIcon,
  XIcon,
  SearchIcon,
  FilterIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  LoaderIcon,
  Trash2Icon,
  CopyIcon,
  PlayIcon,
  ClipboardListIcon,
  WrenchIcon,
  BarChart3Icon,
  CogIcon,
  DollarSignIcon,
  CalculatorIcon,
  RefreshCwIcon,
  EyeIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Edit2Icon,
  PackageIcon,
  CheckIcon,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

// ─── Status Styles ────────────────────────────────────────────────────────────

const orderStatusStyle = {
  PLANNED:      { bg: 'bg-[#1e293b]', text: 'text-[#94a3b8]', label: 'Planlandı' },
  WAITING:      { bg: 'bg-[#422006]', text: 'text-[#fbbf24]', label: 'Beklemede' },
  IN_PROGRESS:  { bg: 'bg-[#0c4a6e]', text: 'text-[#38bdf8]', label: 'Üretimde' },
  COMPLETED:    { bg: 'bg-[#064e3b]', text: 'text-[#34d399]', label: 'Tamamlandı' },
  CANCELLED:    { bg: 'bg-[#450a0a]', text: 'text-[#f87171]', label: 'İptal' },
};

const costTypeLabels = { MATERIAL: 'Malzeme', LABOR: 'İşçilik', OVERHEAD: 'Genel Gider' };

const Badge = ({ value, styleMap }) => {
  const s = styleMap[value] || { bg: 'bg-[#1e293b]', text: 'text-[#94a3b8]', label: value };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

const ProductionPage = () => {
  const { accessToken, user } = useAuth();
  const API_BASE = import.meta.env.VITE_API_PRODUCTION_URL || 'http://localhost:8089/api';
  const STOCK_API_BASE = import.meta.env.VITE_API_STOCK_URL || 'http://localhost:8082/api';

  const [activeTab, setActiveTab] = useState('orders');
  const [successMessage, setSuccessMessage] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // ── Production Orders ──
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('Tümü');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({ bomId: '', quantity: '', plannedStartDate: '', plannedEndDate: '', note: '' });

  // ── BOMs ──
  const [boms, setBoms] = useState([]);
  const [bomSearch, setBomSearch] = useState('');
  const [selectedBom, setSelectedBom] = useState(null);
  const [isNewBomModalOpen, setIsNewBomModalOpen] = useState(false);
  const [newBomForm, setNewBomForm] = useState({
    productStockItemId: '', productName: '', productStockCode: '', outputQuantity: 1,
    items: [{ stockItemId: '', stockCode: '', itemName: '', quantity: '', unit: 'ADET', wastePercentage: 0 }],
    routings: [],
  });

  // ── Workstations ──
  const [workstations, setWorkstations] = useState([]);
  const [wsSearch, setWsSearch] = useState('');
  const [isNewWsModalOpen, setIsNewWsModalOpen] = useState(false);
  const [newWsForm, setNewWsForm] = useState({ name: '', description: '', dailyCapacity: '', hourlyRate: '' });

  // ── MRP ──
  const [mrpOrderId, setMrpOrderId] = useState('');
  const [mrpResult, setMrpResult] = useState(null);

  // ── Costs ──
  const [costOrderId, setCostOrderId] = useState('');
  const [costSummary, setCostSummary] = useState(null);
  const [costDetails, setCostDetails] = useState([]);
  const [capacityResult, setCapacityResult] = useState(null);

  // ── Stock Items (for BOM material selection) ──
  const [stockItems, setStockItems] = useState([]);
  const [mamulStockItems, setMamulStockItems] = useState([]);

  // ── Edit States ──
  const [isEditOrderModalOpen, setIsEditOrderModalOpen] = useState(false);
  const [editOrderForm, setEditOrderForm] = useState(null);
  const [isEditBomModalOpen, setIsEditBomModalOpen] = useState(false);
  const [editBomForm, setEditBomForm] = useState(null);
  const [isEditWsModalOpen, setIsEditWsModalOpen] = useState(false);
  const [editWsForm, setEditWsForm] = useState(null);

  const showSuccess = (msg) => { setSuccessMessage(msg); setTimeout(() => setSuccessMessage(null), 3000); };
  const showError = (msg) => { setError(msg); setTimeout(() => setError(null), 5000); };

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  // ─── Fetch Functions ──────────────────────────────────────────────────────

  const fetchOrders = useCallback(async () => {
    if (!accessToken) return;
    try {
      const params = new URLSearchParams();
      if (orderSearch) params.append('search', orderSearch);
      if (orderStatusFilter !== 'Tümü') params.append('status', orderStatusFilter);
      const res = await fetch(`${API_BASE}/production-orders${params.toString() ? '?' + params : ''}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Üretim emirleri yüklenemedi');
      setOrders(await res.json());
    } catch (err) { showError(err.message); }
  }, [accessToken, API_BASE, authHeaders, orderSearch, orderStatusFilter]);

  const fetchBoms = useCallback(async () => {
    if (!accessToken) return;
    try {
      const params = new URLSearchParams();
      if (bomSearch) params.append('search', bomSearch);
      const res = await fetch(`${API_BASE}/boms${params.toString() ? '?' + params : ''}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Reçeteler yüklenemedi');
      setBoms(await res.json());
    } catch (err) { showError(err.message); }
  }, [accessToken, API_BASE, authHeaders, bomSearch]);

  const fetchWorkstations = useCallback(async () => {
    if (!accessToken) return;
    try {
      const params = new URLSearchParams();
      if (wsSearch) params.append('search', wsSearch);
      const res = await fetch(`${API_BASE}/workstations${params.toString() ? '?' + params : ''}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('İş istasyonları yüklenemedi');
      setWorkstations(await res.json());
    } catch (err) { showError(err.message); }
  }, [accessToken, API_BASE, authHeaders, wsSearch]);

  const fetchStockItems = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [hammaddeRes, yariMamulRes] = await Promise.all([
        fetch(`${STOCK_API_BASE}/stock-items?productType=HAMMADDE`, { headers: authHeaders() }),
        fetch(`${STOCK_API_BASE}/stock-items?productType=YARI_MAMUL`, { headers: authHeaders() }),
      ]);
      const combined = [];
      if (hammaddeRes.ok) combined.push(...await hammaddeRes.json());
      if (yariMamulRes.ok) combined.push(...await yariMamulRes.json());
      setStockItems(combined);
    } catch (err) { /* silent */ }
  }, [accessToken, STOCK_API_BASE, authHeaders]);

  const fetchMamulStockItems = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${STOCK_API_BASE}/stock-items?productType=MAMUL`, { headers: authHeaders() });
      if (res.ok) setMamulStockItems(await res.json());
    } catch (err) { /* silent */ }
  }, [accessToken, STOCK_API_BASE, authHeaders]);

  useEffect(() => {
    if (accessToken) { fetchOrders(); fetchBoms(); fetchWorkstations(); fetchStockItems(); fetchMamulStockItems(); }
  }, [accessToken]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);
  useEffect(() => { fetchBoms(); }, [fetchBoms]);
  useEffect(() => { fetchWorkstations(); }, [fetchWorkstations]);

  // ─── Order Actions ────────────────────────────────────────────────────────

  const handleCreateOrder = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/production-orders`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          bomId: parseInt(newOrderForm.bomId),
          quantity: parseFloat(newOrderForm.quantity),
          plannedStartDate: newOrderForm.plannedStartDate || null,
          plannedEndDate: newOrderForm.plannedEndDate || null,
          note: newOrderForm.note || null,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Üretim emri oluşturulamadı'); }
      showSuccess('Üretim emri başarıyla oluşturuldu');
      setIsNewOrderModalOpen(false);
      setNewOrderForm({ bomId: '', quantity: '', plannedStartDate: '', plannedEndDate: '', note: '' });
      fetchOrders();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/production-orders/${orderId}/status`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.message || 'Durum güncellenemedi';
        if (msg.toLowerCase().includes('stok') || msg.toLowerCase().includes('stock') || msg.toLowerCase().includes('insufficient')) {
          throw new Error('Yetersiz stok: ' + msg);
        }
        throw new Error(msg);
      }
      showSuccess(`Durum "${orderStatusStyle[newStatus]?.label || newStatus}" olarak güncellendi`);
      fetchOrders();
      if (selectedOrder?.id === orderId) setSelectedOrder(data);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleDeleteOrder = async (orderId, orderStatus) => {
    if (orderStatus === 'IN_PROGRESS' || orderStatus === 'COMPLETED') {
      showError(`"${orderStatusStyle[orderStatus]?.label || orderStatus}" durumundaki üretim emri silinemez.`);
      return;
    }
    if (!window.confirm('Bu üretim emrini silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/production-orders/${orderId}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.message || 'Silinemedi');
      }
      showSuccess('Üretim emri silindi');
      setSelectedOrder(null);
      fetchOrders();
    } catch (err) { showError(err.message); }
  };

  // ─── BOM Actions ──────────────────────────────────────────────────────────

  const handleCreateBom = async () => {
    try {
      setIsLoading(true);
      const payload = {
        productStockItemId: parseInt(newBomForm.productStockItemId) || null,
        productName: newBomForm.productName,
        productStockCode: newBomForm.productStockCode || null,
        outputQuantity: parseFloat(newBomForm.outputQuantity) || 1,
        items: newBomForm.items.filter(i => i.itemName).map(i => ({
          stockItemId: parseInt(i.stockItemId) || null,
          stockCode: i.stockCode || null,
          itemName: i.itemName,
          quantity: parseFloat(i.quantity),
          unit: i.unit,
          wastePercentage: parseFloat(i.wastePercentage) || 0,
        })),
        routings: newBomForm.routings.filter(r => r.operationName).map((r, idx) => ({
          workstationId: parseInt(r.workstationId),
          stepOrder: idx + 1,
          operationName: r.operationName,
          durationMinutes: parseInt(r.durationMinutes),
        })),
      };
      const res = await fetch(`${API_BASE}/boms`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Reçete oluşturulamadı'); }
      showSuccess('Reçete başarıyla oluşturuldu');
      setIsNewBomModalOpen(false);
      setNewBomForm({
        productStockItemId: '', productName: '', productStockCode: '', outputQuantity: 1,
        items: [{ stockItemId: '', stockCode: '', itemName: '', quantity: '', unit: 'ADET', wastePercentage: 0 }],
        routings: [],
      });
      fetchBoms();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleCopyBom = async (bomId) => {
    try {
      const res = await fetch(`${API_BASE}/boms/${bomId}/copy`, { method: 'POST', headers: authHeaders() });
      if (!res.ok) throw new Error('Kopyalanamadı');
      showSuccess('Reçete kopyalandı');
      fetchBoms();
    } catch (err) { showError(err.message); }
  };

  const handleDeleteBom = async (bomId) => {
    if (!window.confirm('Bu reçeteyi silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/boms/${bomId}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Silinemedi');
      showSuccess('Reçete silindi');
      setSelectedBom(null);
      fetchBoms();
    } catch (err) { showError(err.message); }
  };

  const fetchBomDetail = async (bomId) => {
    try {
      const res = await fetch(`${API_BASE}/boms/${bomId}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Detay yüklenemedi');
      setSelectedBom(await res.json());
    } catch (err) { showError(err.message); }
  };

  // ─── Workstation Actions ──────────────────────────────────────────────────

  const handleCreateWorkstation = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/workstations`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          name: newWsForm.name,
          description: newWsForm.description || null,
          dailyCapacity: parseInt(newWsForm.dailyCapacity),
          hourlyRate: parseFloat(newWsForm.hourlyRate),
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'İstasyon oluşturulamadı'); }
      showSuccess('İş istasyonu oluşturuldu');
      setIsNewWsModalOpen(false);
      setNewWsForm({ name: '', description: '', dailyCapacity: '', hourlyRate: '' });
      fetchWorkstations();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleDeleteWorkstation = async (wsId) => {
    if (!window.confirm('Bu iş istasyonunu silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/workstations/${wsId}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Silinemedi');
      showSuccess('İş istasyonu silindi');
      fetchWorkstations();
    } catch (err) { showError(err.message); }
  };

  // ─── Edit Actions ─────────────────────────────────────────────────────────

  const openEditOrder = (order) => {
    setEditOrderForm({
      id: order.id,
      bomId: order.bomId,
      quantity: order.quantity,
      plannedStartDate: order.plannedStartDate || '',
      plannedEndDate: order.plannedEndDate || '',
      note: order.note || '',
    });
    setIsEditOrderModalOpen(true);
  };

  const handleUpdateOrder = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/production-orders/${editOrderForm.id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({
          bomId: editOrderForm.bomId,
          quantity: parseFloat(editOrderForm.quantity),
          plannedStartDate: editOrderForm.plannedStartDate || null,
          plannedEndDate: editOrderForm.plannedEndDate || null,
          note: editOrderForm.note || null,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Üretim emri güncellenemedi'); }
      showSuccess('Üretim emri güncellendi');
      setIsEditOrderModalOpen(false);
      fetchOrders();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const openEditBom = (bom) => {
    setEditBomForm({
      id: bom.id,
      productName: bom.productName || '',
      productStockCode: bom.productStockCode || '',
      productStockItemId: bom.productStockItemId || '',
      outputQuantity: bom.outputQuantity || 1,
      items: (bom.items || []).map(i => ({
        stockItemId: i.stockItemId || '', stockCode: i.stockCode || '', itemName: i.itemName || '',
        quantity: i.quantity || '', unit: i.unit || 'ADET', wastePercentage: i.wastePercentage || 0,
      })),
      routings: (bom.routings || []).map(r => ({
        workstationId: r.workstationId || '', operationName: r.operationName || '',
        durationMinutes: r.durationMinutes || '',
      })),
    });
    setIsEditBomModalOpen(true);
  };

  const handleUpdateBom = async () => {
    try {
      setIsLoading(true);
      const payload = {
        productStockItemId: parseInt(editBomForm.productStockItemId) || null,
        productName: editBomForm.productName,
        productStockCode: editBomForm.productStockCode || null,
        outputQuantity: parseFloat(editBomForm.outputQuantity) || 1,
        items: editBomForm.items.filter(i => i.itemName).map(i => ({
          stockItemId: parseInt(i.stockItemId) || null,
          stockCode: i.stockCode || null, itemName: i.itemName,
          quantity: parseFloat(i.quantity), unit: i.unit,
          wastePercentage: parseFloat(i.wastePercentage) || 0,
        })),
        routings: editBomForm.routings.filter(r => r.operationName).map((r, idx) => ({
          workstationId: parseInt(r.workstationId), stepOrder: idx + 1,
          operationName: r.operationName, durationMinutes: parseInt(r.durationMinutes),
        })),
      };
      const res = await fetch(`${API_BASE}/boms/${editBomForm.id}`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify(payload),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Reçete güncellenemedi'); }
      showSuccess('Reçete güncellendi');
      setIsEditBomModalOpen(false);
      fetchBoms();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const updateEditBomItem = (idx, field, value) => {
    setEditBomForm(prev => {
      const items = [...prev.items];
      items[idx] = { ...items[idx], [field]: value };
      return { ...prev, items };
    });
  };

  const addEditBomItem = () => {
    setEditBomForm(prev => ({
      ...prev,
      items: [...prev.items, { stockItemId: '', stockCode: '', itemName: '', quantity: '', unit: 'ADET', wastePercentage: 0 }],
    }));
  };

  const removeEditBomItem = (idx) => {
    setEditBomForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  };

  const updateEditBomRouting = (idx, field, value) => {
    setEditBomForm(prev => {
      const routings = [...prev.routings];
      routings[idx] = { ...routings[idx], [field]: value };
      return { ...prev, routings };
    });
  };

  const addEditBomRouting = () => {
    setEditBomForm(prev => ({
      ...prev,
      routings: [...prev.routings, { workstationId: '', operationName: '', durationMinutes: '' }],
    }));
  };

  const removeEditBomRouting = (idx) => {
    setEditBomForm(prev => ({ ...prev, routings: prev.routings.filter((_, i) => i !== idx) }));
  };

  const openEditWorkstation = (ws) => {
    setEditWsForm({
      id: ws.id,
      name: ws.name || '',
      description: ws.description || '',
      dailyCapacity: ws.dailyCapacity || '',
      hourlyRate: ws.hourlyRate || '',
    });
    setIsEditWsModalOpen(true);
  };

  const handleUpdateWorkstation = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/workstations/${editWsForm.id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({
          name: editWsForm.name,
          description: editWsForm.description || null,
          dailyCapacity: parseInt(editWsForm.dailyCapacity),
          hourlyRate: parseFloat(editWsForm.hourlyRate),
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'İstasyon güncellenemedi'); }
      showSuccess('İş istasyonu güncellendi');
      setIsEditWsModalOpen(false);
      fetchWorkstations();
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  // ─── Material Check (Phase 4) ─────────────────────────────────────────────

  const handleCheckMaterials = async (orderId) => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/production-orders/${orderId}/check-materials`, {
        method: 'POST', headers: authHeaders(),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Malzeme kontrolü başarısız'); }
      const result = await res.json();
      showSuccess(result.status === 'PLANNED' ? 'Malzemeler yeterli! Sipariş PLANLANMIŞ durumuna alındı.' : 'Hala eksik malzemeler var.');
      fetchOrders();
      if (selectedOrder?.id === orderId) setSelectedOrder(result);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  // ─── BOM Stock Item Selection Helper ──────────────────────────────────────

  const handleStockItemSelect = (idx, stockItem, formSetter) => {
    formSetter(prev => {
      const items = [...prev.items];
      items[idx] = {
        ...items[idx],
        stockItemId: stockItem.id,
        stockCode: stockItem.stockCode,
        itemName: stockItem.name,
        unit: stockItem.unit || items[idx].unit,
      };
      return { ...prev, items };
    });
  };

  // ─── MRP Actions ──────────────────────────────────────────────────────────

  const handleMrpAnalysis = async () => {
    if (!mrpOrderId) { showError('Lütfen üretim emri ID girin'); return; }
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/mrp/analyze/${mrpOrderId}`, { method: 'POST', headers: authHeaders() });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'MRP analizi başarısız'); }
      setMrpResult(await res.json());
      showSuccess('MRP analizi tamamlandı');
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleCapacityCheck = async (orderId) => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/capacity/check/${orderId}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Kapasite kontrolü başarısız');
      setCapacityResult(await res.json());
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  // ─── Cost Actions ─────────────────────────────────────────────────────────

  const fetchCostSummary = async (orderId) => {
    try {
      setIsLoading(true);
      const [sumRes, detRes] = await Promise.all([
        fetch(`${API_BASE}/production-costs/order/${orderId}/summary`, { headers: authHeaders() }),
        fetch(`${API_BASE}/production-costs/order/${orderId}`, { headers: authHeaders() }),
      ]);
      if (!sumRes.ok || !detRes.ok) throw new Error('Maliyet verileri yüklenemedi');
      setCostSummary(await sumRes.json());
      setCostDetails(await detRes.json());
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  const handleCalculateCosts = async (orderId) => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/production-costs/order/${orderId}/calculate`, { method: 'POST', headers: authHeaders() });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || 'Maliyet hesaplanamadı'); }
      showSuccess('Maliyetler otomatik hesaplandı');
      fetchCostSummary(orderId);
    } catch (err) { showError(err.message); } finally { setIsLoading(false); }
  };

  // ─── Computed ─────────────────────────────────────────────────────────────

  const filteredOrders = orders.filter(o => {
    const matchSearch = !orderSearch ||
      (o.orderNo || '').toLowerCase().includes(orderSearch.toLowerCase()) ||
      (o.productName || '').toLowerCase().includes(orderSearch.toLowerCase());
    const matchStatus = orderStatusFilter === 'Tümü' || o.status === orderStatusFilter;
    return matchSearch && matchStatus;
  });

  const plannedCount = orders.filter(o => o.status === 'PLANNED').length;
  const inProgressCount = orders.filter(o => o.status === 'IN_PROGRESS').length;
  const completedCount = orders.filter(o => o.status === 'COMPLETED').length;

  const tabs = [
    { key: 'orders',       label: 'Üretim Emirleri',  icon: ClipboardListIcon },
    { key: 'boms',         label: 'Reçeteler (BOM)',   icon: CogIcon },
    { key: 'mrp',          label: 'MRP Analizi',       icon: BarChart3Icon },
    { key: 'workstations', label: 'İş İstasyonları',   icon: WrenchIcon },
    { key: 'costs',        label: 'Maliyet Raporu',    icon: DollarSignIcon },
  ];

  // ─── BOM Form Helpers ─────────────────────────────────────────────────────

  const addBomItem = () => {
    setNewBomForm(prev => ({
      ...prev,
      items: [...prev.items, { stockItemId: '', stockCode: '', itemName: '', quantity: '', unit: 'ADET', wastePercentage: 0 }],
    }));
  };

  const removeBomItem = (idx) => {
    setNewBomForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  };

  const updateBomItem = (idx, field, value) => {
    setNewBomForm(prev => {
      const items = [...prev.items];
      items[idx] = { ...items[idx], [field]: value };
      return { ...prev, items };
    });
  };

  const addBomRouting = () => {
    setNewBomForm(prev => ({
      ...prev,
      routings: [...prev.routings, { workstationId: '', operationName: '', durationMinutes: '' }],
    }));
  };

  const removeBomRouting = (idx) => {
    setNewBomForm(prev => ({ ...prev, routings: prev.routings.filter((_, i) => i !== idx) }));
  };

  const updateBomRouting = (idx, field, value) => {
    setNewBomForm(prev => {
      const routings = [...prev.routings];
      routings[idx] = { ...routings[idx], [field]: value };
      return { ...prev, routings };
    });
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════

  return (
    <div className="dashboard-root">
      <Sidebar />

      <div className="stock-container">
        {/* ── Header ── */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon">
                <FactoryIcon size={28} />
              </div>
              <div>
                <h1 className="stock-title">Üretim Yönetimi</h1>
                <p className="stock-subtitle">
                  {isLoading ? <LoaderIcon size={14} className="inline animate-spin" /> : `${inProgressCount} aktif üretim`} &bull; {completedCount} tamamlandı &bull; {plannedCount} planlandı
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

        {/* ── KPI Cards ── */}
        <div style={{ display: 'flex', gap: '16px', padding: '0 24px 24px', flexWrap: 'wrap' }}>
          {[
            { label: 'Toplam Emir',    value: orders.length,   color: '#5EEAD4', bg: 'rgba(94,234,212,0.1)' },
            { label: 'Üretimde',       value: inProgressCount, color: '#38BDF8', bg: 'rgba(56,189,248,0.1)' },
            { label: 'Planlandı',      value: plannedCount,    color: '#FBBF24', bg: 'rgba(251,191,36,0.1)' },
            { label: 'Tamamlandı',     value: completedCount,  color: '#34D399', bg: 'rgba(52,211,153,0.1)' },
          ].map(c => (
            <div key={c.label} style={{ background: c.bg, borderRadius: '12px', padding: '16px 24px', flex: '1', minWidth: '120px', border: '1px solid rgba(148,163,184,0.15)' }}>
              <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '6px' }}>{c.label}</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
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

          {/* ══════════════ TAB 1: ÜRETİM EMİRLERİ ══════════════ */}
          {activeTab === 'orders' && (
            <>
              <div className="stock-toolbar">
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="stock-search" style={{ minWidth: '260px' }}>
                    <SearchIcon size={20} className="stock-search__icon" />
                    <input type="text" placeholder="Emir no veya ürün ara..." value={orderSearch} onChange={e => setOrderSearch(e.target.value)} className="stock-search__input" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FilterIcon size={16} style={{ color: '#94A3B8' }} />
                    {['Tümü', 'PLANNED', 'WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(f => (
                      <button key={f} onClick={() => setOrderStatusFilter(f)} style={{
                        padding: '5px 12px', borderRadius: '20px', fontSize: '13px', border: '1px solid',
                        cursor: 'pointer', fontWeight: orderStatusFilter === f ? '600' : '400',
                        background: orderStatusFilter === f ? '#14B8A6' : 'rgba(31,41,55,0.6)',
                        color: orderStatusFilter === f ? '#0F172A' : '#CBD5E1',
                        borderColor: orderStatusFilter === f ? '#14B8A6' : 'rgba(148,163,184,0.2)', transition: 'all .15s',
                      }}>{f === 'Tümü' ? 'Tümü' : orderStatusStyle[f]?.label}</button>
                    ))}
                  </div>
                </div>
                <button onClick={() => setIsNewOrderModalOpen(true)} className="btn-add-stock" disabled={isLoading}>
                  <PlusIcon size={20} /><span>Yeni Üretim Emri</span>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: selectedOrder ? '1fr 1fr' : '1fr', gap: '20px' }}>
                <div className="stock-table-container">
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>Emir No</th>
                        <th>Ürün</th>
                        <th>Miktar</th>
                        <th>Planlanan Başlangıç</th>
                        <th>Durum</th>
                        <th>İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan="6" className="stock-table__empty"><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><LoaderIcon size={18} style={{ animation: 'spin 1s linear infinite' }} /><span>Veriler yükleniyor...</span></div></td></tr>
                      ) : filteredOrders.length === 0 ? (
                        <tr><td colSpan="6" className="stock-table__empty">Üretim emri bulunamadı</td></tr>
                      ) : filteredOrders.map(o => (
                        <tr key={o.id}
                          onClick={() => setSelectedOrder(selectedOrder?.id === o.id ? null : o)}
                          style={{ cursor: 'pointer', background: selectedOrder?.id === o.id ? 'rgba(94,234,212,0.08)' : 'inherit' }}>
                          <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{o.orderNo}</span></td>
                          <td style={{ fontWeight: '500' }}>{o.productName}</td>
                          <td>{o.quantity}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>{o.plannedStartDate || '-'}</td>
                          <td><Badge value={o.status} styleMap={orderStatusStyle} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              {o.status === 'PLANNED' && (
                                <button onClick={(e) => { e.stopPropagation(); handleStatusChange(o.id, 'WAITING'); }}
                                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(251,191,36,0.1)', color: '#FBBF24', fontSize: '12px', cursor: 'pointer' }}>
                                  Beklet
                                </button>
                              )}
                              {o.status === 'WAITING' && (
                                <button onClick={(e) => { e.stopPropagation(); handleStatusChange(o.id, 'IN_PROGRESS'); }}
                                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(56,189,248,0.3)', background: 'rgba(56,189,248,0.1)', color: '#38BDF8', fontSize: '12px', cursor: 'pointer' }}>
                                  <PlayIcon size={12} style={{ display: 'inline', marginRight: '4px' }} />Başlat
                                </button>
                              )}
                              {o.status === 'IN_PROGRESS' && (
                                <button onClick={(e) => { e.stopPropagation(); handleStatusChange(o.id, 'COMPLETED'); }}
                                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(52,211,153,0.3)', background: 'rgba(52,211,153,0.1)', color: '#34D399', fontSize: '12px', cursor: 'pointer' }}>
                                  <CheckCircleIcon size={12} style={{ display: 'inline', marginRight: '4px' }} />Tamamla
                                </button>
                              )}
                              {(o.status === 'PLANNED' || o.status === 'WAITING') && (
                                <button onClick={(e) => { e.stopPropagation(); handleStatusChange(o.id, 'CANCELLED'); }}
                                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(248,113,113,0.3)', background: 'rgba(248,113,113,0.1)', color: '#F87171', fontSize: '12px', cursor: 'pointer' }}>
                                  İptal
                                </button>
                              )}
                              {(o.status === 'PLANNED' || o.status === 'WAITING') && (
                                <button onClick={(e) => { e.stopPropagation(); openEditOrder(o); }}
                                  style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', cursor: 'pointer' }}>
                                  <Edit2Icon size={14} />
                                </button>
                              )}
                              {o.status === 'WAITING' && (
                                <button onClick={(e) => { e.stopPropagation(); handleCheckMaterials(o.id); }}
                                  style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(52,211,153,0.3)', background: 'rgba(52,211,153,0.1)', color: '#34D399', fontSize: '12px', cursor: 'pointer' }}>
                                  <PackageIcon size={14} style={{ display: 'inline', marginRight: '4px' }} />Malzeme Kontrol
                                </button>
                              )}
                              {(o.status === 'PLANNED' || o.status === 'WAITING' || o.status === 'CANCELLED') && (
                                <button onClick={(e) => { e.stopPropagation(); handleDeleteOrder(o.id, o.status); }}
                                  style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer' }}>
                                  <Trash2Icon size={14} />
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
                {selectedOrder && (
                  <div style={{ background: 'rgba(15,23,42,0.6)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E2E8F0' }}>
                        {selectedOrder.orderNo}
                      </h3>
                      <button onClick={() => setSelectedOrder(null)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
                        <XIcon size={18} />
                      </button>
                    </div>
                    <div style={{ display: 'grid', gap: '12px', fontSize: '14px' }}>
                      <div><span style={{ color: '#94A3B8' }}>Ürün:</span> <span style={{ color: '#E2E8F0', fontWeight: '500' }}>{selectedOrder.productName}</span></div>
                      <div><span style={{ color: '#94A3B8' }}>BOM Kodu:</span> <span style={{ color: '#E2E8F0' }}>{selectedOrder.bomCode || '-'}</span></div>
                      <div><span style={{ color: '#94A3B8' }}>Miktar:</span> <span style={{ color: '#E2E8F0' }}>{selectedOrder.quantity}</span></div>
                      <div><span style={{ color: '#94A3B8' }}>Durum:</span> <Badge value={selectedOrder.status} styleMap={orderStatusStyle} /></div>
                      <div><span style={{ color: '#94A3B8' }}>Planlanan:</span> <span style={{ color: '#E2E8F0' }}>{selectedOrder.plannedStartDate || '-'} → {selectedOrder.plannedEndDate || '-'}</span></div>
                      <div><span style={{ color: '#94A3B8' }}>Gerçek:</span> <span style={{ color: '#E2E8F0' }}>{selectedOrder.actualStartDate || '-'} → {selectedOrder.actualEndDate || '-'}</span></div>
                      <div><span style={{ color: '#94A3B8' }}>Talep Eden:</span> <span style={{ color: '#E2E8F0' }}>{selectedOrder.requestedBy || '-'}</span></div>
                      {selectedOrder.note && <div><span style={{ color: '#94A3B8' }}>Not:</span> <span style={{ color: '#E2E8F0' }}>{selectedOrder.note}</span></div>}
                      {selectedOrder.purchaseRequestNo && (
                        <div><span style={{ color: '#94A3B8' }}>Satın Alma Talebi:</span> <span style={{ padding: '2px 8px', borderRadius: '10px', fontSize: '12px', fontWeight: '600', background: 'rgba(251,191,36,0.1)', color: '#FBBF24' }}>{selectedOrder.purchaseRequestNo}</span></div>
                      )}
                    </div>
                    {selectedOrder.materialShortages && selectedOrder.materialShortages.length > 0 && (
                      <div style={{ marginTop: '12px', padding: '12px', background: 'rgba(248,113,113,0.08)', borderRadius: '8px', border: '1px solid rgba(248,113,113,0.15)' }}>
                        <h4 style={{ fontSize: '13px', fontWeight: '600', color: '#F87171', marginBottom: '8px' }}>⚠ Eksik Malzemeler</h4>
                        {selectedOrder.materialShortages.map((ms, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '13px', borderBottom: '1px solid rgba(248,113,113,0.1)' }}>
                            <span style={{ color: '#E2E8F0' }}>{ms.itemName} ({ms.stockCode})</span>
                            <span style={{ color: '#F87171' }}>Gerekli: {ms.required} | Mevcut: {ms.available} | Eksik: {ms.shortfall}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {selectedOrder.capacityWarnings && selectedOrder.capacityWarnings.length > 0 && (
                      <div style={{ marginTop: '8px', padding: '8px', background: 'rgba(251,191,36,0.08)', borderRadius: '6px', border: '1px solid rgba(251,191,36,0.15)', fontSize: '12px', color: '#FBBF24' }}>
                        {selectedOrder.capacityWarnings.map((w, i) => <div key={i}>⚠ {w}</div>)}
                      </div>
                    )}
                    {selectedOrder.items && selectedOrder.items.length > 0 && (
                      <div style={{ marginTop: '16px' }}>
                        <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#94A3B8', marginBottom: '8px' }}>Malzeme Listesi</h4>
                        <table className="stock-table" style={{ fontSize: '13px' }}>
                          <thead><tr><th>Malzeme</th><th>Miktar</th><th>Birim</th></tr></thead>
                          <tbody>
                            {selectedOrder.items.map((item, idx) => (
                              <tr key={idx}>
                                <td>{item.itemName || item.stockCode}</td>
                                <td>{item.requiredQuantity}</td>
                                <td>{item.unit}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                      <button onClick={() => { setMrpOrderId(selectedOrder.id); setActiveTab('mrp'); }}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(94,234,212,0.3)', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', fontSize: '13px', cursor: 'pointer' }}>
                        <BarChart3Icon size={14} style={{ display: 'inline', marginRight: '4px' }} />MRP Analizi
                      </button>
                      <button onClick={() => { setCostOrderId(selectedOrder.id); setActiveTab('costs'); fetchCostSummary(selectedOrder.id); }}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(251,191,36,0.1)', color: '#FBBF24', fontSize: '13px', cursor: 'pointer' }}>
                        <DollarSignIcon size={14} style={{ display: 'inline', marginRight: '4px' }} />Maliyet
                      </button>
                      <button onClick={() => handleCapacityCheck(selectedOrder.id)}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.3)', background: 'rgba(56,189,248,0.1)', color: '#38BDF8', fontSize: '13px', cursor: 'pointer' }}>
                        <CogIcon size={14} style={{ display: 'inline', marginRight: '4px' }} />Kapasite
                      </button>
                    </div>
                    {capacityResult && capacityResult.productionOrderId === selectedOrder.id && (
                      <div style={{ marginTop: '12px', padding: '12px', background: 'rgba(30,41,59,0.5)', borderRadius: '8px', fontSize: '13px' }}>
                        <h4 style={{ fontSize: '13px', fontWeight: '600', color: '#94A3B8', marginBottom: '8px' }}>Kapasite Durumu</h4>
                        {capacityResult.workstationLoads?.map((wl, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                            <span style={{ color: '#E2E8F0' }}>{wl.workstationName}</span>
                            <span style={{ color: wl.capacityExceeded ? '#F87171' : '#34D399' }}>
                              {wl.daysRequired} gün / {wl.availableDays} gün {wl.capacityExceeded ? '⚠️' : '✓'}
                            </span>
                          </div>
                        ))}
                        {capacityResult.warnings?.length > 0 && (
                          <div style={{ marginTop: '8px', padding: '8px', background: 'rgba(248,113,113,0.1)', borderRadius: '6px', color: '#FCA5A5', fontSize: '12px' }}>
                            {capacityResult.warnings.map((w, i) => <div key={i}>⚠ {w}</div>)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════════ TAB 2: REÇETELER (BOM) ══════════════ */}
          {activeTab === 'boms' && (
            <>
              <div className="stock-toolbar">
                <div className="stock-search" style={{ minWidth: '260px' }}>
                  <SearchIcon size={20} className="stock-search__icon" />
                  <input type="text" placeholder="Reçete kodu veya ürün ara..." value={bomSearch} onChange={e => setBomSearch(e.target.value)} className="stock-search__input" />
                </div>
                <button onClick={() => setIsNewBomModalOpen(true)} className="btn-add-stock" disabled={isLoading}>
                  <PlusIcon size={20} /><span>Yeni Reçete</span>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: selectedBom ? '1fr 1fr' : '1fr', gap: '20px' }}>
                <div className="stock-table-container">
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>Kod</th>
                        <th>Ürün Adı</th>
                        <th>Stok Kodu</th>
                        <th>Çıktı Miktarı</th>
                        <th>İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan="5" className="stock-table__empty"><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><LoaderIcon size={18} style={{ animation: 'spin 1s linear infinite' }} /><span>Veriler yükleniyor...</span></div></td></tr>
                      ) : boms.length === 0 ? (
                        <tr><td colSpan="5" className="stock-table__empty">Reçete bulunamadı</td></tr>
                      ) : boms.map(b => (
                        <tr key={b.id}
                          onClick={() => fetchBomDetail(b.id)}
                          style={{ cursor: 'pointer', background: selectedBom?.id === b.id ? 'rgba(94,234,212,0.08)' : 'inherit' }}>
                          <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{b.bomCode}</span></td>
                          <td style={{ fontWeight: '500' }}>{b.productName}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>{b.productStockCode || '-'}</td>
                          <td>{b.outputQuantity}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button onClick={(e) => { e.stopPropagation(); handleCopyBom(b.id); }}
                                style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(94,234,212,0.3)', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', fontSize: '12px', cursor: 'pointer' }}>
                                <CopyIcon size={12} style={{ display: 'inline', marginRight: '2px' }} />Kopyala
                              </button>
                              <button onClick={async (e) => { e.stopPropagation(); try { const res = await fetch(`${API_BASE}/boms/${b.id}`, { headers: authHeaders() }); if (res.ok) openEditBom(await res.json()); } catch(err) { showError('Detay yüklenemedi'); } }}
                                style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', cursor: 'pointer' }}>
                                <Edit2Icon size={14} />
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); handleDeleteBom(b.id); }}
                                style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer' }}>
                                <Trash2Icon size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* BOM Detail Panel */}
                {selectedBom && (
                  <div style={{ background: 'rgba(15,23,42,0.6)', borderRadius: '12px', border: '1px solid rgba(148,163,184,0.15)', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E2E8F0' }}>{selectedBom.bomCode} - {selectedBom.productName}</h3>
                      <button onClick={() => setSelectedBom(null)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}><XIcon size={18} /></button>
                    </div>
                    <div style={{ display: 'grid', gap: '8px', fontSize: '14px', marginBottom: '16px' }}>
                      <div><span style={{ color: '#94A3B8' }}>Stok Kodu:</span> <span style={{ color: '#E2E8F0' }}>{selectedBom.productStockCode || '-'}</span></div>
                      <div><span style={{ color: '#94A3B8' }}>Çıktı Miktarı:</span> <span style={{ color: '#E2E8F0' }}>{selectedBom.outputQuantity}</span></div>
                    </div>

                    {selectedBom.items?.length > 0 && (
                      <>
                        <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#94A3B8', marginBottom: '8px' }}>Malzeme Kalemleri</h4>
                        <table className="stock-table" style={{ fontSize: '13px', marginBottom: '16px' }}>
                          <thead><tr><th>Malzeme</th><th>Miktar</th><th>Fire %</th><th>Efektif</th><th>Birim</th></tr></thead>
                          <tbody>
                            {selectedBom.items.map((item, idx) => (
                              <tr key={idx}>
                                <td>{item.itemName || item.stockCode}</td>
                                <td>{item.quantity}</td>
                                <td>{item.wastePercentage}%</td>
                                <td style={{ fontWeight: '600', color: '#FBBF24' }}>{item.effectiveQuantity}</td>
                                <td>{item.unit}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </>
                    )}

                    {selectedBom.routings?.length > 0 && (
                      <>
                        <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#94A3B8', marginBottom: '8px' }}>Rotalama</h4>
                        <table className="stock-table" style={{ fontSize: '13px' }}>
                          <thead><tr><th>#</th><th>Operasyon</th><th>İstasyon</th><th>Süre (dk)</th></tr></thead>
                          <tbody>
                            {selectedBom.routings.map((r, idx) => (
                              <tr key={idx}>
                                <td>{r.stepOrder}</td>
                                <td>{r.operationName}</td>
                                <td>{r.workstationName}</td>
                                <td>{r.durationMinutes}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════════ TAB 3: MRP ANALİZİ ══════════════ */}
          {activeTab === 'mrp' && (
            <div style={{ padding: '0 0 24px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '24px' }}>
                <select value={mrpOrderId} onChange={e => setMrpOrderId(e.target.value)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(31,41,55,0.6)', color: '#E2E8F0', fontSize: '14px', minWidth: '300px' }}>
                  <option value="">Üretim emri seçin...</option>
                  {orders.filter(o => o.status !== 'COMPLETED' && o.status !== 'CANCELLED').map(o => (
                    <option key={o.id} value={o.id}>{o.orderNo} - {o.productName} ({o.quantity} adet)</option>
                  ))}
                </select>
                <button onClick={handleMrpAnalysis} className="btn-add-stock" disabled={isLoading || !mrpOrderId}>
                  {isLoading ? <LoaderIcon size={16} className="animate-spin" /> : <BarChart3Icon size={16} />}
                  <span>MRP Analizi Çalıştır</span>
                </button>
              </div>

              {mrpResult && (
                <div>
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ padding: '12px 20px', borderRadius: '10px', background: 'rgba(94,234,212,0.1)', border: '1px solid rgba(94,234,212,0.2)' }}>
                      <div style={{ fontSize: '12px', color: '#94A3B8' }}>Emir No</div>
                      <div style={{ fontSize: '16px', fontWeight: '600', color: '#5EEAD4' }}>{mrpResult.orderNo}</div>
                    </div>
                    <div style={{ padding: '12px 20px', borderRadius: '10px', background: mrpResult.allMaterialsAvailable ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)', border: `1px solid ${mrpResult.allMaterialsAvailable ? 'rgba(52,211,153,0.2)' : 'rgba(248,113,113,0.2)'}` }}>
                      <div style={{ fontSize: '12px', color: '#94A3B8' }}>Durum</div>
                      <div style={{ fontSize: '16px', fontWeight: '600', color: mrpResult.allMaterialsAvailable ? '#34D399' : '#F87171' }}>
                        {mrpResult.allMaterialsAvailable ? '✓ Tüm malzeme yeterli' : '⚠ Eksik malzeme var'}
                      </div>
                    </div>
                  </div>

                  <div className="stock-table-container">
                    <table className="stock-table">
                      <thead>
                        <tr>
                          <th>Malzeme</th>
                          <th>Stok Kodu</th>
                          <th>Gerekli</th>
                          <th>Mevcut</th>
                          <th>Eksik</th>
                          <th>Durum</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mrpResult.materials?.map((m, idx) => (
                          <tr key={idx}>
                            <td style={{ fontWeight: '500' }}>{m.itemName}</td>
                            <td style={{ fontSize: '13px', color: '#94A3B8' }}>{m.stockCode || '-'}</td>
                            <td>{m.requiredQuantity}</td>
                            <td>{m.availableQuantity}</td>
                            <td style={{ fontWeight: '600', color: m.shortfall > 0 ? '#F87171' : '#34D399' }}>{m.shortfall}</td>
                            <td>
                              <span style={{
                                padding: '2px 8px', borderRadius: '10px', fontSize: '12px', fontWeight: '600',
                                background: m.sufficient ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)',
                                color: m.sufficient ? '#34D399' : '#F87171',
                              }}>
                                {m.sufficient ? 'Yeterli' : 'Yetersiz'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {mrpResult.createdPurchaseRequestNos?.length > 0 && (
                    <div style={{ marginTop: '12px', padding: '12px', background: 'rgba(251,191,36,0.1)', borderRadius: '8px', border: '1px solid rgba(251,191,36,0.2)', fontSize: '13px', color: '#FBBF24' }}>
                      ℹ️ Eksik malzemeler için otomatik satın alma talebi oluşturuldu: {mrpResult.createdPurchaseRequestNos.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ══════════════ TAB 4: İŞ İSTASYONLARI ══════════════ */}
          {activeTab === 'workstations' && (
            <>
              <div className="stock-toolbar">
                <div className="stock-search" style={{ minWidth: '260px' }}>
                  <SearchIcon size={20} className="stock-search__icon" />
                  <input type="text" placeholder="İstasyon adı veya kodu ara..." value={wsSearch} onChange={e => setWsSearch(e.target.value)} className="stock-search__input" />
                </div>
                <button onClick={() => setIsNewWsModalOpen(true)} className="btn-add-stock" disabled={isLoading}>
                  <PlusIcon size={20} /><span>Yeni İstasyon</span>
                </button>
              </div>

              <div className="stock-table-container">
                <table className="stock-table">
                  <thead>
                    <tr>
                      <th>Kod</th>
                      <th>İstasyon Adı</th>
                      <th>Açıklama</th>
                      <th>Günlük Kapasite (dk)</th>
                      <th>Saatlik Ücret (₺)</th>
                      <th>Durum</th>
                      <th>İşlem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr><td colSpan="7" className="stock-table__empty"><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><LoaderIcon size={18} style={{ animation: 'spin 1s linear infinite' }} /><span>Veriler yükleniyor...</span></div></td></tr>
                    ) : workstations.length === 0 ? (
                      <tr><td colSpan="7" className="stock-table__empty">İş istasyonu bulunamadı</td></tr>
                    ) : workstations.map(ws => (
                      <tr key={ws.id}>
                        <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{ws.code}</span></td>
                        <td style={{ fontWeight: '500' }}>{ws.name}</td>
                        <td style={{ fontSize: '13px', color: '#94A3B8' }}>{ws.description || '-'}</td>
                        <td>{ws.dailyCapacity}</td>
                        <td>₺{ws.hourlyRate?.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                        <td>
                          <span style={{
                            padding: '2px 8px', borderRadius: '10px', fontSize: '12px', fontWeight: '600',
                            background: ws.isActive !== false ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)',
                            color: ws.isActive !== false ? '#34D399' : '#F87171',
                          }}>
                            {ws.isActive !== false ? 'Aktif' : 'Pasif'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button onClick={() => openEditWorkstation(ws)}
                              style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', cursor: 'pointer' }}>
                              <Edit2Icon size={14} />
                            </button>
                            <button onClick={() => handleDeleteWorkstation(ws.id)}
                              style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer' }}>
                              <Trash2Icon size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════════ TAB 5: MALİYET RAPORU ══════════════ */}
          {activeTab === 'costs' && (
            <div style={{ padding: '0 0 24px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '24px' }}>
                <select value={costOrderId} onChange={e => { setCostOrderId(e.target.value); setCostSummary(null); setCostDetails([]); }}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(31,41,55,0.6)', color: '#E2E8F0', fontSize: '14px', minWidth: '300px' }}>
                  <option value="">Üretim emri seçin...</option>
                  {orders.map(o => (
                    <option key={o.id} value={o.id}>{o.orderNo} - {o.productName}</option>
                  ))}
                </select>
                <button onClick={() => costOrderId && fetchCostSummary(costOrderId)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(94,234,212,0.3)', background: 'rgba(94,234,212,0.1)', color: '#5EEAD4', fontSize: '14px', cursor: 'pointer' }} disabled={!costOrderId}>
                  <EyeIcon size={16} style={{ display: 'inline', marginRight: '6px' }} />Görüntüle
                </button>
                <button onClick={() => costOrderId && handleCalculateCosts(costOrderId)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(251,191,36,0.1)', color: '#FBBF24', fontSize: '14px', cursor: 'pointer' }} disabled={!costOrderId || isLoading}>
                  <CalculatorIcon size={16} style={{ display: 'inline', marginRight: '6px' }} />Otomatik Hesapla
                </button>
              </div>

              {costSummary && (
                <>
                  <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' }}>
                    {[
                      { label: 'Malzeme Maliyeti',  value: costSummary.totalMaterialCost,  color: '#5EEAD4' },
                      { label: 'İşçilik Maliyeti',  value: costSummary.totalLaborCost,     color: '#38BDF8' },
                      { label: 'Genel Gider',       value: costSummary.totalOverheadCost,  color: '#FBBF24' },
                      { label: 'TOPLAM',             value: costSummary.totalCost,          color: '#F87171' },
                      { label: 'Birim Maliyet',      value: costSummary.unitCost,           color: '#A78BFA' },
                    ].map(c => (
                      <div key={c.label} style={{ background: 'rgba(15,23,42,0.6)', borderRadius: '10px', padding: '14px 20px', flex: '1', minWidth: '140px', border: '1px solid rgba(148,163,184,0.15)' }}>
                        <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '4px' }}>{c.label}</div>
                        <div style={{ fontSize: '22px', fontWeight: '700', color: c.color }}>₺{(c.value || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</div>
                      </div>
                    ))}
                  </div>

                  {costDetails.length > 0 && (
                    <div className="stock-table-container">
                      <table className="stock-table">
                        <thead>
                          <tr>
                            <th>Tür</th>
                            <th>Açıklama</th>
                            <th>Tutar</th>
                            <th>Para Birimi</th>
                            <th>İşlem</th>
                          </tr>
                        </thead>
                        <tbody>
                          {costDetails.map(c => (
                            <tr key={c.id}>
                              <td>
                                <span style={{
                                  padding: '2px 8px', borderRadius: '10px', fontSize: '12px', fontWeight: '600',
                                  background: c.costType === 'MATERIAL' ? 'rgba(94,234,212,0.1)' : c.costType === 'LABOR' ? 'rgba(56,189,248,0.1)' : 'rgba(251,191,36,0.1)',
                                  color: c.costType === 'MATERIAL' ? '#5EEAD4' : c.costType === 'LABOR' ? '#38BDF8' : '#FBBF24',
                                }}>{costTypeLabels[c.costType] || c.costType}</span>
                              </td>
                              <td>{c.description || '-'}</td>
                              <td style={{ fontWeight: '600' }}>₺{c.amount?.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                              <td>{c.currency}</td>
                              <td>
                                <button onClick={async () => {
                                  try {
                                    await fetch(`${API_BASE}/production-costs/${c.id}`, { method: 'DELETE', headers: authHeaders() });
                                    fetchCostSummary(costOrderId);
                                  } catch (err) { showError('Silinemedi'); }
                                }}
                                  style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer' }}>
                                  <Trash2Icon size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

        </main>
      </div>

      {/* ═══════════════════════ MODALS ═══════════════════════ */}

      {/* ── New Production Order Modal ── */}
      {isNewOrderModalOpen && (
        <div className="modal-overlay" onClick={() => setIsNewOrderModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Yeni Üretim Emri</h2>
              <button onClick={() => setIsNewOrderModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Reçete (BOM) *</label>
                <select value={newOrderForm.bomId} onChange={e => setNewOrderForm(p => ({ ...p, bomId: e.target.value }))}
                  className="form-input">
                  <option value="">Reçete seçin...</option>
                  {boms.map(b => <option key={b.id} value={b.id}>{b.bomCode} - {b.productName}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Üretim Miktarı *</label>
                <input type="number" min="1" value={newOrderForm.quantity}
                  onChange={e => setNewOrderForm(p => ({ ...p, quantity: e.target.value }))}
                  className="form-input" placeholder="Örn: 100" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Planlanan Başlangıç</label>
                  <input type="date" value={newOrderForm.plannedStartDate}
                    onChange={e => setNewOrderForm(p => ({ ...p, plannedStartDate: e.target.value }))}
                    className="form-input" />
                </div>
                <div className="form-group">
                  <label>Planlanan Bitiş</label>
                  <input type="date" value={newOrderForm.plannedEndDate}
                    onChange={e => setNewOrderForm(p => ({ ...p, plannedEndDate: e.target.value }))}
                    className="form-input" />
                </div>
              </div>
              <div className="form-group">
                <label>Not</label>
                <textarea value={newOrderForm.note} onChange={e => setNewOrderForm(p => ({ ...p, note: e.target.value }))}
                  className="form-input" rows="2" placeholder="İsteğe bağlı not..." />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setIsNewOrderModalOpen(false)} className="btn-cancel">İptal</button>
              <button onClick={handleCreateOrder} className="btn-save" disabled={isLoading || !newOrderForm.bomId || !newOrderForm.quantity}>
                {isLoading ? <LoaderIcon size={16} className="animate-spin" /> : 'Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── New BOM Modal ── */}
      {isNewBomModalOpen && (
        <div className="modal-overlay" onClick={() => setIsNewBomModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px', maxHeight: '90vh', overflow: 'auto' }}>
            <div className="modal-header">
              <h2>Yeni Reçete (BOM)</h2>
              <button onClick={() => setIsNewBomModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Ürün Adı *</label>
                  <input type="text" value={newBomForm.productName}
                    onChange={e => setNewBomForm(p => ({ ...p, productName: e.target.value }))}
                    className="form-input" placeholder="Örn: Masa" />
                </div>
                <div className="form-group">
                  <label>Stok Kodu</label>
                  <select
                    value={newBomForm.productStockItemId || ''}
                    onChange={e => {
                      const si = mamulStockItems.find(s => s.id === parseInt(e.target.value));
                      if (si) setNewBomForm(p => ({ ...p, productStockItemId: si.id, productStockCode: si.stockCode }));
                      else setNewBomForm(p => ({ ...p, productStockItemId: '', productStockCode: '' }));
                    }}
                    className="form-input">
                    <option value="">— Mamul seçin —</option>
                    {mamulStockItems.map(s => <option key={s.id} value={s.id}>{s.stockCode} — {s.name}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>Çıktı Miktarı</label>
                  <input type="number" min="1" value={newBomForm.outputQuantity}
                    onChange={e => setNewBomForm(p => ({ ...p, outputQuantity: e.target.value }))}
                    className="form-input" />
                </div>
              </div>

              {/* BOM Items */}
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#94A3B8', margin: '16px 0 8px', borderTop: '1px solid rgba(148,163,184,0.15)', paddingTop: '16px' }}>
                Malzeme Kalemleri
              </h3>
              {newBomForm.items.map((item, idx) => (
                <div key={idx} style={{ border: '1px solid rgba(148,163,184,0.12)', borderRadius: '8px', padding: '10px', marginBottom: '8px', background: 'rgba(15,23,42,0.3)' }}>
                  <div className="form-group" style={{ marginBottom: '8px' }}>
                    <label style={{ fontSize: '11px' }}>Malzeme (Stoktan Seç) *</label>
                    <select value={item.stockItemId || ''} onChange={e => { const si = stockItems.find(s => s.id === parseInt(e.target.value)); if (si) handleStockItemSelect(idx, si, setNewBomForm); }} className="form-input">
                      <option value="">— Stoktan seçin veya manuel girin —</option>
                      {stockItems.filter(s => s.productType === 'HAMMADDE').length > 0 && (
                        <optgroup label="Hammadde">
                          {stockItems.filter(s => s.productType === 'HAMMADDE').map(s => <option key={s.id} value={s.id}>{s.stockCode} — {s.name} ({s.quantity} {s.unit})</option>)}
                        </optgroup>
                      )}
                      {stockItems.filter(s => s.productType === 'YARI_MAMUL').length > 0 && (
                        <optgroup label="Sarf Malzemesi">
                          {stockItems.filter(s => s.productType === 'YARI_MAMUL').map(s => <option key={s.id} value={s.id}>{s.stockCode} — {s.name} ({s.quantity} {s.unit})</option>)}
                        </optgroup>
                      )}
                    </select>
                    {!item.stockItemId && (
                      <input type="text" value={item.itemName} onChange={e => updateBomItem(idx, 'itemName', e.target.value)} className="form-input" placeholder="Manuel malzeme adı" style={{ marginTop: '4px' }} />
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '8px', alignItems: 'end' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label style={{ fontSize: '11px' }}>Miktar *</label>
                      <input type="number" min="0" step="0.01" value={item.quantity} onChange={e => updateBomItem(idx, 'quantity', e.target.value)} className="form-input" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label style={{ fontSize: '11px' }}>Birim</label>
                      <select value={item.unit} onChange={e => updateBomItem(idx, 'unit', e.target.value)} className="form-input">
                        <option>ADET</option><option>KG</option><option>LT</option><option>MT</option><option>M2</option><option>M3</option>
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label style={{ fontSize: '11px' }}>Fire %</label>
                      <input type="number" min="0" max="100" step="0.1" value={item.wastePercentage} onChange={e => updateBomItem(idx, 'wastePercentage', e.target.value)} className="form-input" />
                    </div>
                    <button onClick={() => removeBomItem(idx)} style={{ padding: '8px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer', marginBottom: '2px' }}>
                      <Trash2Icon size={14} />
                    </button>
                  </div>
                </div>
              ))}
              <button onClick={addBomItem} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px dashed rgba(148,163,184,0.3)', background: 'none', color: '#94A3B8', fontSize: '13px', cursor: 'pointer', width: '100%', marginTop: '4px' }}>
                <PlusIcon size={14} style={{ display: 'inline', marginRight: '4px' }} />Malzeme Ekle
              </button>

              {/* BOM Routings */}
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#94A3B8', margin: '16px 0 8px', borderTop: '1px solid rgba(148,163,184,0.15)', paddingTop: '16px' }}>
                Rotalama (İsteğe Bağlı)
              </h3>
              {newBomForm.routings.map((r, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr auto', gap: '8px', marginBottom: '8px', alignItems: 'end' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>İstasyon *</label>
                    <select value={r.workstationId} onChange={e => updateBomRouting(idx, 'workstationId', e.target.value)} className="form-input">
                      <option value="">Seçin...</option>
                      {workstations.map(ws => <option key={ws.id} value={ws.id}>{ws.code} - {ws.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Operasyon Adı *</label>
                    <input type="text" value={r.operationName} onChange={e => updateBomRouting(idx, 'operationName', e.target.value)} className="form-input" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Süre (dk) *</label>
                    <input type="number" min="1" value={r.durationMinutes} onChange={e => updateBomRouting(idx, 'durationMinutes', e.target.value)} className="form-input" />
                  </div>
                  <button onClick={() => removeBomRouting(idx)} style={{ padding: '6px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer', marginBottom: '2px' }}>
                    <Trash2Icon size={14} />
                  </button>
                </div>
              ))}
              <button onClick={addBomRouting} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px dashed rgba(148,163,184,0.3)', background: 'none', color: '#94A3B8', fontSize: '13px', cursor: 'pointer', width: '100%', marginTop: '4px' }}>
                <PlusIcon size={14} style={{ display: 'inline', marginRight: '4px' }} />Rota Adımı Ekle
              </button>
            </div>
            <div className="modal-footer">
              <button onClick={() => setIsNewBomModalOpen(false)} className="btn-cancel">İptal</button>
              <button onClick={handleCreateBom} className="btn-save" disabled={isLoading || !newBomForm.productName || newBomForm.items.filter(i => i.itemName).length === 0}>
                {isLoading ? <LoaderIcon size={16} className="animate-spin" /> : 'Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── New Workstation Modal ── */}
      {isNewWsModalOpen && (
        <div className="modal-overlay" onClick={() => setIsNewWsModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h2>Yeni İş İstasyonu</h2>
              <button onClick={() => setIsNewWsModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>İstasyon Adı *</label>
                <input type="text" value={newWsForm.name} onChange={e => setNewWsForm(p => ({ ...p, name: e.target.value }))}
                  className="form-input" placeholder="Örn: CNC Tezgah 1" />
              </div>
              <div className="form-group">
                <label>Açıklama</label>
                <input type="text" value={newWsForm.description} onChange={e => setNewWsForm(p => ({ ...p, description: e.target.value }))}
                  className="form-input" placeholder="Opsiyonel açıklama" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Günlük Kapasite (dk) *</label>
                  <input type="number" min="1" value={newWsForm.dailyCapacity} onChange={e => setNewWsForm(p => ({ ...p, dailyCapacity: e.target.value }))}
                    className="form-input" placeholder="Örn: 480" />
                </div>
                <div className="form-group">
                  <label>Saatlik Ücret (₺) *</label>
                  <input type="number" min="0" step="0.01" value={newWsForm.hourlyRate} onChange={e => setNewWsForm(p => ({ ...p, hourlyRate: e.target.value }))}
                    className="form-input" placeholder="Örn: 150.00" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setIsNewWsModalOpen(false)} className="btn-cancel">İptal</button>
              <button onClick={handleCreateWorkstation} className="btn-save" disabled={isLoading || !newWsForm.name || !newWsForm.dailyCapacity || !newWsForm.hourlyRate}>
                {isLoading ? <LoaderIcon size={16} className="animate-spin" /> : 'Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Production Order Modal ── */}
      {isEditOrderModalOpen && editOrderForm && (
        <div className="modal-overlay" onClick={() => setIsEditOrderModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Üretim Emri Düzenle</h2>
              <button onClick={() => setIsEditOrderModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Üretim Miktarı *</label>
                <input type="number" min="1" value={editOrderForm.quantity}
                  onChange={e => setEditOrderForm(p => ({ ...p, quantity: e.target.value }))}
                  className="form-input" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Planlanan Başlangıç</label>
                  <input type="date" value={editOrderForm.plannedStartDate}
                    onChange={e => setEditOrderForm(p => ({ ...p, plannedStartDate: e.target.value }))}
                    className="form-input" />
                </div>
                <div className="form-group">
                  <label>Planlanan Bitiş</label>
                  <input type="date" value={editOrderForm.plannedEndDate}
                    onChange={e => setEditOrderForm(p => ({ ...p, plannedEndDate: e.target.value }))}
                    className="form-input" />
                </div>
              </div>
              <div className="form-group">
                <label>Not</label>
                <textarea value={editOrderForm.note} onChange={e => setEditOrderForm(p => ({ ...p, note: e.target.value }))}
                  className="form-input" rows="2" />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setIsEditOrderModalOpen(false)} className="btn-cancel">İptal</button>
              <button onClick={handleUpdateOrder} className="btn-save" disabled={isLoading || !editOrderForm.quantity}>
                {isLoading ? <LoaderIcon size={16} className="animate-spin" /> : 'Güncelle'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit BOM Modal ── */}
      {isEditBomModalOpen && editBomForm && (
        <div className="modal-overlay" onClick={() => setIsEditBomModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px', maxHeight: '90vh', overflow: 'auto' }}>
            <div className="modal-header">
              <h2>Reçete Düzenle</h2>
              <button onClick={() => setIsEditBomModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Ürün Adı *</label>
                  <input type="text" value={editBomForm.productName}
                    onChange={e => setEditBomForm(p => ({ ...p, productName: e.target.value }))}
                    className="form-input" />
                </div>
                <div className="form-group">
                  <label>Stok Kodu</label>
                  <input type="text" value={editBomForm.productStockCode}
                    onChange={e => setEditBomForm(p => ({ ...p, productStockCode: e.target.value }))}
                    className="form-input" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Stok Kalem ID</label>
                  <input type="number" value={editBomForm.productStockItemId}
                    onChange={e => setEditBomForm(p => ({ ...p, productStockItemId: e.target.value }))}
                    className="form-input" />
                </div>
                <div className="form-group">
                  <label>Çıktı Miktarı</label>
                  <input type="number" min="1" value={editBomForm.outputQuantity}
                    onChange={e => setEditBomForm(p => ({ ...p, outputQuantity: e.target.value }))}
                    className="form-input" />
                </div>
              </div>

              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#94A3B8', margin: '16px 0 8px', borderTop: '1px solid rgba(148,163,184,0.15)', paddingTop: '16px' }}>
                Malzeme Kalemleri
              </h3>
              {editBomForm.items.map((item, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr 1fr auto', gap: '8px', marginBottom: '8px', alignItems: 'end' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Malzeme (Stoktan Seç) *</label>
                    <select value={item.stockItemId || ''} onChange={e => { const si = stockItems.find(s => s.id === parseInt(e.target.value)); if (si) handleStockItemSelect(idx, si, setEditBomForm); }} className="form-input">
                      <option value="">— Stoktan seçin veya manuel girin —</option>
                      {stockItems.map(s => <option key={s.id} value={s.id}>{s.stockCode} — {s.name} ({s.quantity} {s.unit})</option>)}
                    </select>
                    {!item.stockItemId && (
                      <input type="text" value={item.itemName} onChange={e => updateEditBomItem(idx, 'itemName', e.target.value)} className="form-input" placeholder="Manuel malzeme adı" style={{ marginTop: '4px' }} />
                    )}
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Miktar *</label>
                    <input type="number" min="0" step="0.01" value={item.quantity} onChange={e => updateEditBomItem(idx, 'quantity', e.target.value)} className="form-input" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Birim</label>
                    <select value={item.unit} onChange={e => updateEditBomItem(idx, 'unit', e.target.value)} className="form-input">
                      <option>ADET</option><option>KG</option><option>LT</option><option>MT</option><option>M2</option><option>M3</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Fire %</label>
                    <input type="number" min="0" max="100" step="0.1" value={item.wastePercentage} onChange={e => updateEditBomItem(idx, 'wastePercentage', e.target.value)} className="form-input" />
                  </div>
                  <button onClick={() => removeEditBomItem(idx)} style={{ padding: '6px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer', marginBottom: '2px' }}>
                    <Trash2Icon size={14} />
                  </button>
                </div>
              ))}
              <button onClick={addEditBomItem} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px dashed rgba(148,163,184,0.3)', background: 'none', color: '#94A3B8', fontSize: '13px', cursor: 'pointer', width: '100%', marginTop: '4px' }}>
                <PlusIcon size={14} style={{ display: 'inline', marginRight: '4px' }} />Malzeme Ekle
              </button>

              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#94A3B8', margin: '16px 0 8px', borderTop: '1px solid rgba(148,163,184,0.15)', paddingTop: '16px' }}>
                Rotalama
              </h3>
              {editBomForm.routings.map((r, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr auto', gap: '8px', marginBottom: '8px', alignItems: 'end' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>İstasyon</label>
                    <select value={r.workstationId} onChange={e => updateEditBomRouting(idx, 'workstationId', e.target.value)} className="form-input">
                      <option value="">Seçin...</option>
                      {workstations.map(w => <option key={w.id} value={w.id}>{w.code} - {w.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Operasyon</label>
                    <input type="text" value={r.operationName} onChange={e => updateEditBomRouting(idx, 'operationName', e.target.value)} className="form-input" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '11px' }}>Süre (dk)</label>
                    <input type="number" min="1" value={r.durationMinutes} onChange={e => updateEditBomRouting(idx, 'durationMinutes', e.target.value)} className="form-input" />
                  </div>
                  <button onClick={() => removeEditBomRouting(idx)} style={{ padding: '6px', borderRadius: '6px', border: 'none', background: 'rgba(248,113,113,0.1)', color: '#F87171', cursor: 'pointer', marginBottom: '2px' }}>
                    <Trash2Icon size={14} />
                  </button>
                </div>
              ))}
              <button onClick={addEditBomRouting} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px dashed rgba(148,163,184,0.3)', background: 'none', color: '#94A3B8', fontSize: '13px', cursor: 'pointer', width: '100%', marginTop: '4px' }}>
                <PlusIcon size={14} style={{ display: 'inline', marginRight: '4px' }} />Rota Ekle
              </button>
            </div>
            <div className="modal-footer">
              <button onClick={() => setIsEditBomModalOpen(false)} className="btn-cancel">İptal</button>
              <button onClick={handleUpdateBom} className="btn-save" disabled={isLoading || !editBomForm.productName}>
                {isLoading ? <LoaderIcon size={16} className="animate-spin" /> : 'Güncelle'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Workstation Modal ── */}
      {isEditWsModalOpen && editWsForm && (
        <div className="modal-overlay" onClick={() => setIsEditWsModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h2>İş İstasyonu Düzenle</h2>
              <button onClick={() => setIsEditWsModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>İstasyon Adı *</label>
                <input type="text" value={editWsForm.name} onChange={e => setEditWsForm(p => ({ ...p, name: e.target.value }))}
                  className="form-input" />
              </div>
              <div className="form-group">
                <label>Açıklama</label>
                <input type="text" value={editWsForm.description} onChange={e => setEditWsForm(p => ({ ...p, description: e.target.value }))}
                  className="form-input" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Günlük Kapasite (dk) *</label>
                  <input type="number" min="1" value={editWsForm.dailyCapacity} onChange={e => setEditWsForm(p => ({ ...p, dailyCapacity: e.target.value }))}
                    className="form-input" />
                </div>
                <div className="form-group">
                  <label>Saatlik Ücret (₺) *</label>
                  <input type="number" min="0" step="0.01" value={editWsForm.hourlyRate} onChange={e => setEditWsForm(p => ({ ...p, hourlyRate: e.target.value }))}
                    className="form-input" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setIsEditWsModalOpen(false)} className="btn-cancel">İptal</button>
              <button onClick={handleUpdateWorkstation} className="btn-save" disabled={isLoading || !editWsForm.name || !editWsForm.dailyCapacity || !editWsForm.hourlyRate}>
                {isLoading ? <LoaderIcon size={16} className="animate-spin" /> : 'Güncelle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductionPage;
