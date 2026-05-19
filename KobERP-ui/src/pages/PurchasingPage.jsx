import { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBagIcon,
  PlusIcon,
  XIcon,
  SearchIcon,
  FilterIcon,
  BuildingIcon,
  ClipboardIcon,
  FileTextIcon,
  TruckIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  HashIcon,
  Trash2Icon,
  LoaderIcon,
  PencilIcon,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const orderStatusStyle = {
  'Beklemede':     { bg: 'bg-[#422006]', text: 'text-[#fbbf24]' },
  'Onaylandı':     { bg: 'bg-[#0c4a6e]', text: 'text-[#38bdf8]' },
  'Teslim Edildi': { bg: 'bg-[#064e3b]', text: 'text-[#34d399]' },
  'İptal':         { bg: 'bg-[#450a0a]', text: 'text-[#f87171]' },
};

const reqStatusStyle = {
  'Taslak':        { bg: 'bg-[#1e293b]', text: 'text-[#94a3b8]' },
  'Onay Bekliyor': { bg: 'bg-[#422006]', text: 'text-[#fbbf24]' },
  'Onaylandı':     { bg: 'bg-[#064e3b]', text: 'text-[#34d399]' },
  'Reddedildi':    { bg: 'bg-[#450a0a]', text: 'text-[#f87171]' },
};

const invoiceStatusStyle = {
  'Eşleşti':  { bg: 'bg-[#064e3b]', text: 'text-[#34d399]' },
  'Fark Var': { bg: 'bg-[#450a0a]', text: 'text-[#f87171]' },
  'Bekliyor': { bg: 'bg-[#422006]', text: 'text-[#fbbf24]' },
};

const Badge = ({ label, styleMap }) => {
  const s = styleMap[label] || { bg: 'bg-[#1e293b]', text: 'text-[#94a3b8]' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}>
      {label}
    </span>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

const PurchasingPage = () => {
  const { accessToken, user } = useAuth();
  const { theme } = useTheme();
  const isLight = theme === 'light' || (theme === 'system' && !window.matchMedia('(prefers-color-scheme: dark)').matches);
  const L = isLight;
  const API_BASE = import.meta.env.VITE_API_PURCHASING_URL || 'http://localhost:8087/api';
  const STOCK_API_BASE = import.meta.env.VITE_API_STOCK_URL || 'http://localhost:8000/api';

  const canApprove = user?.roles?.some(r => ['ERP_ADMIN', 'SATIN_ALMA_YONETICISI'].includes(r));

  const [activeTab, setActiveTab] = useState('orders');
  const [successMessage, setSuccessMessage] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('Tümü');
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Suppliers state
  const [suppliers, setSuppliers] = useState([]);
  const [supplierSearch, setSupplierSearch] = useState('');

  // Requests state
  const [requests, setRequests] = useState([]);
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState('Tümü');
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Invoices state
  const [invoices, setInvoices] = useState([]);

  // Modals
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [isNewReqModalOpen, setIsNewReqModalOpen] = useState(false);
  const [isNewSupplierModalOpen, setIsNewSupplierModalOpen] = useState(false);
  const [isNewInvoiceModalOpen, setIsNewInvoiceModalOpen] = useState(false);
  const [isEditOrderModalOpen, setIsEditOrderModalOpen] = useState(false);
  const [editOrderForm, setEditOrderForm] = useState({ id: null, poNo: '', supplierId: '', expectedDelivery: '', totalAmount: '', status: '', note: '' });

  const [newOrderForm, setNewOrderForm] = useState({ poNo: '', supplierId: '', expectedDelivery: '', totalAmount: '', note: '', sourceReqNo: '' });
  const [newReqForm, setNewReqForm] = useState({ reqNo: '', requestedBy: '', department: '', note: '', items: [{ stockCode: '', name: '', quantity: '', unit: 'Adet' }] });
  const [newSupplierForm, setNewSupplierForm] = useState({ code: '', name: '', sector: '', contact: '', phone: '', email: '', city: '', isActive: true });
  const [newInvoiceForm, setNewInvoiceForm] = useState({ invoiceNo: '', poNo: '', supplierId: '', supplierName: '', date: '', invoiceAmount: '' });
  const [showInlineSupplier, setShowInlineSupplier] = useState(false);
  const [inlineSupplierForm, setInlineSupplierForm] = useState({ code: '', name: '', sector: '', contact: '', phone: '', email: '', city: '' });

  const showSuccess = (msg) => { setSuccessMessage(msg); setTimeout(() => setSuccessMessage(null), 3000); };
  const showError = (msg) => { setError(msg); setTimeout(() => setError(null), 5000); };

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  // ─── Fetch Functions ────────────────────────────────────────────────────────

  const fetchOrders = useCallback(async () => {
    if (!accessToken) return;
    try {
      const params = new URLSearchParams();
      if (orderSearch) params.append('search', orderSearch);
      if (orderStatusFilter !== 'Tümü') params.append('status', orderStatusFilter);
      const url = `${API_BASE}/purchase-orders${params.toString() ? '?' + params : ''}`;
      const res = await fetch(url, { headers: authHeaders() });
      if (!res.ok) throw new Error('Siparişler yüklenemedi');
      const data = await res.json();
      setOrders(data || []);
    } catch (err) {
      console.error('Fetch orders error:', err);
      showError(err.message);
    }
  }, [accessToken, API_BASE, authHeaders, orderSearch, orderStatusFilter]);

  const fetchSuppliers = useCallback(async () => {
    if (!accessToken) return;
    try {
      const params = new URLSearchParams();
      if (supplierSearch) params.append('search', supplierSearch);
      const url = `${API_BASE}/suppliers${params.toString() ? '?' + params : ''}`;
      const res = await fetch(url, { headers: authHeaders() });
      if (!res.ok) throw new Error('Tedarikçiler yüklenemedi');
      const data = await res.json();
      setSuppliers(data || []);
    } catch (err) {
      console.error('Fetch suppliers error:', err);
      showError(err.message);
    }
  }, [accessToken, API_BASE, authHeaders, supplierSearch]);

  const fetchRequests = useCallback(async () => {
    if (!accessToken) return;
    try {
      const params = new URLSearchParams();
      if (reqSearch) params.append('search', reqSearch);
      if (reqStatusFilter !== 'Tümü') params.append('status', reqStatusFilter);
      const url = `${API_BASE}/purchase-requests${params.toString() ? '?' + params : ''}`;
      const res = await fetch(url, { headers: authHeaders() });
      if (!res.ok) throw new Error('Talepler yüklenemedi');
      const data = await res.json();
      setRequests(data || []);
    } catch (err) {
      console.error('Fetch requests error:', err);
      showError(err.message);
    }
  }, [accessToken, API_BASE, authHeaders, reqSearch, reqStatusFilter]);

  const fetchInvoices = useCallback(async () => {
    if (!accessToken) return;
    try {
      const url = `${API_BASE}/purchase-invoices`;
      const res = await fetch(url, { headers: authHeaders() });
      if (!res.ok) throw new Error('Faturalar yüklenemedi');
      const data = await res.json();
      setInvoices(data || []);
    } catch (err) {
      console.error('Fetch invoices error:', err);
      showError(err.message);
    }
  }, [accessToken, API_BASE, authHeaders]);

  // ─── Initial Load ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (!accessToken) return;
    setIsLoading(true);
    Promise.all([fetchOrders(), fetchSuppliers(), fetchRequests(), fetchInvoices()])
      .finally(() => setIsLoading(false));
  }, [accessToken]);

  // Re-fetch when search/filter changes
  useEffect(() => { if (accessToken) fetchOrders(); }, [orderSearch, orderStatusFilter]);
  useEffect(() => { if (accessToken) fetchSuppliers(); }, [supplierSearch]);
  useEffect(() => { if (accessToken) fetchRequests(); }, [reqSearch, reqStatusFilter]);

  // ─── Create Handlers ───────────────────────────────────────────────────────

  const handleNewOrder = async (e) => {
    e.preventDefault();
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const supplier = suppliers.find(s => s.id === parseInt(newOrderForm.supplierId));
      const body = {
        poNo: newOrderForm.poNo,
        supplierId: parseInt(newOrderForm.supplierId),
        supplierName: supplier?.name || '',
        supplierCode: supplier?.code || '',
        orderDate: new Date().toISOString().split('T')[0],
        expectedDelivery: newOrderForm.expectedDelivery,
        totalAmount: newOrderForm.totalAmount ? parseFloat(newOrderForm.totalAmount) : 0,
        currency: 'TRY',
        status: 'Beklemede',
        note: newOrderForm.note,
        sourceReqNo: newOrderForm.sourceReqNo || null,
        items: [],
      };
      const res = await fetch(`${API_BASE}/purchase-orders`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Sipariş oluşturulamadı');
      showSuccess('Sipariş oluşturuldu');
      setIsNewOrderModalOpen(false);
      setNewOrderForm({ poNo: '', supplierId: '', expectedDelivery: '', totalAmount: '', note: '', sourceReqNo: '' });
      setShowInlineSupplier(false);
      setInlineSupplierForm({ code: '', name: '', sector: '', contact: '', phone: '', email: '', city: '' });
      await fetchOrders();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const openEditOrderModal = (order) => {
    setEditOrderForm({
      id: order.id,
      poNo: order.poNo,
      supplierId: order.supplierId ? String(order.supplierId) : '',
      expectedDelivery: order.expectedDelivery || '',
      totalAmount: order.totalAmount || '',
      status: order.status || 'Beklemede',
      note: order.note || '',
    });
    setIsEditOrderModalOpen(true);
  };

  const handleEditOrder = async (e) => {
    e.preventDefault();
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const supplier = suppliers.find(s => s.id === parseInt(editOrderForm.supplierId));
      const body = {
        poNo: editOrderForm.poNo,
        supplierId: parseInt(editOrderForm.supplierId),
        supplierName: supplier?.name || '',
        supplierCode: supplier?.code || '',
        expectedDelivery: editOrderForm.expectedDelivery,
        totalAmount: editOrderForm.totalAmount ? parseFloat(editOrderForm.totalAmount) : 0,
        currency: 'TRY',
        status: editOrderForm.status,
        note: editOrderForm.note,
        items: [],
      };
      const res = await fetch(`${API_BASE}/purchase-orders/${editOrderForm.id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Sipariş güncellenemedi');
      showSuccess('Sipariş güncellendi');
      setIsEditOrderModalOpen(false);
      if (selectedOrder?.id === editOrderForm.id) setSelectedOrder(null);
      await fetchOrders();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewRequest = async (e) => {
    e.preventDefault();
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const body = {
        reqNo: newReqForm.reqNo,
        requestedBy: newReqForm.requestedBy,
        department: newReqForm.department,
        note: newReqForm.note,
        items: newReqForm.items.filter(i => i.name.trim()).map(i => ({ stockCode: i.stockCode, name: i.name, quantity: parseInt(i.quantity) || 1, unit: i.unit })),
      };
      const res = await fetch(`${API_BASE}/purchase-requests`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Talep oluşturulamadı');
      showSuccess('Talep oluşturuldu');
      setIsNewReqModalOpen(false);
      setNewReqForm({ reqNo: '', requestedBy: '', department: '', note: '', items: [{ stockCode: '', name: '', quantity: '', unit: 'Adet' }] });
      await fetchRequests();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewSupplier = async (e) => {
    e.preventDefault();
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/suppliers`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(newSupplierForm) });
      if (!res.ok) throw new Error('Tedarikçi oluşturulamadı');
      showSuccess('Tedarikçi oluşturuldu');
      setIsNewSupplierModalOpen(false);
      setNewSupplierForm({ code: '', name: '', sector: '', contact: '', phone: '', email: '', city: '', isActive: true });
      await fetchSuppliers();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInlineSupplier = async () => {
    if (!inlineSupplierForm.code.trim() || !inlineSupplierForm.name.trim()) {
      showError('Tedarikçi kodu ve firma adı zorunludur');
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/suppliers`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ ...inlineSupplierForm, isActive: true }) });
      if (!res.ok) throw new Error('Tedarikçi oluşturulamadı');
      const created = await res.json();
      showSuccess('Tedarikçi oluşturuldu ve seçildi');
      await fetchSuppliers();
      setNewOrderForm(p => ({ ...p, supplierId: String(created.id) }));
      setInlineSupplierForm({ code: '', name: '', sector: '', contact: '', phone: '', email: '', city: '' });
      setShowInlineSupplier(false);
    } catch (err) { showError(err.message); }
    finally { setIsLoading(false); }
  };

  const handleNewInvoice = async (e) => {
    e.preventDefault();
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const supplier = suppliers.find(s => s.id === parseInt(newInvoiceForm.supplierId));
      const body = {
        invoiceNo: newInvoiceForm.invoiceNo,
        poNo: newInvoiceForm.poNo,
        supplierId: newInvoiceForm.supplierId ? parseInt(newInvoiceForm.supplierId) : null,
        supplierName: supplier?.name || newInvoiceForm.supplierName,
        date: newInvoiceForm.date,
        invoiceAmount: parseFloat(newInvoiceForm.invoiceAmount),
      };
      const res = await fetch(`${API_BASE}/purchase-invoices`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Fatura oluşturulamadı');
      const invoiceData = await res.json();
      showSuccess('Fatura oluşturuldu');
      setIsNewInvoiceModalOpen(false);
      setNewInvoiceForm({ invoiceNo: '', poNo: '', supplierId: '', supplierName: '', date: '', invoiceAmount: '' });

      // Bağlantılı PO varsa stok güncelle (eşleşme durumundan bağımsız)
      if (invoiceData.poNo) {
        const po = orders.find(o => o.poNo === invoiceData.poNo);
        if (po?.sourceReqNo) {
          const req = requests.find(r => r.reqNo === po.sourceReqNo);
          if (req?.items?.length > 0) {
            try {
              const stockRes = await fetch(`${STOCK_API_BASE}/stock-items`, { headers: authHeaders() });
              if (stockRes.ok) {
                const allStock = await stockRes.json();
                const missed = [];
                await Promise.all(req.items.map(async item => {
                  let stockItem = allStock.find(s => s.stockCode === item.stockCode);
                  if (!stockItem) {
                    // Stok bulunamadı — otomatik oluştur
                    try {
                      const createRes = await fetch(`${STOCK_API_BASE}/stock-items`, {
                        method: 'POST',
                        headers: authHeaders(),
                        body: JSON.stringify({
                          stockCode: item.stockCode,
                          name: item.name || item.stockCode,
                          quantity: 0,
                          unit: item.unit || 'Adet',
                          unitPrice: 0,
                          type: 'Hammadde',
                          supplier: '',
                          minStockLevel: 0,
                          maxStockLevel: 0,
                          barcode: null,
                          description: 'Satın alma işleminden otomatik oluşturuldu — düzenleme gerekli',
                          location: null,
                          productType: 'DIGER',
                          isActive: true,
                        }),
                      });
                      if (createRes.ok) {
                        stockItem = await createRes.json();
                        // localStorage'a kaydet (stok sayfasında uyarı gösterilecek)
                        try {
                          const existing = JSON.parse(localStorage.getItem('koberp_auto_created_stocks') || '[]');
                          if (!existing.some(e => e.stockCode === item.stockCode)) {
                            existing.push({ stockCode: item.stockCode, name: item.name || item.stockCode, createdAt: new Date().toISOString(), invoiceNo: invoiceData.invoiceNo });
                            localStorage.setItem('koberp_auto_created_stocks', JSON.stringify(existing));
                          }
                        } catch { /* ignore */ }
                        missed.push(item.stockCode);
                      }
                    } catch { /* ignore */ }
                  }
                  if (stockItem) {
                    await fetch(`${STOCK_API_BASE}/stock-items/${stockItem.id}/increase`, {
                      method: 'PATCH',
                      headers: authHeaders(),
                      body: JSON.stringify({ quantity: item.quantity, documentNo: invoiceData.invoiceNo, description: 'Satın alma girişi — ' + req.reqNo }),
                    });
                  }
                }));
                if (missed.length > 0) showSuccess(`Stoklar güncellendi. Otomatik oluşturulan kalemler (düzenleme gerekli): ${missed.join(', ')}`);
                else showSuccess('Stoklar güncellendi');
              }
            } catch (stockErr) { showError('Stok güncellenirken hata: ' + stockErr.message); }
          }
        }
      }

      await Promise.all([fetchOrders(), fetchRequests(), fetchInvoices()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Delete Handlers ───────────────────────────────────────────────────────

  const handleDeleteOrder = async (id) => {
    if (!window.confirm('Bu siparişi silmek istediğinize emin misiniz?')) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/purchase-orders/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Sipariş silinemedi');
      showSuccess('Sipariş silindi');
      if (selectedOrder?.id === id) setSelectedOrder(null);
      await fetchOrders();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRequest = async (id) => {
    if (!window.confirm('Bu talebi silmek istediğinize emin misiniz?')) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/purchase-requests/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Talep silinemedi');
      showSuccess('Talep silindi');
      if (selectedRequest?.id === id) setSelectedRequest(null);
      await fetchRequests();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendForApproval = async (id) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/purchase-requests/${id}/status`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status: 'Onay Bekliyor' }),
      });
      if (!res.ok) throw new Error('Durum güncellenemedi');
      const updated = await res.json();
      showSuccess('Talep onaya gönderildi');
      setSelectedRequest(updated);
      await fetchRequests();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveRequest = async (id) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/purchase-requests/${id}/status`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ status: 'Onaylandı' }),
      });
      if (!res.ok) throw new Error('Talep onaylanamadı');
      const updated = await res.json();
      showSuccess('Talep onaylandı');
      setSelectedRequest(updated);
      await fetchRequests();
    } catch (err) { showError(err.message); }
    finally { setIsLoading(false); }
  };

  const handleRejectRequest = async (id) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/purchase-requests/${id}/status`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ status: 'Reddedildi' }),
      });
      if (!res.ok) throw new Error('Talep reddedilemedi');
      const updated = await res.json();
      showSuccess('Talep reddedildi');
      setSelectedRequest(updated);
      await fetchRequests();
    } catch (err) { showError(err.message); }
    finally { setIsLoading(false); }
  };

  const handleDeleteSupplier = async (id) => {
    if (!window.confirm('Bu tedarikçiyi silmek istediğinize emin misiniz?')) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/suppliers/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Tedarikçi silinemedi');
      showSuccess('Tedarikçi silindi');
      await fetchSuppliers();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteInvoice = async (id) => {
    if (!window.confirm('Bu faturayı silmek istediğinize emin misiniz?')) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/purchase-invoices/${id}`, { method: 'DELETE', headers: authHeaders() });
      if (!res.ok) throw new Error('Fatura silinemedi');
      showSuccess('Fatura silindi');
      await fetchInvoices();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Client-side Filters ───────────────────────────────────────────────────

  const filteredOrders = orders.filter(o =>
    (orderStatusFilter === 'Tümü' || o.status === orderStatusFilter) &&
    ((o.poNo || '').toLowerCase().includes(orderSearch.toLowerCase()) || (o.supplierName || '').toLowerCase().includes(orderSearch.toLowerCase()))
  );

  const filteredRequests = requests.filter(r =>
    (reqStatusFilter === 'Tümü' || r.status === reqStatusFilter) &&
    ((r.reqNo || '').toLowerCase().includes(reqSearch.toLowerCase()) || (r.requestedBy || '').toLowerCase().includes(reqSearch.toLowerCase()) || (r.department || '').toLowerCase().includes(reqSearch.toLowerCase()))
  );

  const filteredSuppliers = suppliers.filter(s =>
    (s.name || '').toLowerCase().includes(supplierSearch.toLowerCase()) ||
    (s.code || '').toLowerCase().includes(supplierSearch.toLowerCase()) ||
    (s.sector || '').toLowerCase().includes(supplierSearch.toLowerCase())
  );

  const tabs = [
    { key: 'requests',  label: 'Satın Alma Talepleri', icon: ClipboardIcon },
    { key: 'orders',    label: 'Siparişler',          icon: TruckIcon     },
    { key: 'invoices',  label: 'Fatura Eşleştirme',    icon: FileTextIcon  },
    { key: 'suppliers', label: 'Tedarikçiler',         icon: BuildingIcon  },
  ];

  const nextStockCode = () => {
    const allCodes = requests.flatMap(r => (r.items || []).map(i => i.stockCode || ''));
    const nums = allCodes.map(c => { const m = c.match(/^STK-(\d+)$/i); return m ? parseInt(m[1]) : 0; });
    const max = nums.length ? Math.max(...nums) : 0;
    return `STK-${String(max + 1).padStart(3, '0')}`;
  };

  const nextReqNo = () => {
    const year = new Date().getFullYear();
    const nums = requests.map(r => { const m = (r.reqNo || '').match(/^TR-\d{4}-(\d+)$/i); return m ? parseInt(m[1]) : 0; });
    const max = nums.length ? Math.max(...nums) : 0;
    return `TR-${year}-${String(max + 1).padStart(4, '0')}`;
  };

  const nextPoNo = () => {
    const year = new Date().getFullYear();
    const nums = orders.map(o => { const m = (o.poNo || '').match(/^PO-\d{4}-(\d+)$/i); return m ? parseInt(m[1]) : 0; });
    const max = nums.length ? Math.max(...nums) : 0;
    return `PO-${year}-${String(max + 1).padStart(4, '0')}`;
  };

  const nextSupplierCode = () => {
    const nums = suppliers.map(s => { const m = (s.code || '').match(/^SUP-(\d+)$/i); return m ? parseInt(m[1]) : 0; });
    const max = nums.length ? Math.max(...nums) : 0;
    return `SUP-${String(max + 1).padStart(3, '0')}`;
  };

  const nextInvoiceNo = () => {
    const year = new Date().getFullYear();
    const nums = invoices.map(i => { const m = (i.invoiceNo || '').match(/^FAT-\d{4}-(\d+)$/i); return m ? parseInt(m[1]) : 0; });
    const max = nums.length ? Math.max(...nums) : 0;
    return `FAT-${year}-${String(max + 1).padStart(4, '0')}`;
  };

  const totalOrdersValue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const pendingOrders = orders.filter(o => o.status === 'Beklemede').length;
  const activeSuppliers = suppliers.filter(s => s.isActive).length;
  const pendingInvoices = invoices.filter(i => i.status !== 'Eşleşti').length;

  return (
    <div className="dashboard-root">
      <Sidebar />

      <div className="stock-container">
        {/* ── Header ── */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon">
                <ShoppingBagIcon size={28} />
              </div>
              <div>
                <h1 className="stock-title">Satın Alma</h1>
                <p className="stock-subtitle">
                  {isLoading ? <LoaderIcon size={14} className="inline animate-spin" /> : `${pendingOrders} bekleyen sipariş`} &bull; Toplam: ₺{totalOrdersValue.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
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
            { label: 'Toplam Sipariş',  value: orders.length,   color: '#5EEAD4', bg: 'rgba(94,234,212,0.1)'  },
            { label: 'Bekleyen Sipariş', value: pendingOrders,   color: '#FBBF24', bg: 'rgba(251,191,36,0.1)'  },
            { label: 'Aktif Tedarikçi',  value: activeSuppliers, color: '#34D399', bg: 'rgba(52,211,153,0.1)'  },
            { label: 'Açık Fatura',      value: pendingInvoices, color: '#F87171', bg: 'rgba(248,113,113,0.1)' },
          ].map(c => (
            <div key={c.label} style={{ background: c.bg, borderRadius: '12px', padding: '16px 24px', flex: '1', minWidth: '120px', border: '1px solid rgba(148,163,184,0.15)' }}>
              <div style={{ fontSize: '12px', color: L ? '#64748B' : '#94A3B8', marginBottom: '6px' }}>{c.label}</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div style={{ padding: '0 24px' }}>
          <div style={{ display: 'flex', gap: '4px', borderBottom: `2px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.15)'}`, marginBottom: '24px' }}>
            {tabs.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setActiveTab(key)} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer',
                fontWeight: activeTab === key ? '600' : '400',
                color: activeTab === key ? '#14B8A6' : (L ? '#64748B' : '#94A3B8'),
                borderBottom: activeTab === key ? '2px solid #14B8A6' : '2px solid transparent',
                marginBottom: '-2px', fontSize: '14px', transition: 'all .15s',
              }}>
                <Icon size={16} />{label}
              </button>
            ))}
          </div>
        </div>

        <main className="stock-main">

          {/* ══════════════ TAB 1: SİPARİŞLER ══════════════ */}
          {activeTab === 'orders' && (
            <>
              <div className="stock-toolbar">
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="stock-search" style={{ minWidth: '260px' }}>
                    <SearchIcon size={20} className="stock-search__icon" />
                    <input type="text" placeholder="PO no veya tedarikçi ara..." value={orderSearch} onChange={e => setOrderSearch(e.target.value)} className="stock-search__input" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FilterIcon size={16} style={{ color: '#94A3B8' }} />
                    {['Tümü', 'Beklemede', 'Onaylandı', 'Teslim Edildi', 'İptal'].map(f => (
                      <button key={f} onClick={() => setOrderStatusFilter(f)} style={{
                        padding: '5px 12px', borderRadius: '20px', fontSize: '13px', border: '1px solid',
                        cursor: 'pointer', fontWeight: orderStatusFilter === f ? '600' : '400',
                        background: orderStatusFilter === f ? '#14B8A6' : (L ? 'rgba(15,23,42,0.06)' : 'rgba(31,41,55,0.6)'),
                        color: orderStatusFilter === f ? '#0F172A' : (L ? '#334155' : '#CBD5E1'),
                        borderColor: orderStatusFilter === f ? '#14B8A6' : (L ? 'rgba(15,23,42,0.15)' : 'rgba(148,163,184,0.2)'), transition: 'all .15s',
                      }}>{f}</button>
                    ))}
                  </div>
                </div>
                <button onClick={() => { setNewOrderForm(p => ({ ...p, poNo: nextPoNo() })); setShowInlineSupplier(false); setInlineSupplierForm({ code: '', name: '', sector: '', contact: '', phone: '', email: '', city: '' }); setIsNewOrderModalOpen(true); }} className="btn-add-stock" disabled={isLoading}>
                  <PlusIcon size={20} /><span>Yeni Sipariş</span>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: selectedOrder ? '1fr 1fr' : '1fr', gap: '20px' }}>
                <div className="stock-table-container">
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>PO No</th>
                        <th>Tedarikçi</th>
                        <th>Sipariş Tarihi</th>
                        <th>Beklenen Teslim</th>
                        <th>Tutar</th>
                        <th>Durum</th>
                        <th>İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.length === 0 ? (
                        <tr><td colSpan="7" className="stock-table__empty">{isLoading ? 'Yükleniyor...' : 'Sipariş bulunamadı'}</td></tr>
                      ) : filteredOrders.map(o => (
                        <tr key={o.id}
                          onClick={() => setSelectedOrder(selectedOrder?.id === o.id ? null : o)}
                          style={{ cursor: 'pointer', background: selectedOrder?.id === o.id ? 'rgba(94,234,212,0.08)' : 'inherit' }}>
                          <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{o.poNo}</span></td>
                          <td style={{ fontWeight: '500' }}>{o.supplierName}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>{o.orderDate}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>{o.expectedDelivery}</td>
                          <td style={{ fontWeight: '600' }}>₺{(o.totalAmount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                          <td><Badge label={o.status} styleMap={orderStatusStyle} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', justifyContent: 'center' }}>
                              <span style={{ color: '#5EEAD4', fontSize: '12px', cursor: 'pointer' }}>Detay ▶</span>
                              <button
                                onClick={(e) => { e.stopPropagation(); openEditOrderModal(o); }}
                                title="Düzenle"
                                disabled={isLoading}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: '2px' }}
                              >
                                <PencilIcon size={15} />
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDeleteOrder(o.id); }}
                                title="Sil"
                                disabled={isLoading}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F87171', padding: '2px' }}
                              >
                                <Trash2Icon size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {selectedOrder && (
                  <div style={{ background: L ? '#FFFFFF' : 'rgba(31,41,55,0.8)', borderRadius: '12px', border: `1px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.15)'}`, overflow: 'hidden', alignSelf: 'start' }}>
                    <div style={{ padding: '16px 20px', borderBottom: `1px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.15)'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(94,234,212,0.08)' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '15px', color: '#5EEAD4' }}>{selectedOrder.poNo}</div>
                        <div style={{ fontSize: '13px', color: '#94A3B8' }}>{selectedOrder.supplierName}</div>
                      </div>
                      <button onClick={() => setSelectedOrder(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={18} /></button>
                    </div>
                    <div style={{ padding: '12px 20px', borderBottom: `1px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.1)'}`, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
                      <div><span style={{ color: '#64748B' }}>Sipariş Tarihi: </span><span style={{ color: L ? '#0F172A' : '#E2E8F0' }}>{selectedOrder.orderDate || '—'}</span></div>
                      <div><span style={{ color: '#64748B' }}>Teslim Tarihi: </span><span style={{ color: L ? '#0F172A' : '#E2E8F0' }}>{selectedOrder.expectedDelivery || '—'}</span></div>
                      <div><span style={{ color: '#64748B' }}>Durum: </span><Badge label={selectedOrder.status} styleMap={orderStatusStyle} /></div>
                      <div><span style={{ color: '#64748B' }}>Tutar: </span><span style={{ color: '#5EEAD4', fontWeight: '600' }}>₺{(selectedOrder.totalAmount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span></div>
                      {selectedOrder.note && <div style={{ gridColumn: '1 / -1' }}><span style={{ color: '#64748B' }}>Not: </span><span style={{ color: L ? '#0F172A' : '#E2E8F0' }}>{selectedOrder.note}</span></div>}
                    </div>
                    {selectedOrder.items && selectedOrder.items.length > 0 ? (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                          <thead>
                            <tr style={{ background: 'rgba(15,23,42,0.8)' }}>
                              {['Stok Kodu', 'Ürün Adı', 'Miktar', 'Birim', 'Birim Fiyat', 'Toplam'].map(h => (
                                <th key={h} style={{ padding: '10px 16px', textAlign: h === 'Stok Kodu' || h === 'Ürün Adı' ? 'left' : 'right', fontWeight: '600', color: '#94A3B8', borderBottom: '1px solid rgba(148,163,184,0.15)' }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {selectedOrder.items.map((item, i) => (
                              <tr key={item.id || i} style={{ borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                                <td style={{ padding: '10px 16px', fontFamily: 'monospace', fontSize: '12px', color: L ? '#0D9488' : '#5EEAD4' }}>{item.stockCode}</td>
                                <td style={{ padding: '10px 16px', color: L ? '#0F172A' : '#E2E8F0' }}>{item.name}</td>
                                <td style={{ padding: '10px 16px', textAlign: 'right', color: L ? '#0F172A' : '#E2E8F0' }}>{item.quantity}</td>
                                <td style={{ padding: '10px 16px', textAlign: 'right', color: L ? '#334155' : '#CBD5E1' }}>{item.unit}</td>
                                <td style={{ padding: '10px 16px', textAlign: 'right', color: L ? '#0F172A' : '#E2E8F0' }}>₺{(item.unitPrice || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                                <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: '600', color: L ? '#0F172A' : '#F9FAFB' }}>₺{(item.total || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                              </tr>
                            ))}
                            <tr style={{ background: 'rgba(94,234,212,0.08)', fontWeight: '700' }}>
                              <td colSpan="5" style={{ padding: '10px 16px', textAlign: 'right', color: '#94A3B8' }}>Toplam Tutar</td>
                              <td style={{ padding: '10px 16px', textAlign: 'right', color: '#5EEAD4' }}>₺{(selectedOrder.totalAmount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div style={{ padding: '24px 20px', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>Bu siparişte henüz ürün eklenmemiş.</div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════════ TAB 2: TEDARİKÇİLER ══════════════ */}
          {activeTab === 'suppliers' && (
            <>
              <div className="stock-toolbar">
                <div className="stock-search" style={{ minWidth: '280px' }}>
                  <SearchIcon size={20} className="stock-search__icon" />
                  <input type="text" placeholder="Tedarikçi adı, kodu veya sektör..." value={supplierSearch} onChange={e => setSupplierSearch(e.target.value)} className="stock-search__input" />
                </div>
                <button className="btn-add-stock" onClick={() => setIsNewSupplierModalOpen(true)} disabled={isLoading}>
                  <PlusIcon size={20} /><span>Yeni Tedarikçi</span>
                </button>
              </div>

              {filteredSuppliers.length === 0 && !isLoading ? (
                <div style={{ padding: '40px', textAlign: 'center', color: '#64748B', background: L ? '#FFFFFF' : 'rgba(31,41,55,0.8)', borderRadius: '12px', border: `1px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.15)'}` }}>Tedarikçi bulunamadı</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                  {filteredSuppliers.map(s => (
                <div key={s.id} style={{ background: L ? '#FFFFFF' : 'rgba(31,41,55,0.8)', borderRadius: '12px', border: `1px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.15)'}`, overflow: 'hidden', transition: 'box-shadow .15s' }}
                      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(94,234,212,0.15)'}
                      onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
                      <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(148,163,184,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span style={{ fontFamily: 'monospace', fontWeight: '600', color: L ? '#0D9488' : '#5EEAD4', background: L ? 'rgba(13,148,136,0.1)' : 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '12px' }}>
                              <HashIcon size={10} style={{ display: 'inline', marginRight: '2px' }} />{s.code}
                            </span>
                            <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '11px', background: s.isActive ? 'rgba(52,211,153,0.15)' : 'rgba(148,163,184,0.1)', color: s.isActive ? '#34D399' : '#94A3B8', fontWeight: '600' }}>
                              {s.isActive ? 'Aktif' : 'Pasif'}
                            </span>
                          </div>
                          <div style={{ fontWeight: '700', fontSize: '15px', color: L ? '#0F172A' : '#F9FAFB' }}>{s.name}</div>
                          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '2px' }}>{s.sector}</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '12px', color: '#94A3B8' }}>Toplam Sipariş</div>
                            <div style={{ fontSize: '20px', fontWeight: '700', color: '#5EEAD4' }}>{s.totalOrders || 0}</div>
                          </div>
                          <button
                            onClick={() => handleDeleteSupplier(s.id)}
                            title="Sil"
                            disabled={isLoading}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F87171', padding: '2px' }}
                          >
                            <Trash2Icon size={15} />
                          </button>
                        </div>
                      </div>
                      <div style={{ padding: '12px 20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
                        <div><span style={{ color: '#64748B' }}>İletişim: </span>{s.contact}</div>
                        <div><span style={{ color: '#64748B' }}>Şehir: </span>{s.city}</div>
                        <div><span style={{ color: '#64748B' }}>Telefon: </span>{s.phone}</div>
                        <div><span style={{ color: '#64748B' }}>Toplam Harcama: </span><strong style={{ color: '#F9FAFB' }}>₺{(s.totalSpent || 0).toLocaleString('tr-TR')}</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ══════════════ TAB 3: SATIN ALMA TALEPLERİ ══════════════ */}
          {activeTab === 'requests' && (
            <>
              <div className="stock-toolbar">
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="stock-search" style={{ minWidth: '260px' }}>
                    <SearchIcon size={20} className="stock-search__icon" />
                    <input type="text" placeholder="Talep no, kişi veya departman..." value={reqSearch} onChange={e => setReqSearch(e.target.value)} className="stock-search__input" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FilterIcon size={16} style={{ color: '#94A3B8' }} />
                    {['Tümü', 'Taslak', 'Onay Bekliyor', 'Onaylandı', 'Reddedildi'].map(f => (
                      <button key={f} onClick={() => setReqStatusFilter(f)} style={{
                        padding: '5px 12px', borderRadius: '20px', fontSize: '13px', border: '1px solid',
                        cursor: 'pointer', fontWeight: reqStatusFilter === f ? '600' : '400',
                        background: reqStatusFilter === f ? '#14B8A6' : (L ? 'rgba(15,23,42,0.06)' : 'rgba(31,41,55,0.6)'),
                        color: reqStatusFilter === f ? '#0F172A' : (L ? '#334155' : '#CBD5E1'),
                        borderColor: reqStatusFilter === f ? '#14B8A6' : (L ? 'rgba(15,23,42,0.15)' : 'rgba(148,163,184,0.2)'), transition: 'all .15s',
                      }}>{f}</button>
                    ))}
                  </div>
                </div>
                <button onClick={() => { const rn = nextReqNo(); const sc = nextStockCode(); const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' '); setNewReqForm({ reqNo: rn, requestedBy: fullName, department: '', note: '', items: [{ stockCode: sc, name: '', quantity: '', unit: 'Adet' }] }); setIsNewReqModalOpen(true); }} className="btn-add-stock" disabled={isLoading}>
                  <PlusIcon size={20} /><span>Yeni Talep</span>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: selectedRequest ? '1fr 1fr' : '1fr', gap: '20px' }}>
                <div className="stock-table-container">
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>Talep No</th>
                        <th>Talep Eden</th>
                        <th>Departman</th>
                        <th>Tarih</th>
                        <th>Kalem Sayısı</th>
                        <th>Durum</th>
                        <th>İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRequests.length === 0 ? (
                        <tr><td colSpan="7" className="stock-table__empty">{isLoading ? 'Yükleniyor...' : 'Talep bulunamadı'}</td></tr>
                      ) : filteredRequests.map(r => (
                        <tr key={r.id}
                          onClick={() => setSelectedRequest(selectedRequest?.id === r.id ? null : r)}
                          style={{ cursor: 'pointer', background: selectedRequest?.id === r.id ? 'rgba(94,234,212,0.08)' : 'inherit' }}>
                          <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{r.reqNo}</span></td>
                          <td style={{ fontWeight: '500' }}>{r.requestedBy}</td>
                          <td>{r.department}</td>
                          <td style={{ fontSize: '13px', color: '#94A3B8' }}>{r.date}</td>
                          <td style={{ textAlign: 'center' }}>{r.items ? r.items.length : 0}</td>
                          <td><Badge label={r.status} styleMap={reqStatusStyle} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', justifyContent: 'center' }}>
                              {r.items && r.items.length > 0 && <span style={{ color: '#5EEAD4', fontSize: '12px', cursor: 'pointer' }}>Detay ▶</span>}
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDeleteRequest(r.id); }}
                                title="Sil"
                                disabled={isLoading}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F87171', padding: '2px' }}
                              >
                                <Trash2Icon size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {selectedRequest && (
                  <div style={{ background: L ? '#FFFFFF' : 'rgba(31,41,55,0.8)', borderRadius: '12px', border: `1px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.15)'}`, overflow: 'hidden', alignSelf: 'start' }}>
                    <div style={{ padding: '16px 20px', borderBottom: `1px solid ${L ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.15)'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(94,234,212,0.08)' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '15px', color: L ? '#0D9488' : '#5EEAD4' }}>{selectedRequest.reqNo}</div>
                        <div style={{ fontSize: '13px', color: '#94A3B8' }}>{selectedRequest.requestedBy} — {selectedRequest.department}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Badge label={selectedRequest.status} styleMap={reqStatusStyle} />
                        <button onClick={() => setSelectedRequest(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}><XIcon size={18} /></button>
                      </div>
                    </div>
                    {selectedRequest.items && selectedRequest.items.length > 0 ? (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                          <thead>
                            <tr style={{ background: L ? 'rgba(15,23,42,0.06)' : 'rgba(15,23,42,0.8)' }}>
                              {['Stok Kodu', 'Ürün Adı', 'Miktar', 'Birim'].map(h => (
                                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: '#94A3B8', borderBottom: '1px solid rgba(148,163,184,0.15)' }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {selectedRequest.items.map((item, i) => (
                              <tr key={item.id || i} style={{ borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                                <td style={{ padding: '10px 16px', fontFamily: 'monospace', fontSize: '12px', color: L ? '#0D9488' : '#5EEAD4' }}>{item.stockCode}</td>
                                <td style={{ padding: '10px 16px', color: L ? '#0F172A' : '#E2E8F0' }}>{item.name}</td>
                                <td style={{ padding: '10px 16px', color: L ? '#0F172A' : '#E2E8F0' }}>{item.quantity}</td>
                                <td style={{ padding: '10px 16px', color: L ? '#334155' : '#CBD5E1' }}>{item.unit}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p style={{ padding: '20px', color: '#64748B', textAlign: 'center', fontSize: '14px' }}>Kalem henüz eklenmemiş</p>
                    )}
                    {selectedRequest.note && (
                      <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(148,163,184,0.1)', fontSize: '13px', color: '#94A3B8' }}>
                        <span style={{ fontWeight: '600' }}>Not: </span>{selectedRequest.note}
                      </div>
                    )}
                    {selectedRequest.status === 'Taslak' && (
                      <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(148,163,184,0.1)', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleSendForApproval(selectedRequest.id)}
                          disabled={isLoading}
                          style={{ background: 'linear-gradient(135deg,#0D9488,#0F766E)', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 18px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', opacity: isLoading ? 0.6 : 1 }}
                        >
                          {isLoading ? 'Gönderiliyor...' : '✓ Onaya Gönder'}
                        </button>
                      </div>
                    )}
                    {selectedRequest.status === 'Onay Bekliyor' && canApprove && (
                      <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(148,163,184,0.1)', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleRejectRequest(selectedRequest.id)}
                          disabled={isLoading}
                          style={{ background: 'rgba(248,113,113,0.15)', color: '#F87171', border: '1px solid #F87171', borderRadius: '8px', padding: '8px 18px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', opacity: isLoading ? 0.6 : 1 }}
                        >
                          ✕ Reddet
                        </button>
                        <button
                          onClick={() => handleApproveRequest(selectedRequest.id)}
                          disabled={isLoading}
                          style={{ background: 'linear-gradient(135deg,#0D9488,#0F766E)', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 18px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', opacity: isLoading ? 0.6 : 1 }}
                        >
                          {isLoading ? 'Onaylandı...' : '✓ Onayla'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════════ TAB 4: FATURA EŞLEŞTİRME ══════════════ */}
          {activeTab === 'invoices' && (
            <>
              <div className="stock-toolbar">
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#F9FAFB' }}>Fatura / PO Eşleştirme</h2>
                <button className="btn-add-stock" onClick={() => { setNewInvoiceForm(p => ({ ...p, invoiceNo: nextInvoiceNo() })); setIsNewInvoiceModalOpen(true); }} disabled={isLoading}>
                  <PlusIcon size={20} /><span>Fatura Yükle</span>
                </button>
              </div>

              {/* Invoice status summary */}
              <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {[
                  { label: 'Toplam Fatura', value: invoices.length, color: '#5EEAD4', bg: 'rgba(94,234,212,0.1)' },
                  { label: 'Eşleşti',       value: invoices.filter(i => i.status === 'Eşleşti').length, color: '#34D399', bg: 'rgba(52,211,153,0.1)' },
                  { label: 'Fark Var',      value: invoices.filter(i => i.status === 'Fark Var').length, color: '#F87171', bg: 'rgba(248,113,113,0.1)' },
                  { label: 'Bekliyor',      value: invoices.filter(i => i.status === 'Bekliyor').length, color: '#FBBF24', bg: 'rgba(251,191,36,0.1)' },
                ].map(c => (
                  <div key={c.label} style={{ background: c.bg, borderRadius: '10px', padding: '14px 20px', flex: '1', minWidth: '130px', border: '1px solid rgba(148,163,184,0.1)' }}>
                    <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '4px' }}>{c.label}</div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: c.color }}>{c.value}</div>
                  </div>
                ))}
              </div>

              <div className="stock-table-container">
                <table className="stock-table">
                  <thead>
                    <tr>
                      <th>Fatura No</th>
                      <th>Bağlantılı PO</th>
                      <th>Tedarikçi</th>
                      <th>Fatura Tarihi</th>
                      <th>Fatura Tutarı</th>
                      <th>PO Tutarı</th>
                      <th>Fark</th>
                      <th>Durum</th>
                      <th>İşlem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.length === 0 ? (
                      <tr><td colSpan="9" className="stock-table__empty">{isLoading ? 'Yükleniyor...' : 'Fatura bulunamadı'}</td></tr>
                    ) : invoices.map(inv => (
                      <tr key={inv.id}>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: '600' }}>{inv.invoiceNo}</span>
                        </td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '12px' }}>{inv.poNo}</span>
                        </td>
                        <td style={{ fontWeight: '500' }}>{inv.supplierName}</td>
                        <td style={{ fontSize: '13px', color: '#94A3B8' }}>{inv.date}</td>
                        <td style={{ fontWeight: '600' }}>₺{(inv.invoiceAmount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                        <td>₺{(inv.poAmount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                        <td style={{ fontWeight: '700', color: (inv.diff || 0) === 0 ? '#34D399' : '#F87171' }}>
                          {(inv.diff || 0) === 0 ? '—' : `+₺${(inv.diff || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`}
                        </td>
                        <td><Badge label={inv.status} styleMap={invoiceStatusStyle} /></td>
                        <td>
                          <button
                            onClick={() => handleDeleteInvoice(inv.id)}
                            title="Sil"
                            disabled={isLoading}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F87171', padding: '2px' }}
                          >
                            <Trash2Icon size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ── Yeni Sipariş Modal ── */}
      {isNewOrderModalOpen && (
        <div className="modal-overlay" onClick={() => { setIsNewOrderModalOpen(false); setShowInlineSupplier(false); }}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Yeni Satın Alma Siparişi</h2>
              <button onClick={() => { setIsNewOrderModalOpen(false); setShowInlineSupplier(false); }} className="modal-close"><XIcon size={24} /></button>
            </div>
            <form onSubmit={handleNewOrder} className="modal-form">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-group">
                  <label className="form-label">Kaynak Talep (Opsiyonel)</label>
                  <select
                    value={newOrderForm.sourceReqNo}
                    onChange={e => {
                      const reqNo = e.target.value;
                      const req = requests.find(r => r.reqNo === reqNo);
                      if (req) {
                        const itemList = (req.items || []).map(i => `${i.stockCode} — ${i.name} x${i.quantity} ${i.unit}`).join('\n');
                        setNewOrderForm(p => ({ ...p, sourceReqNo: reqNo, note: itemList || p.note }));
                      } else {
                        setNewOrderForm(p => ({ ...p, sourceReqNo: '' }));
                      }
                    }}
                    className="form-input"
                  >
                    <option value="">Talep seçilmedi</option>
                    {requests.filter(r => r.status === 'Onaylandı' && !orders.some(o => o.sourceReqNo === r.reqNo)).map(r => (
                      <option key={r.id} value={r.reqNo}>{r.reqNo} — {r.requestedBy} ({r.department})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">PO No</label>
                  <input type="text" value={newOrderForm.poNo} readOnly className="form-input" style={{ fontFamily: 'monospace', fontWeight: '600', opacity: 0.7, cursor: 'not-allowed' }} />
                </div>
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>Tedarikçi *</label>
                    <button type="button"
                      onClick={() => { setShowInlineSupplier(p => !p); if (!showInlineSupplier) setInlineSupplierForm(p => ({ ...p, code: nextSupplierCode() })); }}
                      style={{ background: 'none', border: 'none', color: '#5EEAD4', fontSize: '12px', cursor: 'pointer', fontWeight: '600', padding: 0 }}
                    >
                      {showInlineSupplier ? '✕ İptal' : '+ Yeni Tedarikçi Ekle'}
                    </button>
                  </div>
                  <select value={newOrderForm.supplierId} onChange={e => setNewOrderForm(p => ({ ...p, supplierId: e.target.value }))} className="form-input" required={!showInlineSupplier}>
                    <option value="">Seçiniz...</option>
                    {suppliers.filter(s => s.isActive).map(s => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
                  </select>
                  {showInlineSupplier && (
                    <div style={{ marginTop: '10px', padding: '14px', background: 'rgba(94,234,212,0.06)', borderRadius: '10px', border: '1px solid rgba(94,234,212,0.2)' }}>
                      <div style={{ fontWeight: '700', fontSize: '13px', color: '#5EEAD4', marginBottom: '10px' }}>Yeni Tedarikçi</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">Kod *</label>
                          <input type="text" value={inlineSupplierForm.code} onChange={e => setInlineSupplierForm(p => ({ ...p, code: e.target.value }))} className="form-input" style={{ fontFamily: 'monospace', fontWeight: '600' }} />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">Firma Adı *</label>
                          <input type="text" value={inlineSupplierForm.name} onChange={e => setInlineSupplierForm(p => ({ ...p, name: e.target.value }))} className="form-input" />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">Sektör</label>
                          <input type="text" value={inlineSupplierForm.sector} onChange={e => setInlineSupplierForm(p => ({ ...p, sector: e.target.value }))} className="form-input" placeholder="Metal & Boru" />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">İletişim Kişisi</label>
                          <input type="text" value={inlineSupplierForm.contact} onChange={e => setInlineSupplierForm(p => ({ ...p, contact: e.target.value }))} className="form-input" />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">Telefon</label>
                          <input type="text" value={inlineSupplierForm.phone} onChange={e => setInlineSupplierForm(p => ({ ...p, phone: e.target.value }))} className="form-input" placeholder="0212 555 10 20" />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">E-posta</label>
                          <input type="email" value={inlineSupplierForm.email} onChange={e => setInlineSupplierForm(p => ({ ...p, email: e.target.value }))} className="form-input" />
                        </div>
                        <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                          <label className="form-label">Şehir</label>
                          <input type="text" value={inlineSupplierForm.city} onChange={e => setInlineSupplierForm(p => ({ ...p, city: e.target.value }))} className="form-input" />
                        </div>
                      </div>
                      <button type="button" onClick={handleInlineSupplier} disabled={isLoading}
                        style={{ marginTop: '10px', width: '100%', background: 'linear-gradient(135deg,#0D9488,#0F766E)', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 16px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', opacity: isLoading ? 0.6 : 1 }}>
                        {isLoading ? 'Kaydediliyor...' : '✓ Kaydet ve Seç'}
                      </button>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Beklenen Teslim Tarihi *</label>
                  <input type="date" value={newOrderForm.expectedDelivery} onChange={e => setNewOrderForm(p => ({ ...p, expectedDelivery: e.target.value }))} className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Tahmini Tutar (₺)</label>
                  <input type="number" step="0.01" min="0" value={newOrderForm.totalAmount} onChange={e => setNewOrderForm(p => ({ ...p, totalAmount: e.target.value }))} className="form-input" placeholder="0,00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Not</label>
                  <textarea value={newOrderForm.note} onChange={e => setNewOrderForm(p => ({ ...p, note: e.target.value }))} className="form-input" rows="2" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => { setIsNewOrderModalOpen(false); setShowInlineSupplier(false); }} className="btn-cancel">İptal</button>
                <button type="submit" className="btn-submit" disabled={isLoading}>{isLoading ? 'Oluşturuluyor...' : 'Oluştur'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Sipariş Düzenle Modal ── */}
      {isEditOrderModalOpen && (
        <div className="modal-overlay" onClick={() => setIsEditOrderModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Siparişi Düzenle</h2>
              <button onClick={() => setIsEditOrderModalOpen(false)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <form onSubmit={handleEditOrder} className="modal-form">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-group">
                  <label className="form-label">PO No *</label>
                  <input type="text" value={editOrderForm.poNo} onChange={e => setEditOrderForm(p => ({ ...p, poNo: e.target.value }))} className="form-input" required style={{ fontFamily: 'monospace', fontWeight: '600' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tedarikçi *</label>
                  <select value={editOrderForm.supplierId} onChange={e => setEditOrderForm(p => ({ ...p, supplierId: e.target.value }))} className="form-input" required>
                    <option value="">Seçiniz...</option>
                    {suppliers.filter(s => s.isActive).map(s => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Durum *</label>
                  <select value={editOrderForm.status} onChange={e => setEditOrderForm(p => ({ ...p, status: e.target.value }))} className="form-input" required>
                    {['Beklemede', 'Onaylandı', 'Teslim Edildi', 'İptal'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Beklenen Teslim Tarihi *</label>
                  <input type="date" value={editOrderForm.expectedDelivery} onChange={e => setEditOrderForm(p => ({ ...p, expectedDelivery: e.target.value }))} className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Tutar (₺)</label>
                  <input type="number" step="0.01" min="0" value={editOrderForm.totalAmount} onChange={e => setEditOrderForm(p => ({ ...p, totalAmount: e.target.value }))} className="form-input" placeholder="0,00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Not</label>
                  <textarea value={editOrderForm.note} onChange={e => setEditOrderForm(p => ({ ...p, note: e.target.value }))} className="form-input" rows="2" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setIsEditOrderModalOpen(false)} className="btn-cancel">İptal</button>
                <button type="submit" className="btn-submit" disabled={isLoading}>{isLoading ? 'Kaydediliyor...' : 'Kaydet'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Yeni Talep Modal ── */}
      {isNewReqModalOpen && (
        <div className="modal-overlay" onClick={() => setIsNewReqModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '620px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Yeni Satın Alma Talebi</h2>
              <button onClick={() => setIsNewReqModalOpen(false)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <form onSubmit={handleNewRequest} className="modal-form">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-group">
                  <label className="form-label">Talep No *</label>
                  <input type="text" value={newReqForm.reqNo} onChange={e => setNewReqForm(p => ({ ...p, reqNo: e.target.value }))} className="form-input" required style={{ fontFamily: 'monospace', fontWeight: '600', background: 'rgba(94,234,212,0.07)', cursor: 'default' }} readOnly />
                </div>
                <div className="form-group">
                  <label className="form-label">Talep Eden *</label>
                  <input type="text" value={newReqForm.requestedBy} onChange={e => setNewReqForm(p => ({ ...p, requestedBy: e.target.value }))} className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Departman *</label>
                  <select value={newReqForm.department} onChange={e => setNewReqForm(p => ({ ...p, department: e.target.value }))} className="form-input" required>
                    <option value="">Seçiniz...</option>
                    {['Üretim', 'Bakım', 'Proje', 'Depo', 'İdari', 'Satın Alma'].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Not</label>
                  <textarea value={newReqForm.note} onChange={e => setNewReqForm(p => ({ ...p, note: e.target.value }))} className="form-input" rows="2" />
                </div>
              </div>

              {/* ─ Ürün Listesi ─ */}
              <div style={{ marginTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label className="form-label" style={{ margin: 0 }}>Talep Edilen Ürünler *</label>
                  <button
                    type="button"
                    onClick={() => setNewReqForm(p => {
                      const allCodes = [...requests.flatMap(r => (r.items||[]).map(i=>i.stockCode||'')), ...p.items.map(i=>i.stockCode||'')];
                      const nums = allCodes.map(c=>{ const m=c.match(/^STK-(\d+)$/i); return m?parseInt(m[1]):0; });
                      const max = nums.length ? Math.max(...nums) : 0;
                      const code = `STK-${String(max+1).padStart(3,'0')}`;
                      return { ...p, items: [...p.items, { stockCode: code, name: '', quantity: '', unit: 'Adet' }] };
                    })}
                    style={{ background: 'rgba(94,234,212,0.15)', border: '1px solid #5EEAD4', color: '#5EEAD4', borderRadius: '6px', padding: '3px 10px', cursor: 'pointer', fontSize: '12px' }}
                  >+ Satır Ekle</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr 60px 70px 28px', gap: '6px', marginBottom: '4px', padding: '0 2px' }}>
                  {['Stok Kodu', 'Ürün Adı *', 'Miktar', 'Birim', ''].map((h, i) => (
                    <span key={i} style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', textTransform: 'uppercase' }}>{h}</span>
                  ))}
                </div>
                {newReqForm.items.map((item, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '90px 1fr 60px 70px 28px', gap: '6px', marginBottom: '6px' }}>
                    <input
                      type="text"
                      value={item.stockCode}
                      onChange={e => setNewReqForm(p => { const items = [...p.items]; items[idx] = { ...items[idx], stockCode: e.target.value }; return { ...p, items }; })}
                      className="form-input"
                      placeholder="STK-001"
                      style={{ fontSize: '12px', padding: '6px 8px', fontFamily: 'monospace' }}
                    />
                    <input
                      type="text"
                      value={item.name}
                      onChange={e => setNewReqForm(p => { const items = [...p.items]; items[idx] = { ...items[idx], name: e.target.value }; return { ...p, items }; })}
                      className="form-input"
                      placeholder="Ürün adı"
                      style={{ fontSize: '12px', padding: '6px 8px' }}
                      required
                    />
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={e => setNewReqForm(p => { const items = [...p.items]; items[idx] = { ...items[idx], quantity: e.target.value }; return { ...p, items }; })}
                      className="form-input"
                      placeholder="1"
                      style={{ fontSize: '12px', padding: '6px 8px' }}
                    />
                    <select
                      value={item.unit}
                      onChange={e => setNewReqForm(p => { const items = [...p.items]; items[idx] = { ...items[idx], unit: e.target.value }; return { ...p, items }; })}
                      className="form-input"
                      style={{ fontSize: '12px', padding: '6px 4px' }}
                    >
                      {['Adet', 'Kg', 'Lt', 'm', 'm²', 'm³', 'Kutu', 'Paket', 'Ton', 'Rulo'].map(u => <option key={u}>{u}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setNewReqForm(p => { const items = p.items.filter((_, i) => i !== idx); return { ...p, items: items.length ? items : [{ stockCode: '', name: '', quantity: '', unit: 'Adet' }] }; })}
                      style={{ background: 'none', border: 'none', color: '#F87171', cursor: 'pointer', fontSize: '16px', padding: '0', lineHeight: 1 }}
                      title="Satırı sil"
                    >×</button>
                  </div>
                ))}
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setIsNewReqModalOpen(false)} className="btn-cancel">İptal</button>
                <button type="submit" className="btn-submit" disabled={isLoading}>{isLoading ? 'Oluşturuluyor...' : 'Oluştur'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Yeni Tedarikçi Modal ── */}
      {isNewSupplierModalOpen && (
        <div className="modal-overlay" onClick={() => setIsNewSupplierModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '520px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Yeni Tedarikçi</h2>
              <button onClick={() => setIsNewSupplierModalOpen(false)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <form onSubmit={handleNewSupplier} className="modal-form">
              <div className="form-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                <div className="form-group">
                  <label className="form-label">Tedarikçi Kodu *</label>
                  <input type="text" value={newSupplierForm.code} onChange={e => setNewSupplierForm(p => ({ ...p, code: e.target.value }))} className="form-input" required placeholder="SUP-006" style={{ fontFamily: 'monospace', fontWeight: '600' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Firma Adı *</label>
                  <input type="text" value={newSupplierForm.name} onChange={e => setNewSupplierForm(p => ({ ...p, name: e.target.value }))} className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Sektör</label>
                  <input type="text" value={newSupplierForm.sector} onChange={e => setNewSupplierForm(p => ({ ...p, sector: e.target.value }))} className="form-input" placeholder="Metal & Boru" />
                </div>
                <div className="form-group">
                  <label className="form-label">İletişim Kişisi</label>
                  <input type="text" value={newSupplierForm.contact} onChange={e => setNewSupplierForm(p => ({ ...p, contact: e.target.value }))} className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Telefon</label>
                  <input type="text" value={newSupplierForm.phone} onChange={e => setNewSupplierForm(p => ({ ...p, phone: e.target.value }))} className="form-input" placeholder="0212 555 10 20" />
                </div>
                <div className="form-group">
                  <label className="form-label">E-posta</label>
                  <input type="email" value={newSupplierForm.email} onChange={e => setNewSupplierForm(p => ({ ...p, email: e.target.value }))} className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Şehir</label>
                  <input type="text" value={newSupplierForm.city} onChange={e => setNewSupplierForm(p => ({ ...p, city: e.target.value }))} className="form-input" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setIsNewSupplierModalOpen(false)} className="btn-cancel">İptal</button>
                <button type="submit" className="btn-submit" disabled={isLoading}>{isLoading ? 'Oluşturuluyor...' : 'Oluştur'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Yeni Fatura Modal ── */}
      {isNewInvoiceModalOpen && (
        <div className="modal-overlay" onClick={() => setIsNewInvoiceModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Yeni Fatura</h2>
              <button onClick={() => setIsNewInvoiceModalOpen(false)} className="modal-close"><XIcon size={24} /></button>
            </div>
            <form onSubmit={handleNewInvoice} className="modal-form">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-group">
                  <label className="form-label">Fatura No *</label>
                  <input type="text" value={newInvoiceForm.invoiceNo} readOnly className="form-input" required style={{ fontFamily: 'monospace', fontWeight: '600', opacity: 0.7, cursor: 'not-allowed' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bağlantılı PO No</label>
                  <select value={newInvoiceForm.poNo} onChange={e => setNewInvoiceForm(p => ({ ...p, poNo: e.target.value }))} className="form-input">
                    <option value="">Seçiniz...</option>
                    {orders.filter(o => !invoices.some(inv => inv.poNo === o.poNo)).map(o => <option key={o.id} value={o.poNo}>{o.poNo} — {o.supplierName}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tedarikçi</label>
                  <select value={newInvoiceForm.supplierId} onChange={e => { const sup = suppliers.find(s => s.id === parseInt(e.target.value)); setNewInvoiceForm(p => ({ ...p, supplierId: e.target.value, supplierName: sup?.name || '' })); }} className="form-input">
                    <option value="">Seçiniz...</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Fatura Tarihi *</label>
                  <input type="date" value={newInvoiceForm.date} onChange={e => setNewInvoiceForm(p => ({ ...p, date: e.target.value }))} className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Fatura Tutarı (₺) *</label>
                  <input type="number" step="0.01" min="0" value={newInvoiceForm.invoiceAmount} onChange={e => setNewInvoiceForm(p => ({ ...p, invoiceAmount: e.target.value }))} className="form-input" required />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setIsNewInvoiceModalOpen(false)} className="btn-cancel">İptal</button>
                <button type="submit" className="btn-submit" disabled={isLoading}>{isLoading ? 'Oluşturuluyor...' : 'Oluştur'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchasingPage;
