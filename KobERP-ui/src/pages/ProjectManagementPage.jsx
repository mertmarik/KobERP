import { useState, useEffect, useCallback } from 'react';
import {
  FolderKanbanIcon,
  PlusIcon,
  XIcon,
  SearchIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  LoaderIcon,
  Trash2Icon,
  ClipboardListIcon,
  BarChart3Icon,
  CalendarIcon,
  Edit2Icon,
  EyeIcon,
  CheckIcon,
  XCircleIcon,
  ClockIcon,
  UsersIcon,
  DollarSignIcon,
  TargetIcon,
  SendIcon,
  FileTextIcon,
  TrendingUpIcon,
  FlagIcon,
  UserPlusIcon,
  UserMinusIcon,
  SparklesIcon,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { key: 'projects', label: 'Projeler', icon: FolderKanbanIcon },
  { key: 'timesheet', label: 'Zaman Çizelgesi', icon: ClockIcon },
  { key: 'approvals', label: 'Onay Merkezi', icon: CheckCircleIcon },
  { key: 'profitability', label: 'Kârlılık Analizi', icon: BarChart3Icon },
];

const STATUS_COLORS = {
  PLANNING: { bg: 'rgba(59,130,246,0.15)', color: '#60A5FA', label: 'Planlama' },
  IN_PROGRESS: { bg: 'rgba(20,184,166,0.15)', color: '#14B8A6', label: 'Devam Ediyor' },
  ON_HOLD: { bg: 'rgba(251,191,36,0.15)', color: '#FBBF24', label: 'Beklemede' },
  COMPLETED: { bg: 'rgba(34,197,94,0.15)', color: '#22C55E', label: 'Tamamlandı' },
  CANCELLED: { bg: 'rgba(239,68,68,0.15)', color: '#EF4444', label: 'İptal Edildi' },
};

const TIMESHEET_STATUS = {
  DRAFT: { bg: 'rgba(148,163,184,0.15)', color: '#94A3B8', label: 'Taslak' },
  PENDING_APPROVAL: { bg: 'rgba(251,191,36,0.15)', color: '#FBBF24', label: 'Onay Bekliyor' },
  APPROVED: { bg: 'rgba(34,197,94,0.15)', color: '#22C55E', label: 'Onaylandı' },
  REJECTED: { bg: 'rgba(239,68,68,0.15)', color: '#EF4444', label: 'Reddedildi' },
};

const MILESTONE_STATUS = {
  NOT_STARTED: { bg: 'rgba(148,163,184,0.15)', color: '#94A3B8', label: 'Başlamadı' },
  IN_PROGRESS: { bg: 'rgba(20,184,166,0.15)', color: '#14B8A6', label: 'Devam Ediyor' },
  COMPLETED: { bg: 'rgba(34,197,94,0.15)', color: '#22C55E', label: 'Tamamlandı' },
};

const API_BASE = import.meta.env.VITE_API_PROJECT_URL || 'http://localhost:8092/api';
const EMPLOYEE_API = import.meta.env.VITE_API_EMPLOYEE_URL || 'http://localhost:8083';

const ProjectManagementPage = () => {
  const { accessToken, user } = useAuth();
  const [activeTab, setActiveTab] = useState('projects');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Data
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [myTimesheets, setMyTimesheets] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [activityReport, setActivityReport] = useState(null);

  // Admin kontrolü
  const isAdmin = user?.roles?.some(r => r === 'ERP_ADMIN') || user?.role === 'ERP_ADMIN';

  // Search & Filters
  const [projectSearch, setProjectSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [timesheetEmployeeId, setTimesheetEmployeeId] = useState('');
  const [approvalManagerId, setApprovalManagerId] = useState('');
  const [selectedDashboardProjectId, setSelectedDashboardProjectId] = useState('');

  // Modals
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isProjectDetailOpen, setIsProjectDetailOpen] = useState(false);
  const [isTimesheetModalOpen, setIsTimesheetModalOpen] = useState(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const [editingProject, setEditingProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [rejectingEntryId, setRejectingEntryId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Project detail sub-data
  const [projectMilestones, setProjectMilestones] = useState([]);
  const [projectTeam, setProjectTeam] = useState([]);

  // Bulk approve
  const [selectedApprovalIds, setSelectedApprovalIds] = useState([]);

  // Forms
  const emptyProjectForm = {
    title: '', description: '', customerName: '', customerContactInfo: '',
    startDate: '', endDate: '', budget: '', billingType: 'FIXED_PRICE',
    status: 'PLANNING', projectManagerId: '', projectManagerName: '',
  };
  const emptyTimesheetForm = {
    projectId: '', milestoneId: '', employeeId: '', workDate: '', hoursWorked: '', description: '',
  };
  const emptyMilestoneForm = {
    name: '', description: '', sortOrder: '', startDate: '', endDate: '', status: 'NOT_STARTED',
  };
  const emptyTeamForm = { employeeId: '', role: '' };
  const [projectForm, setProjectForm] = useState(emptyProjectForm);
  const [timesheetForm, setTimesheetForm] = useState(emptyTimesheetForm);
  const [milestoneForm, setMilestoneForm] = useState(emptyMilestoneForm);
  const [teamForm, setTeamForm] = useState(emptyTeamForm);
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
  const [reportYear, setReportYear] = useState(new Date().getFullYear());

  // Date helpers
  const [tsStartDate, setTsStartDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay() + 1);
    return d.toISOString().split('T')[0];
  });
  const [tsEndDate, setTsEndDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay() + 7);
    return d.toISOString().split('T')[0];
  });

  // Available milestones for timesheet form
  const [availableMilestones, setAvailableMilestones] = useState([]);
  const [showNewMilestoneInput, setShowNewMilestoneInput] = useState(false);
  const [newMilestoneName, setNewMilestoneName] = useState('');
  const [projectTeamEmployees, setProjectTeamEmployees] = useState([]);

  // ─── API Helpers ────────────────────────────────────
  const headers = useCallback(() => ({
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'X-Company-Id': user?.companyId || 'default',
  }), [accessToken, user]);

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(''), 3000); };
  const showError = (msg) => { setError(msg); setTimeout(() => setError(''), 5000); };

  // ─── Fetch Functions ────────────────────────────────
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/projects`, { headers: headers() });
      if (!res.ok) throw new Error('Projeler yüklenemedi');
      setProjects(await res.json());
    } catch (e) { showError(e.message); }
    finally { setLoading(false); }
  }, [headers]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await fetch(`${EMPLOYEE_API}/employees`, { headers: headers() });
      if (!res.ok) return;
      setEmployees(await res.json());
    } catch (e) { console.warn('Çalışanlar yüklenemedi:', e.message); }
  }, [headers]);

  const fetchAllTimesheets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/timesheets`, { headers: headers() });
      if (!res.ok) throw new Error('Timesheet verileri yüklenemedi');
      setMyTimesheets(await res.json());
    } catch (e) { showError(e.message); }
    finally { setLoading(false); }
  }, [headers]);

  const fetchMyTimesheets = useCallback(async () => {
    if (!timesheetEmployeeId) return;
    setLoading(true);
    try {
      let url = `${API_BASE}/timesheets/my?employeeId=${timesheetEmployeeId}`;
      if (tsStartDate) url += `&startDate=${tsStartDate}`;
      if (tsEndDate) url += `&endDate=${tsEndDate}`;
      const res = await fetch(url, { headers: headers() });
      if (!res.ok) throw new Error('Timesheet verileri yüklenemedi');
      setMyTimesheets(await res.json());
    } catch (e) { showError(e.message); }
    finally { setLoading(false); }
  }, [headers, timesheetEmployeeId, tsStartDate, tsEndDate]);

  const fetchPendingApprovals = useCallback(async () => {
    setLoading(true);
    try {
      let url;
      if (isAdmin) {
        url = `${API_BASE}/timesheets/pending/all`;
      } else {
        if (!approvalManagerId) return;
        url = `${API_BASE}/timesheets/pending?managerId=${approvalManagerId}`;
      }
      const res = await fetch(url, { headers: headers() });
      if (!res.ok) throw new Error('Onay bekleyen girişler yüklenemedi');
      setPendingApprovals(await res.json());
    } catch (e) { showError(e.message); }
    finally { setLoading(false); }
  }, [headers, approvalManagerId, isAdmin]);

  const fetchDashboard = useCallback(async (projectId) => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/projects/${projectId}/dashboard`, { headers: headers() });
      if (!res.ok) throw new Error('Dashboard verileri yüklenemedi');
      setDashboardData(await res.json());
    } catch (e) { showError(e.message); }
    finally { setLoading(false); }
  }, [headers]);

  const fetchProjectDetail = useCallback(async (projectId) => {
    try {
      const [msRes, tmRes] = await Promise.all([
        fetch(`${API_BASE}/projects/${projectId}/milestones`, { headers: headers() }),
        fetch(`${API_BASE}/projects/${projectId}/team`, { headers: headers() }),
      ]);
      if (msRes.ok) setProjectMilestones(await msRes.json());
      if (tmRes.ok) setProjectTeam(await tmRes.json());
    } catch (e) { console.warn('Proje detayları yüklenemedi:', e.message); }
  }, [headers]);

  useEffect(() => { fetchProjects(); fetchEmployees(); }, [fetchProjects, fetchEmployees]);

  // Çalışanlar yüklenince oturumdaki kullanıcıyı email ile eşleştir (admin değilse)
  useEffect(() => {
    if (!isAdmin && user?.email && employees.length > 0 && !approvalManagerId) {
      const matched = employees.find(e => e.email?.toLowerCase() === user.email.toLowerCase());
      if (matched) setApprovalManagerId(String(matched.id));
    }
  }, [employees, user, isAdmin]);

  useEffect(() => { if (activeTab === 'timesheet') fetchAllTimesheets(); }, [activeTab, fetchAllTimesheets]);
  useEffect(() => { if (activeTab === 'approvals') fetchPendingApprovals(); }, [activeTab, fetchPendingApprovals]);
  useEffect(() => {
    if (activeTab === 'profitability' && selectedDashboardProjectId) fetchDashboard(selectedDashboardProjectId);
  }, [activeTab, selectedDashboardProjectId, fetchDashboard]);

  // ─── Project CRUD ───────────────────────────────────
  const handleCreateProject = async () => {
    try {
      const payload = { ...projectForm };
      if (payload.budget) payload.budget = Number(payload.budget);
      if (payload.projectManagerId) payload.projectManagerId = Number(payload.projectManagerId);
      const res = await fetch(`${API_BASE}/projects`, { method: 'POST', headers: headers(), body: JSON.stringify(payload) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Proje oluşturulamadı'); }
      const created = await res.json();
      setProjects(prev => [...prev, created]);
      setIsProjectModalOpen(false);
      setProjectForm(emptyProjectForm);
      showSuccess('Proje başarıyla oluşturuldu');
    } catch (e) { showError(e.message); }
  };

  const handleUpdateProject = async () => {
    try {
      const payload = { ...projectForm };
      if (payload.budget) payload.budget = Number(payload.budget);
      if (payload.projectManagerId) payload.projectManagerId = Number(payload.projectManagerId);
      const res = await fetch(`${API_BASE}/projects/${editingProject.id}`, { method: 'PUT', headers: headers(), body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Proje güncellenemedi');
      const updated = await res.json();
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
      setIsProjectModalOpen(false);
      setEditingProject(null);
      setProjectForm(emptyProjectForm);
      showSuccess('Proje başarıyla güncellendi');
    } catch (e) { showError(e.message); }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Bu projeyi silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/projects/${id}`, { method: 'DELETE', headers: headers() });
      if (!res.ok) throw new Error('Proje silinemedi');
      setProjects(prev => prev.filter(p => p.id !== id));
      showSuccess('Proje silindi');
    } catch (e) { showError(e.message); }
  };

  const openEditProject = (project) => {
    setEditingProject(project);
    setProjectForm({
      title: project.title || '', description: project.description || '',
      customerName: project.customerName || '', customerContactInfo: project.customerContactInfo || '',
      startDate: project.startDate || '', endDate: project.endDate || '',
      budget: project.budget || '', billingType: project.billingType || 'FIXED_PRICE',
      status: project.status || 'PLANNING',
      projectManagerId: project.projectManagerId || '', projectManagerName: project.projectManagerName || '',
    });
    setIsProjectModalOpen(true);
  };

  const openProjectDetail = async (project) => {
    setSelectedProject(project);
    await fetchProjectDetail(project.id);
    setIsProjectDetailOpen(true);
  };

  // ─── Milestone CRUD ─────────────────────────────────
  const handleCreateMilestone = async () => {
    if (!selectedProject) return;
    try {
      const payload = { ...milestoneForm };
      if (payload.sortOrder) payload.sortOrder = Number(payload.sortOrder);
      const res = await fetch(`${API_BASE}/projects/${selectedProject.id}/milestones`, { method: 'POST', headers: headers(), body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Aşama oluşturulamadı');
      const created = await res.json();
      setProjectMilestones(prev => [...prev, created]);
      setIsMilestoneModalOpen(false);
      setMilestoneForm(emptyMilestoneForm);
      showSuccess('Aşama eklendi');
      fetchProjects();
    } catch (e) { showError(e.message); }
  };

  const handleUpdateMilestone = async () => {
    if (!selectedProject || !editingMilestone) return;
    try {
      const payload = { ...milestoneForm };
      if (payload.sortOrder) payload.sortOrder = Number(payload.sortOrder);
      const res = await fetch(`${API_BASE}/projects/${selectedProject.id}/milestones/${editingMilestone.id}`, { method: 'PUT', headers: headers(), body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Aşama güncellenemedi');
      const updated = await res.json();
      setProjectMilestones(prev => prev.map(m => m.id === updated.id ? updated : m));
      setIsMilestoneModalOpen(false);
      setEditingMilestone(null);
      setMilestoneForm(emptyMilestoneForm);
      showSuccess('Aşama güncellendi');
    } catch (e) { showError(e.message); }
  };

  const handleDeleteMilestone = async (milestoneId) => {
    if (!selectedProject || !window.confirm('Bu aşamayı silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/projects/${selectedProject.id}/milestones/${milestoneId}`, { method: 'DELETE', headers: headers() });
      if (!res.ok) throw new Error('Aşama silinemedi');
      setProjectMilestones(prev => prev.filter(m => m.id !== milestoneId));
      showSuccess('Aşama silindi');
    } catch (e) { showError(e.message); }
  };

  const openEditMilestone = (ms) => {
    setEditingMilestone(ms);
    setMilestoneForm({ name: ms.name || '', description: ms.description || '', sortOrder: ms.sortOrder || '', startDate: ms.startDate || '', endDate: ms.endDate || '', status: ms.status || 'NOT_STARTED' });
    setIsMilestoneModalOpen(true);
  };

  // ─── Team CRUD ──────────────────────────────────────
  const handleAddTeamMember = async () => {
    if (!selectedProject) return;
    try {
      const emp = employees.find(em => String(em.id) === String(teamForm.employeeId));
      const empName = emp ? `${emp.firstName} ${emp.lastName}` : '';
      const payload = { employeeId: Number(teamForm.employeeId), role: teamForm.role, employeeName: empName };
      const res = await fetch(`${API_BASE}/projects/${selectedProject.id}/team`, { method: 'POST', headers: headers(), body: JSON.stringify(payload) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Ekip üyesi eklenemedi'); }
      const created = await res.json();
      setProjectTeam(prev => [...prev, created]);
      setIsTeamModalOpen(false);
      setTeamForm(emptyTeamForm);
      showSuccess('Ekip üyesi eklendi');
      fetchProjects();
    } catch (e) { showError(e.message); }
  };

  const handleRemoveTeamMember = async (memberId) => {
    if (!selectedProject || !window.confirm('Bu üyeyi projeden çıkarmak istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/projects/${selectedProject.id}/team/${memberId}`, { method: 'DELETE', headers: headers() });
      if (!res.ok) throw new Error('Üye çıkarılamadı');
      setProjectTeam(prev => prev.filter(m => m.id !== memberId));
      showSuccess('Üye projeden çıkarıldı');
    } catch (e) { showError(e.message); }
  };

  // ─── Timesheet CRUD ─────────────────────────────────
  const handleCreateTimesheet = async () => {
    // Ön doğrulama
    if (!timesheetForm.projectId) { showError('Proje seçiniz'); return; }
    if (!timesheetForm.employeeId) { showError('Çalışan seçiniz'); return; }
    if (!timesheetForm.workDate) { showError('Çalışma tarihi zorunludur'); return; }
    const hours = Number(timesheetForm.hoursWorked);
    if (!timesheetForm.hoursWorked || hours < 0.25 || hours > 24) {
      showError('Çalışma saati 0.25 ile 24 arasında olmalıdır'); return;
    }
    try {
      const payload = {
        projectId: Number(timesheetForm.projectId),
        milestoneId: timesheetForm.milestoneId ? Number(timesheetForm.milestoneId) : null,
        employeeId: Number(timesheetForm.employeeId),
        workDate: timesheetForm.workDate,
        hoursWorked: hours,
        description: timesheetForm.description || null,
      };
      const res = await fetch(`${API_BASE}/timesheets`, { method: 'POST', headers: headers(), body: JSON.stringify(payload) });
      if (!res.ok) {
        const err = await res.json();
        const detail = err.errors ? Object.values(err.errors).join(', ') : (err.message || 'Efor girişi oluşturulamadı');
        throw new Error(detail);
      }
      setIsTimesheetModalOpen(false);
      const savedEmployeeId = timesheetForm.employeeId;
      setTimesheetForm(emptyTimesheetForm);
      showSuccess('Efor girişi oluşturuldu');
      setTimesheetEmployeeId(savedEmployeeId);
      setActiveTab('timesheet');
    } catch (e) { showError(e.message); }
  };

  const handleDeleteTimesheet = async (id) => {
    if (!window.confirm('Bu efor girişini silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`${API_BASE}/timesheets/${id}`, { method: 'DELETE', headers: headers() });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Giriş silinemedi'); }
      setMyTimesheets(prev => prev.filter(t => t.id !== id));
      showSuccess('Giriş silindi');
    } catch (e) { showError(e.message); }
  };

  const handleSubmitTimesheet = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/timesheets/${id}/submit`, { method: 'PUT', headers: headers() });
      if (!res.ok) throw new Error('Onaya gönderilemedi');
      showSuccess('Onaya gönderildi');
      fetchMyTimesheets();
    } catch (e) { showError(e.message); }
  };

  const handleBulkSubmit = async () => {
    const draftIds = myTimesheets.filter(t => t.status === 'DRAFT').map(t => t.id);
    if (draftIds.length === 0) return;
    try {
      const res = await fetch(`${API_BASE}/timesheets/bulk-submit`, { method: 'PUT', headers: headers(), body: JSON.stringify(draftIds) });
      if (!res.ok) throw new Error('Toplu gönderim başarısız');
      showSuccess(`${draftIds.length} giriş onaya gönderildi`);
      fetchMyTimesheets();
    } catch (e) { showError(e.message); }
  };

  // When project changes in timesheet form, load its milestones
  const handleTimesheetProjectChange = async (projectId) => {
    setTimesheetForm(f => ({ ...f, projectId, milestoneId: '', employeeId: '' }));
    if (!projectId) { setAvailableMilestones([]); setProjectTeamEmployees([]); return; }
    try {
      const [msRes, teamRes] = await Promise.all([
        fetch(`${API_BASE}/projects/${projectId}/milestones`, { headers: headers() }),
        fetch(`${API_BASE}/projects/${projectId}/team`, { headers: headers() }),
      ]);
      if (msRes.ok) setAvailableMilestones(await msRes.json());
      if (teamRes.ok) setProjectTeamEmployees(await teamRes.json());
    } catch (e) { setAvailableMilestones([]); setProjectTeamEmployees([]); }
  };

  // ─── Approval Actions ──────────────────────────────
  const handleApprove = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/timesheets/${id}/approve?approvedBy=Yönetici`, { method: 'PUT', headers: headers() });
      if (!res.ok) throw new Error('Onaylama başarısız');
      showSuccess('Efor onaylandı');
      fetchPendingApprovals();
    } catch (e) { showError(e.message); }
  };

  const handleReject = async () => {
    if (!rejectingEntryId) return;
    try {
      const res = await fetch(`${API_BASE}/timesheets/${rejectingEntryId}/reject?approvedBy=Yönetici`, {
        method: 'PUT', headers: headers(), body: JSON.stringify({ rejectionReason }),
      });
      if (!res.ok) throw new Error('Ret işlemi başarısız');
      showSuccess('Efor reddedildi');
      setIsRejectModalOpen(false);
      setRejectingEntryId(null);
      setRejectionReason('');
      fetchPendingApprovals();
    } catch (e) { showError(e.message); }
  };

  const handleBulkApprove = async () => {
    if (selectedApprovalIds.length === 0) return;
    try {
      const res = await fetch(`${API_BASE}/timesheets/bulk-approve?approvedBy=Yönetici`, { method: 'PUT', headers: headers(), body: JSON.stringify(selectedApprovalIds) });
      if (!res.ok) throw new Error('Toplu onay başarısız');
      showSuccess(`${selectedApprovalIds.length} giriş onaylandı`);
      setSelectedApprovalIds([]);
      fetchPendingApprovals();
    } catch (e) { showError(e.message); }
  };

  const toggleApprovalSelection = (id) => {
    setSelectedApprovalIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  // ─── Activity Report ───────────────────────────────
  const handleGenerateReport = async () => {
    if (!selectedDashboardProjectId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/timesheets/projects/${selectedDashboardProjectId}/reports/generate?month=${reportMonth}&year=${reportYear}&generatedBy=Sistem`,
        { method: 'POST', headers: headers() }
      );
      if (!res.ok) throw new Error('Rapor oluşturulamadı');
      const data = await res.json();
      setActivityReport(data);
      setIsReportModalOpen(true);
      showSuccess('Faaliyet raporu oluşturuldu');
    } catch (e) { showError(e.message); }
    finally { setLoading(false); }
  };

  // ─── Computed ───────────────────────────────────────
  const filteredProjects = projects.filter(p => {
    const matchSearch = !projectSearch ||
      p.title?.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.customerName?.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.projectNo?.toLowerCase().includes(projectSearch.toLowerCase());
    const matchStatus = !statusFilter || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const myAssignedProjects = projects.filter(p => {
    if (!timesheetEmployeeId) return true;
    return true; // All projects shown in dropdown; backend validates team membership
  });

  const totalWeeklyHours = myTimesheets
    .filter(t => t.status !== 'REJECTED')
    .reduce((sum, t) => sum + (t.hoursWorked || 0), 0);

  // ─── Render ─────────────────────────────────────────
  return (
    <div className="dashboard-root">
      <Sidebar />
      <div className="stock-container">
        {/* Header */}
        <header className="stock-header">
          <div className="stock-header__inner">
            <div className="stock-header__left">
              <div className="stock-header__icon"><FolderKanbanIcon size={28} /></div>
              <div>
                <h1 className="stock-title">Proje & Zaman Yönetimi</h1>
                <p className="stock-subtitle">Projeler, efor takibi ve kârlılık analizi</p>
              </div>
            </div>
          </div>
        </header>

        {/* Alerts */}
        {error && (
          <div className="alert alert--error" style={{ margin: '0 24px' }}>
            <AlertCircleIcon size={18} /><span>{error}</span>
            <button className="alert-close" onClick={() => setError('')}><XIcon size={16} /></button>
          </div>
        )}
        {success && (
          <div className="alert alert--success" style={{ margin: '0 24px' }}>
            <CheckCircleIcon size={18} /><span>{success}</span>
            <button className="alert-close" onClick={() => setSuccess('')}><XIcon size={16} /></button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="loading-state" style={{ padding: '40px' }}>
            <LoaderIcon size={32} className="spinner" />
            <span style={{ color: '#94A3B8', marginTop: '12px' }}>Yükleniyor...</span>
          </div>
        )}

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

        {/* ═══ TAB 1: PROJELER ══════════════════════════════════════ */}
        {activeTab === 'projects' && !loading && (
          <main className="stock-main">
            <div className="stock-toolbar">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="stock-search" style={{ minWidth: '260px' }}>
                  <SearchIcon size={20} className="stock-search__icon" />
                  <input value={projectSearch} onChange={e => setProjectSearch(e.target.value)}
                    placeholder="Proje adı, müşteri veya no ara..." className="stock-search__input" />
                </div>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                  className="form-input" style={{ width: '180px', padding: '8px 12px', fontSize: '13px' }}>
                  <option value="">Tüm Durumlar</option>
                  {Object.entries(STATUS_COLORS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
              <button onClick={() => { setEditingProject(null); setProjectForm(emptyProjectForm); setIsProjectModalOpen(true); }}
                className="btn-add-stock">
                <PlusIcon size={20} /><span>Yeni Proje</span>
              </button>
            </div>

            <div className="stock-table-container">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th>Proje No</th>
                    <th>Başlık</th>
                    <th>Müşteri</th>
                    <th>Durum</th>
                    <th>Bütçe</th>
                    <th>Gerçekleşen</th>
                    <th>Kâr %</th>
                    <th>Yönetici</th>
                    <th>Ekip</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.length === 0 ? (
                    <tr><td colSpan={10} className="stock-table__empty">Proje bulunamadı</td></tr>
                  ) : filteredProjects.map(p => {
                    const st = STATUS_COLORS[p.status] || STATUS_COLORS.PLANNING;
                    return (
                      <tr key={p.id}>
                        <td><span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '2px 8px', borderRadius: '6px', fontSize: '13px' }}>{p.projectNo}</span></td>
                        <td style={{ fontWeight: '500', color: '#F1F5F9' }}>{p.title}</td>
                        <td>{p.customerName}</td>
                        <td><span style={{ background: st.bg, color: st.color, padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>{st.label}</span></td>
                        <td style={{ fontWeight: '500' }}>{p.budget ? `₺${Number(p.budget).toLocaleString('tr-TR')}` : '-'}</td>
                        <td style={{ fontWeight: '500' }}>{p.totalActualCost ? `₺${Number(p.totalActualCost).toLocaleString('tr-TR')}` : '₺0'}</td>
                        <td><span style={{ color: p.profitMargin >= 0 ? '#22C55E' : '#EF4444', fontWeight: '600' }}>{p.profitMargin != null ? `%${Number(p.profitMargin).toFixed(1)}` : '-'}</span></td>
                        <td>{p.projectManagerName || '-'}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span
                              onClick={() => openProjectDetail(p)}
                              style={{ cursor: 'pointer', background: 'rgba(20,184,166,0.12)', color: '#5EEAD4', padding: '4px 10px', borderRadius: '16px', fontSize: '12px', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              title="Ekip detayını gör"
                            >
                              <UsersIcon size={12} />{p.teamSize || 0} kişi
                            </span>
                            <button
                              onClick={async () => { setSelectedProject(p); await fetchProjectDetail(p.id); setTeamForm(emptyTeamForm); setIsTeamModalOpen(true); }}
                              className="stock-action-btn stock-action-btn--increase"
                              style={{ width: '24px', height: '24px', borderRadius: '50%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                              title="Ekip üyesi ekle"
                            >
                              <UserPlusIcon size={12} />
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="stock-actions">
                            <button onClick={() => openProjectDetail(p)} className="stock-action-btn stock-action-btn--edit" title="Detay"><EyeIcon size={14} /></button>
                            <button onClick={() => openEditProject(p)} className="stock-action-btn stock-action-btn--edit" title="Düzenle"><Edit2Icon size={14} /></button>
                            <button onClick={() => handleDeleteProject(p.id)} className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }} title="Sil"><Trash2Icon size={14} /></button>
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

        {/* ═══ TAB 2: ZAMAN ÇİZELGESİ ══════════════════════════════ */}
        {activeTab === 'timesheet' && !loading && (
          <main className="stock-main">
            <div className="stock-toolbar" style={{ flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select value={timesheetEmployeeId} onChange={e => setTimesheetEmployeeId(e.target.value)}
                  className="form-input" style={{ width: '220px', padding: '8px 12px', fontSize: '13px' }}>
                  <option value="">Çalışan Seçin</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                  ))}
                </select>
                <input type="date" value={tsStartDate} onChange={e => setTsStartDate(e.target.value)}
                  className="form-input" style={{ width: '150px', padding: '8px 12px', fontSize: '13px' }} />
                <input type="date" value={tsEndDate} onChange={e => setTsEndDate(e.target.value)}
                  className="form-input" style={{ width: '150px', padding: '8px 12px', fontSize: '13px' }} />
                <button onClick={() => timesheetEmployeeId ? fetchMyTimesheets() : fetchAllTimesheets()}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(20,184,166,0.3)', background: 'rgba(20,184,166,0.1)', color: '#5EEAD4', cursor: 'pointer', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <SearchIcon size={14} /> Filtrele
                </button>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div style={{ background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.3)', borderRadius: '10px', padding: '8px 16px', fontSize: '13px', color: '#5EEAD4', fontWeight: '600' }}>
                  <ClockIcon size={14} style={{ display: 'inline', marginRight: '6px' }} />
                  Toplam: {totalWeeklyHours.toFixed(1)} saat
                </div>
                {myTimesheets.some(t => t.status === 'DRAFT') && (
                  <button onClick={handleBulkSubmit}
                    style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)', color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
                    <SendIcon size={14} /> Tümünü Onaya Gönder
                  </button>
                )}
                <button onClick={() => { setTimesheetForm({ ...emptyTimesheetForm, employeeId: timesheetEmployeeId }); setIsTimesheetModalOpen(true); }}
                  className="btn-add-stock">
                  <PlusIcon size={20} /><span>Efor Gir</span>
                </button>
              </div>
            </div>

            <div className="stock-table-container">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th>Tarih</th>
                    <th>Proje</th>
                    <th>Aşama</th>
                    <th>Saat</th>
                    <th>Açıklama</th>
                    <th>Maliyet</th>
                    <th>Durum</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {myTimesheets.length === 0 ? (
                    <tr><td colSpan={8} className="stock-table__empty">Efor girişi bulunamadı</td></tr>
                  ) : myTimesheets.map(t => {
                    const st = TIMESHEET_STATUS[t.status] || TIMESHEET_STATUS.DRAFT;
                    return (
                      <tr key={t.id}>
                        <td style={{ fontWeight: '500' }}>{t.workDate}</td>
                        <td style={{ color: '#5EEAD4', fontWeight: '500' }}>{t.projectTitle || '-'}</td>
                        <td>{t.milestoneName || '-'}</td>
                        <td style={{ fontWeight: '600', color: '#F1F5F9' }}>{t.hoursWorked}</td>
                        <td style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description || '-'}</td>
                        <td style={{ fontWeight: '500' }}>{t.totalCost ? `₺${Number(t.totalCost).toLocaleString('tr-TR')}` : '-'}</td>
                        <td><span style={{ background: st.bg, color: st.color, padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>{st.label}</span></td>
                        <td>
                          <div className="stock-actions">
                            {t.status === 'DRAFT' && (
                              <>
                                <button onClick={() => handleSubmitTimesheet(t.id)} className="stock-action-btn stock-action-btn--increase" title="Onaya Gönder"><SendIcon size={14} /></button>
                                <button onClick={() => handleDeleteTimesheet(t.id)} className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }} title="Sil"><Trash2Icon size={14} /></button>
                              </>
                            )}
                            {t.status === 'REJECTED' && (
                              <span style={{ fontSize: '11px', color: '#EF4444' }} title={t.rejectionReason}>Red sebebi: {t.rejectionReason || '-'}</span>
                            )}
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

        {/* ═══ TAB 3: ONAY MERKEZİ ═════════════════════════════════ */}
        {activeTab === 'approvals' && !loading && (
          <main className="stock-main">
            <div className="stock-toolbar">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                {isAdmin ? (
                  <span style={{ fontSize: '13px', color: '#5EEAD4', background: 'rgba(94,234,212,0.1)', padding: '6px 14px', borderRadius: '8px', fontWeight: '500' }}>
                    Tüm onay bekleyen girişler görüntüleniyor (Admin)
                  </span>
                ) : (
                  <>
                    <span style={{ fontSize: '13px', color: '#94A3B8', padding: '6px 0' }}>
                      {approvalManagerId
                        ? `${employees.find(e => String(e.id) === String(approvalManagerId))?.firstName ?? ''} ${employees.find(e => String(e.id) === String(approvalManagerId))?.lastName ?? ''} — onay bekleyen girişler`
                        : 'Hesabınıza ait çalışan kaydı bulunamadı'}
                    </span>
                    <button onClick={fetchPendingApprovals} className="stock-action-btn stock-action-btn--edit" style={{ padding: '8px 16px' }} title="Yenile">
                      <SearchIcon size={16} />
                    </button>
                  </>
                )}
              </div>
              {selectedApprovalIds.length > 0 && (
                <button onClick={handleBulkApprove}
                  className="btn-add-stock" style={{ background: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)' }}>
                  <CheckIcon size={20} /><span>Seçilenleri Onayla ({selectedApprovalIds.length})</span>
                </button>
              )}
            </div>

            <div className="stock-table-container">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}><input type="checkbox"
                      checked={pendingApprovals.length > 0 && selectedApprovalIds.length === pendingApprovals.length}
                      onChange={() => {
                        if (selectedApprovalIds.length === pendingApprovals.length) setSelectedApprovalIds([]);
                        else setSelectedApprovalIds(pendingApprovals.map(p => p.id));
                      }} style={{ accentColor: '#14B8A6' }} /></th>
                    <th>Çalışan</th>
                    <th>Proje</th>
                    <th>Aşama</th>
                    <th>Tarih</th>
                    <th>Saat</th>
                    <th>Açıklama</th>
                    <th>Maliyet</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingApprovals.length === 0 ? (
                    <tr><td colSpan={9} className="stock-table__empty">
                      {isAdmin ? 'Onay bekleyen giriş yok' : (approvalManagerId ? 'Onay bekleyen giriş yok' : 'Hesabınıza ait çalışan kaydı bulunamadı')}
                    </td></tr>
                  ) : pendingApprovals.map(t => (
                    <tr key={t.id}>
                      <td><input type="checkbox" checked={selectedApprovalIds.includes(t.id)}
                        onChange={() => toggleApprovalSelection(t.id)} style={{ accentColor: '#14B8A6' }} /></td>
                      <td style={{ fontWeight: '500', color: '#F1F5F9' }}>{t.employeeName}</td>
                      <td style={{ color: '#5EEAD4' }}>{t.projectTitle || '-'}</td>
                      <td>{t.milestoneName || '-'}</td>
                      <td>{t.workDate}</td>
                      <td style={{ fontWeight: '600' }}>{t.hoursWorked}</td>
                      <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description || '-'}</td>
                      <td style={{ fontWeight: '500' }}>{t.totalCost ? `₺${Number(t.totalCost).toLocaleString('tr-TR')}` : '-'}</td>
                      <td>
                        <div className="stock-actions">
                          <button onClick={() => handleApprove(t.id)} className="stock-action-btn stock-action-btn--increase" title="Onayla"><CheckIcon size={14} /></button>
                          <button onClick={() => { setRejectingEntryId(t.id); setRejectionReason(''); setIsRejectModalOpen(true); }}
                            className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }} title="Reddet"><XCircleIcon size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </main>
        )}

        {/* ═══ TAB 4: KÂRLILIK ANALİZİ ═════════════════════════════ */}
        {activeTab === 'profitability' && !loading && (
          <main className="stock-main">
            <div className="stock-toolbar" style={{ flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select value={selectedDashboardProjectId} onChange={e => setSelectedDashboardProjectId(e.target.value)}
                  className="form-input" style={{ width: '280px', padding: '8px 12px', fontSize: '13px' }}>
                  <option value="">Proje Seçin</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.projectNo} - {p.title}</option>
                  ))}
                </select>
                {selectedDashboardProjectId && (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <select value={reportMonth} onChange={e => setReportMonth(Number(e.target.value))}
                      className="form-input" style={{ width: '100px', padding: '8px 12px', fontSize: '13px' }}>
                      {[...Array(12)].map((_, i) => <option key={i+1} value={i+1}>{i+1}. Ay</option>)}
                    </select>
                    <input type="number" value={reportYear} onChange={e => setReportYear(Number(e.target.value))}
                      className="form-input" style={{ width: '90px', padding: '8px 12px', fontSize: '13px' }} />
                    <button onClick={handleGenerateReport} className="btn-add-stock" style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)' }}>
                      <SparklesIcon size={18} /><span>Faaliyet Raporu</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {dashboardData && (
              <div style={{ padding: '0 24px' }}>
                {/* KPI Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                  {[
                    { label: 'Toplam Bütçe', value: `₺${Number(dashboardData.budget || 0).toLocaleString('tr-TR')}`, icon: DollarSignIcon, color: '#14B8A6' },
                    { label: 'Gerçekleşen Maliyet', value: `₺${Number(dashboardData.totalActualCost || 0).toLocaleString('tr-TR')}`, icon: TrendingUpIcon, color: '#F59E0B', subtitle: 'Onaylı efor × saat ücreti' },
                    { label: 'Kâr Marjı', value: `%${Number(dashboardData.profitMargin || 0).toFixed(1)}`, icon: TargetIcon, color: (dashboardData.profitMargin || 0) >= 0 ? '#22C55E' : '#EF4444' },
                    { label: 'Toplam Saat', value: `${Number(dashboardData.totalApprovedHours || 0).toFixed(1)} saat`, icon: ClockIcon, color: '#8B5CF6' },
                    { label: 'Ekip Boyutu', value: `${dashboardData.teamSize || 0} kişi`, icon: UsersIcon, color: '#06B6D4' },
                    { label: 'Milestone İlerleme', value: `%${Number(dashboardData.milestoneProgressPercent || 0).toFixed(0)}`, icon: FlagIcon, color: '#F97316' },
                  ].map((kpi, idx) => (
                    <div key={idx} style={{ background: '#1E293B', border: '1px solid rgba(148,163,184,0.1)', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <kpi.icon size={18} style={{ color: kpi.color }} />
                        <span style={{ fontSize: '12px', color: '#94A3B8', textTransform: 'uppercase', fontWeight: '600' }}>{kpi.label}</span>
                      </div>
                      <span style={{ fontSize: '24px', fontWeight: '700', color: kpi.color }}>{kpi.value}</span>
                      {kpi.subtitle && <span style={{ fontSize: '11px', color: '#64748B' }}>{kpi.subtitle}</span>}
                    </div>
                  ))}
                </div>

                {/* Budget vs Actual Bar */}
                <div style={{ background: '#1E293B', border: '1px solid rgba(148,163,184,0.1)', borderRadius: '12px', padding: '24px', marginBottom: '24px' }}>
                  <h3 style={{ color: '#F1F5F9', fontSize: '16px', fontWeight: '600', marginBottom: '20px' }}>Bütçe vs Gerçekleşen Maliyet</h3>
                  {(() => {
                    const budget = Number(dashboardData.budget || 0);
                    const actual = Number(dashboardData.totalActualCost || 0);
                    const max = Math.max(budget, actual, 1);
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontSize: '13px', color: '#94A3B8' }}>Bütçe</span>
                            <span style={{ fontSize: '13px', color: '#14B8A6', fontWeight: '600' }}>₺{budget.toLocaleString('tr-TR')}</span>
                          </div>
                          <div style={{ height: '28px', background: 'rgba(148,163,184,0.08)', borderRadius: '8px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${(budget/max)*100}%`, background: 'linear-gradient(90deg, #14B8A6, #5EEAD4)', borderRadius: '8px', transition: 'width 0.5s ease' }} />
                          </div>
                        </div>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontSize: '13px', color: '#94A3B8' }}>Gerçekleşen</span>
                            <span style={{ fontSize: '13px', color: '#F59E0B', fontWeight: '600' }}>₺{actual.toLocaleString('tr-TR')}</span>
                          </div>
                          <div style={{ height: '28px', background: 'rgba(148,163,184,0.08)', borderRadius: '8px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${(actual/max)*100}%`, background: 'linear-gradient(90deg, #F59E0B, #FBBF24)', borderRadius: '8px', transition: 'width 0.5s ease' }} />
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Team Cost Breakdown */}
                {dashboardData.teamCostBreakdown && dashboardData.teamCostBreakdown.length > 0 && (
                  <div style={{ background: '#1E293B', border: '1px solid rgba(148,163,184,0.1)', borderRadius: '12px', padding: '24px', marginBottom: '24px' }}>
                    <h3 style={{ color: '#F1F5F9', fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Ekip Maliyet Dağılımı</h3>
                    <div className="stock-table-container" style={{ border: 'none' }}>
                      <table className="stock-table">
                        <thead><tr><th>Çalışan</th><th>Toplam Saat</th><th>Toplam Maliyet</th></tr></thead>
                        <tbody>
                          {dashboardData.teamCostBreakdown.map((tc, idx) => (
                            <tr key={idx}>
                              <td style={{ fontWeight: '500', color: '#F1F5F9' }}>{tc.employeeName}</td>
                              <td>{Number(tc.totalHours).toFixed(1)} saat</td>
                              <td style={{ fontWeight: '600', color: '#F59E0B' }}>₺{Number(tc.totalCost).toLocaleString('tr-TR')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Milestone Progress */}
                {dashboardData.milestones && dashboardData.milestones.length > 0 && (
                  <div style={{ background: '#1E293B', border: '1px solid rgba(148,163,184,0.1)', borderRadius: '12px', padding: '24px', marginBottom: '24px' }}>
                    <h3 style={{ color: '#F1F5F9', fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Kilometre Taşları İlerleme</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {dashboardData.milestones.map((ms, idx) => {
                        const msSt = MILESTONE_STATUS[ms.status] || MILESTONE_STATUS.NOT_STARTED;
                        const progress = ms.status === 'COMPLETED' ? 100 : ms.status === 'IN_PROGRESS' ? 50 : 0;
                        return (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <span style={{ minWidth: '180px', fontSize: '13px', color: '#E2E8F0', fontWeight: '500' }}>{ms.name}</span>
                            <div style={{ flex: 1, height: '10px', background: 'rgba(148,163,184,0.1)', borderRadius: '5px', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${progress}%`, background: msSt.color, borderRadius: '5px', transition: 'width 0.3s ease' }} />
                            </div>
                            <select value={ms.status} onChange={async (e) => {
                              const newStatus = e.target.value;
                              try {
                                const res = await fetch(`${API_BASE}/projects/${selectedDashboardProjectId}/milestones/${ms.id}`, {
                                  method: 'PUT', headers: headers(),
                                  body: JSON.stringify({ name: ms.name, status: newStatus }),
                                });
                                if (!res.ok) throw new Error();
                                showSuccess('Aşama durumu güncellendi');
                                fetchDashboard(selectedDashboardProjectId);
                              } catch { showError('Durum güncellenemedi'); }
                            }}
                              style={{ background: msSt.bg, color: msSt.color, padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600', border: `1px solid ${msSt.color}30`, cursor: 'pointer', minWidth: '110px' }}>
                              {Object.entries(MILESTONE_STATUS).map(([k, v]) => (
                                <option key={k} value={k} style={{ background: '#1E293B', color: '#E2E8F0' }}>{v.label}</option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!dashboardData && !loading && (
              <div style={{ textAlign: 'center', padding: '60px 24px', color: '#64748B' }}>
                <BarChart3Icon size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                <p>Kârlılık analizini görmek için bir proje seçin</p>
              </div>
            )}
          </main>
        )}

        {/* ═══ MODAL: Project Create/Edit ═══════════════════════════ */}
        {isProjectModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content modal-content--large" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">{editingProject ? 'Projeyi Düzenle' : 'Yeni Proje Oluştur'}</h2>
                <button onClick={() => { setIsProjectModalOpen(false); setEditingProject(null); }} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Proje Başlığı *</label>
                    <input value={projectForm.title} onChange={e => setProjectForm(f => ({ ...f, title: e.target.value }))}
                      className="form-input" placeholder="Proje başlığı" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Müşteri Adı *</label>
                    <input value={projectForm.customerName} onChange={e => setProjectForm(f => ({ ...f, customerName: e.target.value }))}
                      className="form-input" placeholder="Müşteri adı" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Müşteri İletişim</label>
                    <input value={projectForm.customerContactInfo} onChange={e => setProjectForm(f => ({ ...f, customerContactInfo: e.target.value }))}
                      className="form-input" placeholder="Telefon / Email" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bütçe (₺)</label>
                    <input type="number" value={projectForm.budget} onChange={e => setProjectForm(f => ({ ...f, budget: e.target.value }))}
                      className="form-input" placeholder="100000" min="0" step="1000" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Başlangıç Tarihi</label>
                    <input type="date" value={projectForm.startDate} onChange={e => setProjectForm(f => ({ ...f, startDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bitiş Tarihi</label>
                    <input type="date" value={projectForm.endDate} onChange={e => setProjectForm(f => ({ ...f, endDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Faturalandırma Tipi *</label>
                    <select value={projectForm.billingType} onChange={e => setProjectForm(f => ({ ...f, billingType: e.target.value }))}
                      className="form-input">
                      <option value="FIXED_PRICE">Sabit Fiyat</option>
                      <option value="TIME_AND_MATERIAL">Saat Bazlı (T&M)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Durum</label>
                    <select value={projectForm.status} onChange={e => setProjectForm(f => ({ ...f, status: e.target.value }))}
                      className="form-input">
                      {Object.entries(STATUS_COLORS).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Proje Yöneticisi</label>
                    <select value={projectForm.projectManagerId}
                      onChange={e => {
                        const emp = employees.find(em => em.id === Number(e.target.value));
                        setProjectForm(f => ({
                          ...f,
                          projectManagerId: e.target.value,
                          projectManagerName: emp ? `${emp.firstName} ${emp.lastName}` : '',
                        }));
                      }}
                      className="form-input">
                      <option value="">Seçiniz</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-group--full">
                    <label className="form-label">Açıklama</label>
                    <textarea value={projectForm.description} onChange={e => setProjectForm(f => ({ ...f, description: e.target.value }))}
                      rows={3} className="form-input" style={{ resize: 'none' }} placeholder="Proje açıklaması..." />
                  </div>
                </div>
                <div className="modal-actions">
                  <button onClick={() => { setIsProjectModalOpen(false); setEditingProject(null); }} className="btn-cancel">İptal</button>
                  <button onClick={editingProject ? handleUpdateProject : handleCreateProject}
                    disabled={!projectForm.title || !projectForm.customerName}
                    className="btn-submit">{editingProject ? 'Güncelle' : 'Oluştur'}</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Project Detail ═══════════════════════════════ */}
        {isProjectDetailOpen && selectedProject && (
          <div className="modal-overlay">
            <div className="modal-content modal-content--large" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
              <div className="modal-header">
                <h2 className="modal-title">{selectedProject.projectNo} - {selectedProject.title}</h2>
                <button onClick={() => setIsProjectDetailOpen(false)} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div style={{ padding: '24px' }}>
                {/* Project Info */}
                <div className="detail-section">
                  <h3 className="detail-section__title">Proje Bilgileri</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <div className="detail-item__icon"><UsersIcon size={18} /></div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Müşteri</span>
                        <span className="detail-item__value">{selectedProject.customerName}</span>
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-item__icon"><DollarSignIcon size={18} /></div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Bütçe</span>
                        <span className="detail-item__value detail-item__value--highlight">{selectedProject.budget ? `₺${Number(selectedProject.budget).toLocaleString('tr-TR')}` : '-'}</span>
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-item__icon"><CalendarIcon size={18} /></div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Süre</span>
                        <span className="detail-item__value">{selectedProject.startDate || '?'} — {selectedProject.endDate || '?'}</span>
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-item__icon"><TargetIcon size={18} /></div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Kâr Marjı</span>
                        <span className="detail-item__value" style={{ color: (selectedProject.profitMargin || 0) >= 0 ? '#22C55E' : '#EF4444' }}>
                          %{Number(selectedProject.profitMargin || 0).toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Milestones */}
                <div className="detail-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 className="detail-section__title" style={{ marginBottom: 0 }}>Kilometre Taşları</h3>
                    <button onClick={() => { setEditingMilestone(null); setMilestoneForm(emptyMilestoneForm); setIsMilestoneModalOpen(true); }}
                      className="stock-action-btn stock-action-btn--increase" style={{ padding: '6px 14px', fontSize: '12px' }}>
                      <PlusIcon size={14} /> Aşama Ekle
                    </button>
                  </div>
                  {projectMilestones.length === 0 ? (
                    <p style={{ color: '#64748B', fontStyle: 'italic', fontSize: '13px' }}>Henüz aşama eklenmemiş</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {projectMilestones.map((ms, idx) => {
                        const msSt = MILESTONE_STATUS[ms.status] || MILESTONE_STATUS.NOT_STARTED;
                        return (
                          <div key={ms.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(30,41,59,0.5)', borderRadius: '8px', padding: '10px 16px' }}>
                            <span style={{ color: '#64748B', fontWeight: '600', fontSize: '12px', minWidth: '24px' }}>{idx + 1}</span>
                            <span style={{ flex: 1, color: '#E2E8F0', fontWeight: '500', fontSize: '14px' }}>{ms.name}</span>
                            <span style={{ background: msSt.bg, color: msSt.color, padding: '2px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600' }}>{msSt.label}</span>
                            <button onClick={() => openEditMilestone(ms)} className="stock-action-btn stock-action-btn--edit" style={{ width: '28px', height: '28px' }}><Edit2Icon size={12} /></button>
                            <button onClick={() => handleDeleteMilestone(ms.id)} className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', width: '28px', height: '28px' }}><Trash2Icon size={12} /></button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Team */}
                <div className="detail-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 className="detail-section__title" style={{ marginBottom: 0 }}>Proje Ekibi</h3>
                    <button onClick={() => { setTeamForm(emptyTeamForm); setIsTeamModalOpen(true); }}
                      className="stock-action-btn stock-action-btn--increase" style={{ padding: '6px 14px', fontSize: '12px' }}>
                      <UserPlusIcon size={14} /> Üye Ekle
                    </button>
                  </div>
                  {projectTeam.length === 0 ? (
                    <p style={{ color: '#64748B', fontStyle: 'italic', fontSize: '13px' }}>Henüz ekip üyesi eklenmemiş</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {projectTeam.map(tm => (
                        <div key={tm.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(30,41,59,0.5)', borderRadius: '8px', padding: '10px 16px' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(20,184,166,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <UsersIcon size={14} style={{ color: '#14B8A6' }} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <span style={{ color: '#E2E8F0', fontWeight: '500', fontSize: '14px' }}>{tm.employeeName}</span>
                            {tm.role && <span style={{ color: '#64748B', fontSize: '12px', marginLeft: '8px' }}>({tm.role})</span>}
                          </div>
                          <span style={{ fontSize: '12px', color: '#94A3B8' }}>₺{Number(tm.hourlyCost || 0).toFixed(0)}/saat</span>
                          <button onClick={() => handleRemoveTeamMember(tm.id)} className="stock-action-btn" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', width: '28px', height: '28px' }}><UserMinusIcon size={12} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Milestone Create/Edit ═════════════════════════ */}
        {isMilestoneModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">{editingMilestone ? 'Aşamayı Düzenle' : 'Yeni Aşama Ekle'}</h2>
                <button onClick={() => { setIsMilestoneModalOpen(false); setEditingMilestone(null); }} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Aşama Adı *</label>
                    <input value={milestoneForm.name} onChange={e => setMilestoneForm(f => ({ ...f, name: e.target.value }))}
                      className="form-input" placeholder="Örn: Analiz, Tasarım, Geliştirme" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sıra No</label>
                    <input type="number" value={milestoneForm.sortOrder} onChange={e => setMilestoneForm(f => ({ ...f, sortOrder: e.target.value }))}
                      className="form-input" placeholder="1" min="1" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Başlangıç</label>
                    <input type="date" value={milestoneForm.startDate} onChange={e => setMilestoneForm(f => ({ ...f, startDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bitiş</label>
                    <input type="date" value={milestoneForm.endDate} onChange={e => setMilestoneForm(f => ({ ...f, endDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Durum</label>
                    <select value={milestoneForm.status} onChange={e => setMilestoneForm(f => ({ ...f, status: e.target.value }))}
                      className="form-input">
                      {Object.entries(MILESTONE_STATUS).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-group--full">
                    <label className="form-label">Açıklama</label>
                    <textarea value={milestoneForm.description} onChange={e => setMilestoneForm(f => ({ ...f, description: e.target.value }))}
                      rows={2} className="form-input" style={{ resize: 'none' }} placeholder="Aşama açıklaması..." />
                  </div>
                </div>
                <div className="modal-actions">
                  <button onClick={() => { setIsMilestoneModalOpen(false); setEditingMilestone(null); }} className="btn-cancel">İptal</button>
                  <button onClick={editingMilestone ? handleUpdateMilestone : handleCreateMilestone}
                    disabled={!milestoneForm.name} className="btn-submit">{editingMilestone ? 'Güncelle' : 'Ekle'}</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Add Team Member ══════════════════════════════ */}
        {isTeamModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Ekip Üyesi Ekle</h2>
                <button onClick={() => setIsTeamModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Çalışan *</label>
                    <select value={teamForm.employeeId} onChange={e => setTeamForm(f => ({ ...f, employeeId: e.target.value }))}
                      className="form-input">
                      <option value="">Seçiniz</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} — {emp.position || 'Pozisyon belirtilmemiş'}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Rol</label>
                    <input value={teamForm.role} onChange={e => setTeamForm(f => ({ ...f, role: e.target.value }))}
                      className="form-input" placeholder="Örn: Frontend Developer, PM" />
                  </div>
                </div>
                {/* Maaş / saatlik maliyet bilgisi */}
                {(() => {
                  const emp = employees.find(em => String(em.id) === String(teamForm.employeeId));
                  if (!emp) return null;
                  const salary = Number(emp.salary || 0);
                  const hourlyRate = salary > 0 ? (salary / 160) : 0;
                  return (
                    <div style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(20,184,166,0.2)', borderRadius: '10px', padding: '12px 16px', marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span style={{ fontSize: '12px', color: '#94A3B8' }}>Aylık Maaş</span>
                        <p style={{ fontSize: '15px', fontWeight: '600', color: '#E2E8F0', margin: '2px 0 0 0' }}>₺{salary.toLocaleString('tr-TR')}</p>
                      </div>
                      <div style={{ textAlign: 'center', padding: '0 12px', color: '#64748B', fontSize: '18px' }}>÷ 160 =</div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '12px', color: '#94A3B8' }}>Saatlik Ücret</span>
                        <p style={{ fontSize: '15px', fontWeight: '700', color: '#5EEAD4', margin: '2px 0 0 0' }}>₺{hourlyRate.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/saat</p>
                      </div>
                    </div>
                  );
                })()}
                <div className="modal-actions">
                  <button onClick={() => setIsTeamModalOpen(false)} className="btn-cancel">İptal</button>
                  <button onClick={handleAddTeamMember} disabled={!teamForm.employeeId} className="btn-submit">Ekle</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Timesheet Entry ═════════════════════════════ */}
        {isTimesheetModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
              <div className="modal-header">
                <h2 className="modal-title">Efor Girişi</h2>
                <button onClick={() => setIsTimesheetModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Proje *</label>
                    <select value={timesheetForm.projectId} onChange={e => handleTimesheetProjectChange(e.target.value)}
                      className="form-input">
                      <option value="">Proje Seçin</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.projectNo} - {p.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Çalışan *</label>
                    <select value={timesheetForm.employeeId} onChange={e => setTimesheetForm(f => ({ ...f, employeeId: e.target.value }))}
                      className="form-input" disabled={!timesheetForm.projectId}>
                      <option value="">{!timesheetForm.projectId ? 'Önce proje seçin' : projectTeamEmployees.length === 0 ? 'Projede ekip üyesi yok' : 'Çalışan Seçin'}</option>
                      {projectTeamEmployees.map(tm => (
                        <option key={tm.id} value={tm.employeeId}>{tm.employeeName} {tm.role ? `(${tm.role})` : ''}</option>
                      ))}
                    </select>
                    {timesheetForm.projectId && projectTeamEmployees.length === 0 && (
                      <p style={{ fontSize: '12px', color: '#F59E0B', marginTop: '4px' }}>Bu projeye henüz ekip üyesi eklenmemiş. Proje detayından ekip üyesi ekleyin.</p>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Aşama</label>
                    <select value={timesheetForm.milestoneId} onChange={e => setTimesheetForm(f => ({ ...f, milestoneId: e.target.value }))}
                      className="form-input" disabled={!timesheetForm.projectId}>
                      <option value="">{!timesheetForm.projectId ? 'Önce proje seçin' : availableMilestones.length === 0 ? 'Aşama yok' : 'Seçiniz (opsiyonel)'}</option>
                      {availableMilestones.map(ms => (
                        <option key={ms.id} value={ms.id}>{ms.name}</option>
                      ))}
                    </select>
                    {timesheetForm.projectId && !showNewMilestoneInput && (
                      <button type="button" onClick={() => setShowNewMilestoneInput(true)}
                        style={{ marginTop: '6px', background: 'none', border: 'none', color: '#10b981', cursor: 'pointer', fontSize: '13px', padding: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <PlusIcon size={14} /> Yeni aşama ekle
                      </button>
                    )}
                    {showNewMilestoneInput && (
                      <div style={{ marginTop: '8px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="text" value={newMilestoneName} onChange={e => setNewMilestoneName(e.target.value)}
                          className="form-input" style={{ flex: 1 }} placeholder="Aşama adı" autoFocus
                          onKeyDown={e => {
                            if (e.key === 'Enter' && newMilestoneName.trim()) {
                              e.preventDefault();
                              fetch(`${API_BASE}/projects/${timesheetForm.projectId}/milestones`, {
                                method: 'POST', headers: headers(),
                                body: JSON.stringify({ name: newMilestoneName.trim(), status: 'NOT_STARTED' }),
                              })
                                .then(res => { if (!res.ok) throw new Error(); return res.json(); })
                                .then(ms => {
                                  setAvailableMilestones(prev => [...prev, ms]);
                                  setTimesheetForm(f => ({ ...f, milestoneId: String(ms.id) }));
                                  setNewMilestoneName(''); setShowNewMilestoneInput(false);
                                  showSuccess('Aşama eklendi');
                                })
                                .catch(() => showError('Aşama eklenemedi'));
                            }
                            if (e.key === 'Escape') { setNewMilestoneName(''); setShowNewMilestoneInput(false); }
                          }} />
                        <button type="button" onClick={() => {
                          if (!newMilestoneName.trim()) return;
                          fetch(`${API_BASE}/projects/${timesheetForm.projectId}/milestones`, {
                            method: 'POST', headers: headers(),
                            body: JSON.stringify({ name: newMilestoneName.trim(), status: 'NOT_STARTED' }),
                          })
                            .then(res => { if (!res.ok) throw new Error(); return res.json(); })
                            .then(ms => {
                              setAvailableMilestones(prev => [...prev, ms]);
                              setTimesheetForm(f => ({ ...f, milestoneId: String(ms.id) }));
                              setNewMilestoneName(''); setShowNewMilestoneInput(false);
                              showSuccess('Aşama eklendi');
                            })
                            .catch(() => showError('Aşama eklenemedi'));
                        }}
                          style={{ padding: '7px 14px', borderRadius: '6px', border: 'none', background: '#10b981', color: '#fff', cursor: 'pointer', fontSize: '13px' }}
                          disabled={!newMilestoneName.trim()}>Ekle</button>
                        <button type="button" onClick={() => { setNewMilestoneName(''); setShowNewMilestoneInput(false); }}
                          style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #374151', background: 'transparent', color: '#9ca3af', cursor: 'pointer', fontSize: '13px' }}>İptal</button>
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tarih *</label>
                    <input type="date" value={timesheetForm.workDate} onChange={e => setTimesheetForm(f => ({ ...f, workDate: e.target.value }))}
                      className="form-input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Saat *</label>
                    <input type="number" value={timesheetForm.hoursWorked} onChange={e => setTimesheetForm(f => ({ ...f, hoursWorked: e.target.value }))}
                      className="form-input" placeholder="8" min="0.25" max="24" step="0.25" />
                  </div>
                  <div className="form-group form-group--full">
                    <label className="form-label">Açıklama</label>
                    <textarea value={timesheetForm.description} onChange={e => setTimesheetForm(f => ({ ...f, description: e.target.value }))}
                      rows={3} className="form-input" style={{ resize: 'none' }} placeholder="Bugün ne iş yaptınız? (Ay sonu raporu için kullanılır)" />
                  </div>
                </div>
                {/* ─── Maliyet Önizleme ─── */}
                {(() => {
                  const selectedTeamMember = projectTeamEmployees.find(tm => String(tm.employeeId) === String(timesheetForm.employeeId));
                  const hourlyCost = selectedTeamMember?.hourlyCost || 0;
                  const hours = Number(timesheetForm.hoursWorked) || 0;
                  const estimatedCost = hourlyCost * hours;
                  const selectedProj = projects.find(p => String(p.id) === String(timesheetForm.projectId));
                  const projectBudget = Number(selectedProj?.budget || 0);
                  const currentCost = Number(selectedProj?.totalActualCost || 0);
                  const wouldExceed = projectBudget > 0 && (currentCost + estimatedCost) > projectBudget;

                  if (!timesheetForm.employeeId || !timesheetForm.hoursWorked) return null;

                  return (
                    <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(20,184,166,0.2)', borderRadius: '10px', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <DollarSignIcon size={16} style={{ color: '#5EEAD4' }} />
                          <span style={{ fontSize: '13px', color: '#94A3B8' }}>Tahmini Maliyet</span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '18px', fontWeight: '700', color: '#5EEAD4' }}>₺{estimatedCost.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                          <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>
                            {hours} saat × ₺{Number(hourlyCost).toLocaleString('tr-TR')}/saat
                          </span>
                        </div>
                      </div>
                      {wouldExceed && (
                        <div style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                          <AlertCircleIcon size={18} style={{ color: '#FBBF24', flexShrink: 0, marginTop: '2px' }} />
                          <div>
                            <p style={{ fontSize: '13px', color: '#FBBF24', fontWeight: '600', margin: 0 }}>Bütçe aşımı uyarısı!</p>
                            <p style={{ fontSize: '12px', color: '#94A3B8', margin: '4px 0 0 0' }}>
                              Bu efor girişi ile toplam maliyet <strong style={{ color: '#FBBF24' }}>₺{(currentCost + estimatedCost).toLocaleString('tr-TR')}</strong> olacak.
                              Proje bütçesi: <strong style={{ color: '#5EEAD4' }}>₺{projectBudget.toLocaleString('tr-TR')}</strong>.
                              Yine de kaydedebilirsiniz.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
                <div className="modal-actions">
                  <button onClick={() => setIsTimesheetModalOpen(false)} className="btn-cancel">İptal</button>
                  <button onClick={handleCreateTimesheet}
                    disabled={!timesheetForm.projectId || !timesheetForm.employeeId || !timesheetForm.workDate || !timesheetForm.hoursWorked}
                    className="btn-submit">Kaydet</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Reject Reason ═══════════════════════════════ */}
        {isRejectModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h2 className="modal-title">Efor Girişini Reddet</h2>
                <button onClick={() => setIsRejectModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div className="modal-form">
                <div className="form-group">
                  <label className="form-label">Red Sebebi</label>
                  <textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)}
                    rows={3} className="form-input" style={{ resize: 'none' }} placeholder="Red sebebini açıklayın..." />
                </div>
                <div className="modal-actions">
                  <button onClick={() => setIsRejectModalOpen(false)} className="btn-cancel">İptal</button>
                  <button onClick={handleReject} className="btn-submit" style={{ background: 'linear-gradient(135deg, #EF4444, #DC2626)' }}>Reddet</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MODAL: Activity Report ═════════════════════════════ */}
        {isReportModalOpen && activityReport && (
          <div className="modal-overlay">
            <div className="modal-content modal-content--large" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
              <div className="modal-header">
                <h2 className="modal-title">
                  <SparklesIcon size={20} style={{ display: 'inline', marginRight: '8px', color: '#8B5CF6' }} />
                  Aylık Faaliyet Raporu — {activityReport.reportMonth}/{activityReport.reportYear}
                </h2>
                <button onClick={() => setIsReportModalOpen(false)} className="modal-close"><XIcon size={20} /></button>
              </div>
              <div style={{ padding: '24px' }}>
                <div style={{ background: 'rgba(139,92,246,0.05)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '12px', padding: '24px' }}>
                  <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#E2E8F0', fontSize: '14px', lineHeight: '1.8', fontFamily: 'inherit' }}>
                    {activityReport.generatedContent}
                  </pre>
                </div>
                <p style={{ fontSize: '11px', color: '#64748B', marginTop: '12px', textAlign: 'right' }}>
                  Oluşturulma: {new Date(activityReport.generatedAt).toLocaleString('tr-TR')}
                </p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ProjectManagementPage;
