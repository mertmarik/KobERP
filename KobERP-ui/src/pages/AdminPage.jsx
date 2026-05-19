import { useState, useEffect, useCallback } from 'react';
import { adminService } from '../services/adminService';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { adminLogout } from './AdminLoginPage';

const AVAILABLE_ROLES = [
  'ERP_ADMIN',
  'STOK_YONETICISI', 'STOK_PERSONELI',
  'SATIN_ALMA_YONETICISI', 'SATIN_ALMA_PERSONELI',
  'SATIS_YONETICISI', 'SATIS_PERSONELI',
  'URETIM_YONETICISI', 'URETIM_PERSONELI',
  'FINANS_YONETICISI', 'FINANS_PERSONELI',
  'IK_YONETICISI', 'IK_PERSONELI',
];

// ==================== CREATE USER MODAL ====================
const CreateUserModal = ({ companies, onClose, onCreated }) => {
  const [form, setForm] = useState({
    email: '', firstName: '', lastName: '', password: '', roles: [], companyId: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const toggleRole = (role) => {
    setForm(prev => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter(r => r !== role)
        : [...prev.roles, role],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { companyId, ...userData } = form;
      const created = await adminService.createUser(userData, companyId || null);
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Kullanıcı oluşturulamadı');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Yeni Kullanıcı Oluştur</h2>
          <button onClick={onClose} className="modal-close">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="admin-error">{error}</div>}
          <div className="form-group">
            <label>E-posta *</label>
            <input type="email" required value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Ad *</label>
              <input type="text" required value={form.firstName}
                onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Soyad *</label>
              <input type="text" required value={form.lastName}
                onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label>Şifre * (min 8 karakter)</label>
            <input type="password" required minLength={8} value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Şirket</label>
            <select value={form.companyId}
              onChange={e => setForm(p => ({ ...p, companyId: e.target.value }))}>
              <option value="">Şirketsiz</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Roller</label>
            <div className="roles-grid">
              {AVAILABLE_ROLES.map(role => (
                <label key={role} className="role-checkbox">
                  <input type="checkbox" checked={form.roles.includes(role)}
                    onChange={() => toggleRole(role)} />
                  <span>{role}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secondary">İptal</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Oluşturuluyor...' : 'Oluştur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== EDIT ROLES MODAL ====================
const EditRolesModal = ({ user, onClose, onUpdated }) => {
  const [selectedRoles, setSelectedRoles] = useState(user.roles || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const toggleRole = (role) => {
    setSelectedRoles(prev =>
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const updated = await adminService.updateUserRoles(user.userId, selectedRoles);
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Roller güncellenemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Rolleri Düzenle — {user.email}</h2>
          <button onClick={onClose} className="modal-close">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="admin-error">{error}</div>}
          <div className="form-group">
            <label>Roller</label>
            <div className="roles-grid">
              {AVAILABLE_ROLES.map(role => (
                <label key={role} className="role-checkbox">
                  <input type="checkbox" checked={selectedRoles.includes(role)}
                    onChange={() => toggleRole(role)} />
                  <span>{role}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secondary">İptal</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== ASSIGN COMPANY MODAL ====================
const AssignCompanyModal = ({ user, companies, onClose, onUpdated }) => {
  const [companyId, setCompanyId] = useState(user.companyId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const updated = await adminService.updateUserCompany(user.userId, companyId || null);
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Şirket güncellenemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Şirket Ata — {user.email}</h2>
          <button onClick={onClose} className="modal-close">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="admin-error">{error}</div>}
          <div className="form-group">
            <label>Şirket</label>
            <select value={companyId} onChange={e => setCompanyId(e.target.value)}>
              <option value="">Şirketsiz</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secondary">İptal</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== MAIN PAGE ====================
const AdminPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'companies'

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [assigningUser, setAssigningUser] = useState(null);

  // Filter state
  const [filterCompany, setFilterCompany] = useState('all'); // 'all' | 'none' | companyId
  const [filterRole, setFilterRole] = useState('all');

  // Companies state
  const [companies, setCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [companiesError, setCompaniesError] = useState(null);
  const [newCompany, setNewCompany] = useState({ id: '', name: '' });
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [companyCreateError, setCompanyCreateError] = useState(null);

  const handleAdminLogout = () => {
    adminLogout();
    navigate('/admin/login');
  };

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const data = await adminService.listUsers();
      setUsers(data);
    } catch (err) {
      setUsersError(err.response?.data?.message || err.message || 'Kullanıcılar yüklenemedi');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const fetchCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    setCompaniesError(null);
    try {
      const data = await adminService.listCompanies();
      setCompanies(data);
    } catch (err) {
      setCompaniesError(err.response?.data?.message || err.message || 'Şirketler yüklenemedi');
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchCompanies();
  }, [fetchUsers, fetchCompanies]);

  // ---- User actions ----
  const handleDelete = async (userId, email) => {
    if (!window.confirm(`"${email}" kullanıcısını silmek istediğinizden emin misiniz?`)) return;
    try {
      await adminService.deleteUser(userId);
      setUsers(prev => prev.filter(u => u.userId !== userId));
    } catch (err) {
      alert(err.response?.data?.message || 'Kullanıcı silinemedi');
    }
  };

  const handleUserCreated = (user) => setUsers(prev => [...prev, user]);
  const handleRolesUpdated = (updated) =>
    setUsers(prev => prev.map(u => u.userId === updated.userId ? { ...u, roles: updated.roles } : u));
  const handleCompanyUpdated = (updated) =>
    setUsers(prev => prev.map(u => u.userId === updated.userId ? { ...u, companyId: updated.companyId } : u));

  // ---- Company actions ----
  const handleCreateCompany = async (e) => {
    e.preventDefault();
    setCreatingCompany(true);
    setCompanyCreateError(null);
    try {
      const created = await adminService.createCompany(newCompany);
      setCompanies(prev => [...prev, created]);
      setNewCompany({ id: '', name: '' });
    } catch (err) {
      setCompanyCreateError(err.response?.data?.message || err.message || 'Şirket oluşturulamadı');
    } finally {
      setCreatingCompany(false);
    }
  };

  const handleDeleteCompany = async (id, name) => {
    if (!window.confirm(`"${name}" şirketini silmek istediğinizden emin misiniz?\nBu şirkete bağlı kullanıcılar şirketsiz kalır.`)) return;
    try {
      await adminService.deleteCompany(id);
      setCompanies(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Şirket silinemedi');
    }
  };

  // ---- Filtered users ----
  const filteredUsers = users.filter(user => {
    if (filterCompany === 'none') {
      if (user.companyId) return false;
    } else if (filterCompany !== 'all') {
      if (user.companyId !== filterCompany) return false;
    }
    if (filterRole !== 'all') {
      if (!(user.roles || []).includes(filterRole)) return false;
    }
    return true;
  });

  const getCompanyName = (companyId) => {
    if (!companyId) return null;
    const c = companies.find(c => c.id === companyId);
    return c ? c.name : companyId;
  };

  const userCountByCompany = (companyId) =>
    users.filter(u => u.companyId === companyId).length;

  return (
    <div className="dashboard-root">
      <Sidebar />
      <div className="admin-container">
        {/* Header */}
        <div className="admin-header">
          <div>
            <h1 className="admin-title">Yönetim Paneli</h1>
            <p className="admin-subtitle">Kullanıcı ve şirket yönetimi</p>
          </div>
          <button
            onClick={handleAdminLogout}
            style={{
              marginLeft: 'auto',
              padding: '8px 18px',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.4)',
              borderRadius: '8px',
              color: '#ef4444',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
            }}
          >
            Çıkış Yap
          </button>
        </div>

        {/* Tab Bar */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          {[{ id: 'users', label: `Kullanıcılar (${users.length})` }, { id: 'companies', label: `Şirketler (${companies.length})` }].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '10px 20px',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid #6366f1' : '2px solid transparent',
                color: activeTab === tab.id ? '#6366f1' : 'rgba(255,255,255,0.6)',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: activeTab === tab.id ? '600' : '400',
                transition: 'all 0.15s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ===================== USERS TAB ===================== */}
        {activeTab === 'users' && (
          <>
            {/* Toolbar */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={filterCompany}
                onChange={e => setFilterCompany(e.target.value)}
                style={filterSelectStyle}
              >
                <option value="all">Tüm Şirketler</option>
                <option value="none">Şirketsiz</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <select
                value={filterRole}
                onChange={e => setFilterRole(e.target.value)}
                style={filterSelectStyle}
              >
                <option value="all">Tüm Roller</option>
                {AVAILABLE_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>

              {(filterCompany !== 'all' || filterRole !== 'all') && (
                <button
                  onClick={() => { setFilterCompany('all'); setFilterRole('all'); }}
                  style={{ ...filterSelectStyle, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', cursor: 'pointer' }}
                >
                  Filtreyi Temizle
                </button>
              )}

              <button
                className="btn-primary"
                style={{ marginLeft: 'auto' }}
                onClick={() => setShowCreateModal(true)}
              >
                + Yeni Kullanıcı
              </button>
            </div>

            {usersError && <div className="admin-error">{usersError}</div>}

            {usersLoading ? (
              <div className="admin-loading">Kullanıcılar yükleniyor...</div>
            ) : (
              <div className="admin-table-wrapper">
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>
                  {filteredUsers.length} kullanıcı gösteriliyor (toplam {users.length})
                </div>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Ad Soyad</th>
                      <th>E-posta</th>
                      <th>Şirket</th>
                      <th>Roller</th>
                      <th>Son Giriş</th>
                      <th>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="admin-empty">Kullanıcı bulunamadı.</td>
                      </tr>
                    ) : filteredUsers.map(user => (
                      <tr key={user.userId}>
                        <td>
                          <div className="user-name-cell">
                            {user.picture && (
                              <img src={user.picture} alt="" className="user-avatar-sm" />
                            )}
                            <span>{user.name || '—'}</span>
                          </div>
                        </td>
                        <td style={{ fontSize: 13 }}>{user.email}</td>
                        <td>
                          {user.companyId ? (
                            <span style={companyBadgeStyle}>{getCompanyName(user.companyId)}</span>
                          ) : (
                            <span style={noCompanyBadgeStyle}>Şirketsiz</span>
                          )}
                        </td>
                        <td>
                          <div className="roles-list">
                            {(user.roles || []).length === 0
                              ? <span className="role-none">Rol yok</span>
                              : user.roles.map(r => <span key={r} className="role-badge">{r}</span>)
                            }
                          </div>
                        </td>
                        <td style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                          {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString('tr-TR') : '—'}
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button className="btn-sm btn-edit" onClick={() => setEditingUser(user)}>
                              Roller
                            </button>
                            <button className="btn-sm" style={assignBtnStyle} onClick={() => setAssigningUser(user)}>
                              Şirket
                            </button>
                            <button className="btn-sm btn-danger" onClick={() => handleDelete(user.userId, user.email)}>
                              Sil
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ===================== COMPANIES TAB ===================== */}
        {activeTab === 'companies' && (
          <div>
            {/* Create company form */}
            <div style={companyCardStyle}>
              <h3 style={{ margin: '0 0 16px', fontSize: 16, color: 'rgba(255,255,255,0.9)' }}>Yeni Şirket Oluştur</h3>
              {companyCreateError && <div className="admin-error">{companyCreateError}</div>}
              <form onSubmit={handleCreateCompany} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ margin: 0, flex: '1 1 160px' }}>
                  <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>Şirket ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="örn: acme-corp"
                    value={newCompany.id}
                    onChange={e => setNewCompany(p => ({ ...p, id: e.target.value.replace(/\s+/g, '-').toLowerCase() }))}
                  />
                </div>
                <div className="form-group" style={{ margin: 0, flex: '2 1 240px' }}>
                  <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>Şirket Adı *</label>
                  <input
                    type="text"
                    required
                    placeholder="örn: ACME Şirketi"
                    value={newCompany.name}
                    onChange={e => setNewCompany(p => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <button type="submit" disabled={creatingCompany} className="btn-primary" style={{ height: 40 }}>
                  {creatingCompany ? 'Oluşturuluyor...' : '+ Oluştur'}
                </button>
              </form>
            </div>

            {companiesError && <div className="admin-error">{companiesError}</div>}

            {companiesLoading ? (
              <div className="admin-loading">Şirketler yükleniyor...</div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Şirket ID</th>
                      <th>Şirket Adı</th>
                      <th>Kullanıcı Sayısı</th>
                      <th>Oluşturulma</th>
                      <th>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {companies.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="admin-empty">Şirket bulunamadı.</td>
                      </tr>
                    ) : companies.map(c => (
                      <tr key={c.id}>
                        <td><code style={{ fontSize: 12, background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: 4 }}>{c.id}</code></td>
                        <td>{c.name}</td>
                        <td>
                          <span style={companyBadgeStyle}>{userCountByCompany(c.id)} kullanıcı</span>
                        </td>
                        <td style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                          {c.createdAt ? new Date(c.createdAt).toLocaleDateString('tr-TR') : '—'}
                        </td>
                        <td>
                          <button
                            className="btn-sm btn-danger"
                            onClick={() => handleDeleteCompany(c.id, c.name)}
                          >
                            Sil
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Modals */}
        {showCreateModal && (
          <CreateUserModal
            companies={companies}
            onClose={() => setShowCreateModal(false)}
            onCreated={handleUserCreated}
          />
        )}
        {editingUser && (
          <EditRolesModal
            user={editingUser}
            onClose={() => setEditingUser(null)}
            onUpdated={handleRolesUpdated}
          />
        )}
        {assigningUser && (
          <AssignCompanyModal
            user={assigningUser}
            companies={companies}
            onClose={() => setAssigningUser(null)}
            onUpdated={handleCompanyUpdated}
          />
        )}
      </div>
    </div>
  );
};

// ---- inline styles ----
const filterSelectStyle = {
  padding: '8px 12px',
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.15)',
  borderRadius: 8,
  color: 'rgba(255,255,255,0.85)',
  fontSize: 13,
  outline: 'none',
};
const companyBadgeStyle = {
  padding: '3px 8px',
  background: 'rgba(99,102,241,0.15)',
  border: '1px solid rgba(99,102,241,0.4)',
  borderRadius: 12,
  color: '#a5b4fc',
  fontSize: 12,
  whiteSpace: 'nowrap',
};
const noCompanyBadgeStyle = {
  padding: '3px 8px',
  background: 'rgba(249,115,22,0.12)',
  border: '1px solid rgba(249,115,22,0.4)',
  borderRadius: 12,
  color: '#fb923c',
  fontSize: 12,
};
const assignBtnStyle = {
  padding: '4px 10px',
  background: 'rgba(99,102,241,0.1)',
  border: '1px solid rgba(99,102,241,0.4)',
  borderRadius: 6,
  color: '#a5b4fc',
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: '500',
};
const companyCardStyle = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 12,
  padding: 20,
  marginBottom: 24,
};

export default AdminPage;
