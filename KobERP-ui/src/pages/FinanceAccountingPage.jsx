import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  LandmarkIcon,
  RefreshCwIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  ShoppingBagIcon,
  ReceiptIcon,
  UsersIcon,
  CarIcon,
  AlertCircleIcon,
  ArrowUpIcon,
  FuelIcon,
  WrenchIcon,
  BarChart3Icon,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (v) =>
  `₺${Number(v || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtShort = (v) => {
  const n = Number(v || 0);
  if (Math.abs(n) >= 1_000_000) return `₺${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `₺${(n / 1_000).toFixed(1)}K`;
  return fmt(n);
};

const fmtDate = (d) => {
  if (!d) return '—';
  const s = typeof d === 'string' ? d.split('T')[0] : d;
  try { return new Date(s).toLocaleDateString('tr-TR'); } catch { return s; }
};

// ─── KPI Card ─────────────────────────────────────────────────────────────────

const KpiCard = ({ label, value, icon: Icon, color, bg, loading, sub }) => (
  <div style={{
    background: bg,
    borderRadius: '12px',
    padding: '18px 20px',
    flex: '1',
    minWidth: '160px',
    border: '1px solid rgba(148,163,184,0.15)',
  }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
      <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      {Icon && <Icon size={18} style={{ color }} />}
    </div>
    {loading ? (
      <div style={{ height: '28px', background: 'rgba(148,163,184,0.15)', borderRadius: '6px' }} />
    ) : (
      <>
        <div style={{ fontSize: '22px', fontWeight: '700', color }}>{value}</div>
        {sub && <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>{sub}</div>}
      </>
    )}
  </div>
);

// ─── Section Card ─────────────────────────────────────────────────────────────

const SectionCard = ({ title, subtitle, children, accentColor = '#5EEAD4' }) => (
  <div style={{
    background: 'rgba(31,41,55,0.8)',
    borderRadius: '12px',
    border: '1px solid rgba(148,163,184,0.15)',
    overflow: 'hidden',
  }}>
    <div style={{
      padding: '14px 20px',
      borderBottom: '1px solid rgba(148,163,184,0.15)',
      background: 'rgba(94,234,212,0.04)',
    }}>
      <div style={{ fontWeight: '700', fontSize: '15px', color: accentColor }}>{title}</div>
      {subtitle && <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '2px' }}>{subtitle}</div>}
    </div>
    {children}
  </div>
);

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = ({ icon: Icon, message }) => (
  <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748B' }}>
    {Icon && <Icon size={40} style={{ margin: '0 auto 12px', opacity: 0.3, display: 'block' }} />}
    <div style={{ fontSize: '14px' }}>{message}</div>
  </div>
);

// ─── Section Error ────────────────────────────────────────────────────────────

const SectionError = ({ msg }) => (
  <div style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: '#F87171', fontSize: '13px' }}>
    <AlertCircleIcon size={16} />
    <span>{msg || 'Veri yüklenemedi'}</span>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

// ─── API Base URLs (direct service calls, same pattern as other pages) ──────
const SALES_API    = import.meta.env.VITE_API_SALES_URL       || 'http://localhost:8086/api';
const PURCHASE_API = import.meta.env.VITE_API_PURCHASING_URL  || 'http://localhost:8087/api';
const EXPENSE_API  = import.meta.env.VITE_API_EXPENSE_URL     || 'http://localhost:8091/api/expenses';
const EMPLOYEE_API = import.meta.env.VITE_API_EMPLOYEE_URL    || 'http://localhost:8083';
const FLEET_API    = import.meta.env.VITE_API_FLEET_URL       || 'http://localhost:8093/api/fleet';
const FINANCE_API  = import.meta.env.VITE_API_FINANCE_URL     || 'http://localhost:8088/dashboard';

const FinanceAccountingPage = () => {
  const { accessToken, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [errors, setErrors] = useState({});

  // ── Raw data state ──
  const [salesSummary, setSalesSummary] = useState(null);
  const [salesList, setSalesList] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchaseInvoices, setPurchaseInvoices] = useState([]);
  const [expenseReports, setExpenseReports] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employeeStats, setEmployeeStats] = useState(null);
  const [fuelRecords, setFuelRecords] = useState([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [monthlyChart, setMonthlyChart] = useState([]);

  // ── Auth headers ──
  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  // ── Fetch all data ──
  const fetchAll = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setErrors({});

    const safe = async (key, url) => {
      try {
        const res = await fetch(url, { headers: authHeaders() });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return { key, data: await res.json(), ok: true };
      } catch (e) {
        return { key, error: e.message, ok: false };
      }
    };

    const results = await Promise.allSettled([
      safe('salesSummary',       `${SALES_API}/sales/summary`),
      safe('salesList',          `${SALES_API}/sales`),
      safe('suppliers',          `${PURCHASE_API}/suppliers`),
      safe('purchaseInvoices',   `${PURCHASE_API}/purchase-invoices`),
      safe('expenseReports',     `${EXPENSE_API}/reports?status=ODENDI`),
      safe('employees',          `${EMPLOYEE_API}/employees`),
      safe('employeeStats',      `${EMPLOYEE_API}/employees/stats`),
      safe('fuelRecords',        `${FLEET_API}/fuel`),
      safe('maintenanceRecords', `${FLEET_API}/maintenance`),
      safe('monthlyChart',       `${FINANCE_API}/dashboard/income-expense-chart`),
    ]);

    const newErrors = {};
    results.forEach((r) => {
      const val = r.status === 'fulfilled' ? r.value : { key: 'unknown', ok: false, error: r.reason?.message };
      if (!val.ok) { newErrors[val.key] = val.error; return; }
      switch (val.key) {
        case 'salesSummary':       setSalesSummary(val.data); break;
        case 'salesList':          setSalesList(Array.isArray(val.data) ? val.data : []); break;
        case 'suppliers':          setSuppliers(Array.isArray(val.data) ? val.data : []); break;
        case 'purchaseInvoices':   setPurchaseInvoices(Array.isArray(val.data) ? val.data : []); break;
        case 'expenseReports':     setExpenseReports(Array.isArray(val.data) ? val.data : []); break;
        case 'employees':          setEmployees(Array.isArray(val.data) ? val.data : []); break;
        case 'employeeStats':      setEmployeeStats(val.data); break;
        case 'fuelRecords':        setFuelRecords(Array.isArray(val.data) ? val.data : []); break;
        case 'maintenanceRecords': setMaintenanceRecords(Array.isArray(val.data) ? val.data : []); break;
        case 'monthlyChart': {
          const d = val.data;
          setMonthlyChart(d?.data || (Array.isArray(d) ? d : []));
          break;
        }
        default: break;
      }
    });

    setErrors(newErrors);
    setLastUpdated(new Date());
    setLoading(false);
  }, [accessToken, authHeaders]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Derived: Sales by customer ──
  const salesByCustomer = useMemo(() => {
    const map = {};
    salesList.forEach((s) => {
      const key = s.customerName || 'Bilinmeyen';
      if (!map[key]) map[key] = { name: key, count: 0, totalAmount: 0, totalProfit: 0, lastDate: null };
      map[key].count += s.saleQuantity || 1;
      map[key].totalAmount += Number(s.salePrice || 0);
      map[key].totalProfit += Number(s.profit || 0);
      if (!map[key].lastDate || s.lastSaleDate > map[key].lastDate) map[key].lastDate = s.lastSaleDate;
    });
    return Object.values(map).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [salesList]);

  // ── Derived: Monthly salary ──
  const totalMonthlySalary = useMemo(() =>
    employees.filter(e => e.status === 'ACTIVE').reduce((s, e) => s + Number(e.salary || 0), 0),
    [employees]
  );

  // ── Derived: KPI values ──
  const totalRevenue   = Number(salesSummary?.totalRevenue  || 0);
  const totalPurchases = useMemo(() => suppliers.reduce((s, sup) => s + Number(sup.totalSpent || 0), 0), [suppliers]);
  const totalExpenses  = useMemo(() => expenseReports.reduce((s, e) => s + Number(e.totalAmount || 0), 0), [expenseReports]);
  const totalFuelCost  = useMemo(() => fuelRecords.reduce((s, f) => s + Number(f.totalCost || 0), 0), [fuelRecords]);
  const totalMaintCost = useMemo(() => maintenanceRecords.reduce((s, m) => s + Number(m.cost || 0), 0), [maintenanceRecords]);
  const totalFleetCost = totalFuelCost + totalMaintCost;
  const netProfit = totalRevenue - totalPurchases - totalExpenses - totalMonthlySalary - totalFleetCost;

  // ── Derived: Recent movements (30 kayıt, 5 kaynaktan) ──
  const recentMovements = useMemo(() => {
    const movements = [
      ...salesList.map(s => ({
        date: s.lastSaleDate, type: 'Satış', amount: Number(s.salePrice || 0),
        desc: s.customerName || '—', color: '#34D399', bg: 'rgba(52,211,153,0.12)',
        icon: TrendingUpIcon, direction: 'in',
      })),
      ...purchaseInvoices.map(i => ({
        date: i.date, type: 'Alım', amount: Number(i.invoiceAmount || 0),
        desc: `${i.supplierName || '—'} · ${i.invoiceNo || ''}`, color: '#F87171', bg: 'rgba(248,113,113,0.12)',
        icon: ShoppingBagIcon, direction: 'out',
      })),
      ...expenseReports.map(e => ({
        date: e.financeApprovedAt ? e.financeApprovedAt.split('T')[0] : null,
        type: 'Masraf', amount: Number(e.totalAmount || 0),
        desc: `${e.employeeName || '—'} · ${e.title || ''}`, color: '#FB923C', bg: 'rgba(251,146,60,0.12)',
        icon: ReceiptIcon, direction: 'out',
      })),
      ...fuelRecords.map(f => ({
        date: f.fuelDate, type: 'Yakıt', amount: Number(f.totalCost || 0),
        desc: `${f.vehiclePlate || '—'} yakıt alımı`, color: '#FBBF24', bg: 'rgba(251,191,36,0.12)',
        icon: FuelIcon, direction: 'out',
      })),
      ...maintenanceRecords.map(m => ({
        date: m.maintenanceDate, type: 'Araç Bakım', amount: Number(m.cost || 0),
        desc: `${m.vehiclePlate || '—'} · ${m.description || ''}`, color: '#FBBF24', bg: 'rgba(251,191,36,0.12)',
        icon: WrenchIcon, direction: 'out',
      })),
    ]
      .filter(mv => mv.date && mv.amount > 0)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 30);
    return movements;
  }, [salesList, purchaseInvoices, expenseReports, fuelRecords, maintenanceRecords]);

  // ── Chart max value ──
  const chartMax = useMemo(() => {
    if (!monthlyChart.length) return 1;
    return Math.max(...monthlyChart.flatMap(d => [Number(d.income || 0), Number(d.expenses || 0)]), 1);
  }, [monthlyChart]);

  // ── Supplier table sorted ──
  const sortedSuppliers = useMemo(
    () => [...suppliers].sort((a, b) => Number(b.totalSpent || 0) - Number(a.totalSpent || 0)),
    [suppliers]
  );

  return (
    <div className="dashboard-root">
      <Sidebar />
      <div className="stock-container">

        {/* ── Header ── */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon">
                <LandmarkIcon size={28} />
              </div>
              <div>
                <h1 className="stock-title">Finans Özeti</h1>
                <p className="stock-subtitle">
                  {lastUpdated
                    ? `Son güncelleme: ${lastUpdated.toLocaleTimeString('tr-TR')}`
                    : 'Veriler yükleniyor...'}
                </p>
              </div>
            </div>
            <button
              onClick={fetchAll}
              disabled={loading}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '8px 16px', borderRadius: '8px',
                border: '1px solid rgba(94,234,212,0.3)',
                background: 'rgba(94,234,212,0.08)', color: '#5EEAD4',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontSize: '14px', fontWeight: '500', opacity: loading ? 0.6 : 1,
              }}
            >
              <RefreshCwIcon size={16} />
              {loading ? 'Yükleniyor...' : 'Yenile'}
            </button>
          </div>
        </header>

        <main className="stock-main">

          {/* ══════ KPI CARDS ══════ */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
            <KpiCard
              label="Toplam Gelir"
              value={fmtShort(totalRevenue)}
              sub={`${salesSummary?.totalSales || 0} satış`}
              icon={TrendingUpIcon}
              color="#34D399"
              bg="rgba(52,211,153,0.08)"
              loading={loading && !salesSummary}
            />
            <KpiCard
              label="Net Kâr / Zarar"
              value={fmtShort(netProfit)}
              sub={netProfit >= 0 ? 'Kârdayız' : 'Zarardayız'}
              icon={netProfit >= 0 ? TrendingUpIcon : TrendingDownIcon}
              color={netProfit >= 0 ? '#34D399' : '#F87171'}
              bg={netProfit >= 0 ? 'rgba(52,211,153,0.08)' : 'rgba(248,113,113,0.08)'}
              loading={loading}
            />
            <KpiCard
              label="Toplam Alım"
              value={fmtShort(totalPurchases)}
              sub={`${suppliers.length} tedarikçi`}
              icon={ShoppingBagIcon}
              color="#F87171"
              bg="rgba(248,113,113,0.08)"
              loading={loading && !suppliers.length}
            />
            <KpiCard
              label="Toplam Masraf"
              value={fmtShort(totalExpenses)}
              sub={`${expenseReports.length} rapor`}
              icon={ReceiptIcon}
              color="#FB923C"
              bg="rgba(251,146,60,0.08)"
              loading={loading && !expenseReports.length}
            />
            <KpiCard
              label="Aylık Maaş"
              value={fmtShort(totalMonthlySalary)}
              sub={`${employees.filter(e => e.status === 'ACTIVE').length} aktif çalışan`}
              icon={UsersIcon}
              color="#38BDF8"
              bg="rgba(56,189,248,0.08)"
              loading={loading && !employees.length}
            />
            <KpiCard
              label="Araç Giderleri"
              value={fmtShort(totalFleetCost)}
              sub={`${fuelRecords.length} yakıt · ${maintenanceRecords.length} bakım`}
              icon={CarIcon}
              color="#FBBF24"
              bg="rgba(251,191,36,0.08)"
              loading={loading && !fuelRecords.length && !maintenanceRecords.length}
            />
          </div>

          {/* ══════ MONTHLY CHART ══════ */}
          <div style={{ marginBottom: '24px' }}>
            <SectionCard
              title="Aylık Gelir / Gider Trendi"
              subtitle="Son dönem · yaklaşık gösterge (Finance servis verisi)"
              accentColor="#5EEAD4"
            >
              {errors.monthlyChart ? (
                <SectionError msg={errors.monthlyChart} />
              ) : loading && !monthlyChart.length ? (
                <div style={{ padding: '24px 40px', display: 'flex', gap: '12px', alignItems: 'flex-end', height: '140px' }}>
                  {[60, 80, 50, 90, 70, 85].map((h, i) => (
                    <div key={i} style={{ flex: 1, height: `${h}px`, background: 'rgba(148,163,184,0.15)', borderRadius: '4px 4px 0 0' }} />
                  ))}
                </div>
              ) : monthlyChart.length === 0 ? (
                <EmptyState icon={BarChart3Icon} message="Grafik verisi bulunamadı" />
              ) : (
                <div style={{ padding: '24px', overflowX: 'auto' }}>
                  <div style={{
                    display: 'flex', gap: '16px', alignItems: 'flex-end',
                    minWidth: `${monthlyChart.length * 80}px`, height: '160px',
                  }}>
                    {monthlyChart.map((d, i) => {
                      const incH = Math.round((Number(d.income || 0) / chartMax) * 130);
                      const expH = Math.round((Number(d.expenses || 0) / chartMax) * 130);
                      return (
                        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'flex-end', height: '130px' }}>
                            <div
                              title={`Gelir: ${fmt(d.income)}`}
                              style={{
                                width: '24px', height: `${Math.max(incH, 2)}px`,
                                background: 'linear-gradient(to top, #059669, #34D399)',
                                borderRadius: '3px 3px 0 0',
                              }}
                            />
                            <div
                              title={`Gider: ${fmt(d.expenses)}`}
                              style={{
                                width: '24px', height: `${Math.max(expH, 2)}px`,
                                background: 'linear-gradient(to top, #b91c1c, #F87171)',
                                borderRadius: '3px 3px 0 0',
                              }}
                            />
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748B', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            {d.month || `${i + 1}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: '20px', marginTop: '12px', justifyContent: 'center' }}>
                    {[{ color: '#34D399', label: 'Gelir' }, { color: '#F87171', label: 'Gider' }].map(item => (
                      <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#94A3B8' }}>
                        <div style={{ width: '12px', height: '12px', background: item.color, borderRadius: '2px' }} />
                        {item.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </SectionCard>
          </div>

          {/* ══════ SALES + SUPPLIER ANALYSIS ══════ */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>

            {/* Sales Analysis */}
            <SectionCard
              title="Satış Analizi"
              subtitle={salesByCustomer.length > 0 ? `${salesByCustomer.length} müşteri · toplam ${fmt(totalRevenue)}` : 'Müşteri bazlı satışlar'}
              accentColor="#34D399"
            >
              {errors.salesList ? (
                <SectionError msg={errors.salesList} />
              ) : loading && !salesList.length ? (
                <div style={{ padding: '16px' }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ height: '40px', background: 'rgba(148,163,184,0.1)', borderRadius: '6px', marginBottom: '8px' }} />
                  ))}
                </div>
              ) : salesByCustomer.length === 0 ? (
                <EmptyState icon={TrendingUpIcon} message="Henüz satış kaydı bulunamadı" />
              ) : (
                <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>Müşteri</th>
                        <th style={{ textAlign: 'right' }}>Adet</th>
                        <th style={{ textAlign: 'right' }}>Toplam</th>
                        <th style={{ textAlign: 'right' }}>Kâr</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesByCustomer.map((c) => (
                        <tr key={c.name}>
                          <td style={{ fontWeight: '500', color: '#E2E8F0' }}>{c.name}</td>
                          <td style={{ textAlign: 'right', color: '#94A3B8', fontSize: '13px' }}>{c.count}</td>
                          <td style={{ textAlign: 'right', fontWeight: '600', color: '#34D399' }}>{fmt(c.totalAmount)}</td>
                          <td style={{ textAlign: 'right', fontWeight: '600', color: c.totalProfit >= 0 ? '#34D399' : '#F87171' }}>
                            {fmt(c.totalProfit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>

            {/* Supplier Analysis */}
            <SectionCard
              title="Tedarikçi Analizi"
              subtitle={sortedSuppliers.length > 0 ? `${sortedSuppliers.length} tedarikçi · toplam ${fmt(totalPurchases)}` : 'Tedarikçi bazlı alımlar'}
              accentColor="#F87171"
            >
              {errors.suppliers ? (
                <SectionError msg={errors.suppliers} />
              ) : loading && !suppliers.length ? (
                <div style={{ padding: '16px' }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ height: '40px', background: 'rgba(148,163,184,0.1)', borderRadius: '6px', marginBottom: '8px' }} />
                  ))}
                </div>
              ) : sortedSuppliers.length === 0 ? (
                <EmptyState icon={ShoppingBagIcon} message="Tedarikçi bulunamadı" />
              ) : (
                <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>Tedarikçi</th>
                        <th>Şehir</th>
                        <th style={{ textAlign: 'right' }}>Sipariş</th>
                        <th style={{ textAlign: 'right' }}>Toplam Alım</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedSuppliers.map((s) => (
                        <tr key={s.id || s.name}>
                          <td>
                            <div style={{ fontWeight: '500', color: '#E2E8F0' }}>{s.name}</div>
                            <div style={{ fontSize: '11px', color: s.isActive ? '#34D399' : '#64748B' }}>
                              {s.isActive ? 'Aktif' : 'Pasif'}
                            </div>
                          </td>
                          <td style={{ color: '#94A3B8', fontSize: '13px' }}>{s.city || '—'}</td>
                          <td style={{ textAlign: 'right', color: '#94A3B8', fontSize: '13px' }}>{s.totalOrders || 0}</td>
                          <td style={{ textAlign: 'right', fontWeight: '600', color: '#F87171' }}>{fmt(s.totalSpent)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          </div>

          {/* ══════ SALARY OVERVIEW ══════ */}
          <div style={{ marginBottom: '24px' }}>
            <SectionCard
              title="Maaş Özeti"
              subtitle="Aktif çalışanlara ait aylık maaş giderleri"
              accentColor="#38BDF8"
            >
              {errors.employees || errors.employeeStats ? (
                <SectionError msg={errors.employees || errors.employeeStats} />
              ) : loading && !employees.length ? (
                <div style={{ padding: '20px', display: 'flex', gap: '16px' }}>
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{ flex: 1, height: '64px', background: 'rgba(148,163,184,0.1)', borderRadius: '8px' }} />
                  ))}
                </div>
              ) : (
                <div style={{ padding: '20px' }}>
                  {/* Salary KPIs */}
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
                    {[
                      { label: 'Aylık Toplam Maaş', value: fmt(totalMonthlySalary), color: '#38BDF8' },
                      { label: 'Aktif Çalışan',      value: employeeStats?.activeEmployees ?? employees.filter(e => e.status === 'ACTIVE').length, color: '#34D399' },
                      { label: 'Ortalama Maaş',      value: fmt(employeeStats?.averageSalary || 0), color: '#FBBF24' },
                      { label: 'Toplam Çalışan',     value: employeeStats?.totalEmployees ?? employees.length, color: '#94A3B8' },
                    ].map(item => (
                      <div key={item.label} style={{
                        flex: '1', minWidth: '140px',
                        background: 'rgba(15,23,42,0.5)',
                        borderRadius: '8px', padding: '12px 16px',
                        border: '1px solid rgba(148,163,184,0.1)',
                      }}>
                        <div style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>{item.label}</div>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: item.color }}>{item.value}</div>
                      </div>
                    ))}
                  </div>
                  {/* Department Distribution */}
                  {employeeStats?.departmentDistribution && Object.keys(employeeStats.departmentDistribution).length > 0 && (
                    <div>
                      <div style={{ fontSize: '13px', color: '#94A3B8', fontWeight: '600', marginBottom: '12px' }}>Departman Dağılımı</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {Object.entries(employeeStats.departmentDistribution)
                          .sort((a, b) => b[1] - a[1])
                          .map(([dept, count]) => {
                            const total = employeeStats.totalEmployees || 1;
                            const pct = Math.round((count / total) * 100);
                            return (
                              <div key={dept} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ fontSize: '13px', color: '#CBD5E1', minWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {dept}
                                </div>
                                <div style={{ flex: 1, height: '8px', background: 'rgba(148,163,184,0.15)', borderRadius: '4px', overflow: 'hidden' }}>
                                  <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(to right, #0ea5e9, #38BDF8)', borderRadius: '4px', transition: 'width 0.5s ease' }} />
                                </div>
                                <div style={{ fontSize: '13px', color: '#94A3B8', minWidth: '54px', textAlign: 'right' }}>{count} kişi</div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                  {employees.length === 0 && <EmptyState icon={UsersIcon} message="Çalışan bulunamadı" />}
                </div>
              )}
            </SectionCard>
          </div>

          {/* ══════ RECENT MOVEMENTS FEED ══════ */}
          <div>
            <SectionCard
              title="Son Para Hareketleri"
              subtitle={`Son ${recentMovements.length} hareket · Satış, alım, masraf ve araç giderlerinden`}
              accentColor="#5EEAD4"
            >
              {loading && !recentMovements.length ? (
                <div style={{ padding: '0 20px' }}>
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(148,163,184,0.15)', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ height: '12px', background: 'rgba(148,163,184,0.15)', borderRadius: '4px', marginBottom: '6px', width: '55%' }} />
                        <div style={{ height: '10px', background: 'rgba(148,163,184,0.1)', borderRadius: '4px', width: '35%' }} />
                      </div>
                      <div style={{ width: '80px', height: '14px', background: 'rgba(148,163,184,0.15)', borderRadius: '4px' }} />
                    </div>
                  ))}
                </div>
              ) : recentMovements.length === 0 ? (
                <EmptyState icon={ArrowUpIcon} message="Para hareketi bulunamadı" />
              ) : (
                <div style={{ padding: '0 20px' }}>
                  {recentMovements.map((mv, i) => {
                    const Icon = mv.icon;
                    return (
                      <div
                        key={i}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '14px',
                          padding: '12px 0',
                          borderBottom: i < recentMovements.length - 1 ? '1px solid rgba(148,163,184,0.08)' : 'none',
                        }}
                      >
                        {/* Icon */}
                        <div style={{
                          width: '36px', height: '36px', borderRadius: '8px',
                          background: mv.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          <Icon size={16} style={{ color: mv.color }} />
                        </div>
                        {/* Badge + description + date */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                            <span style={{
                              fontSize: '11px', fontWeight: '600', padding: '2px 7px', borderRadius: '4px',
                              background: mv.bg, color: mv.color, flexShrink: 0,
                            }}>
                              {mv.type}
                            </span>
                            <span style={{
                              fontSize: '13px', color: '#E2E8F0', fontWeight: '500',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {mv.desc}
                            </span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748B' }}>{fmtDate(mv.date)}</div>
                        </div>
                        {/* Amount */}
                        <div style={{ flexShrink: 0, textAlign: 'right' }}>
                          <div style={{ fontSize: '14px', fontWeight: '700', color: mv.color }}>
                            {mv.direction === 'in' ? '+' : '-'}{fmt(mv.amount)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>
          </div>

        </main>
      </div>
    </div>
  );
};

export default FinanceAccountingPage;
