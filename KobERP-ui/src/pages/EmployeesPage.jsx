import { useState, useEffect } from 'react';
import { 
  UsersIcon,
  SearchIcon,
  PlusIcon,
  MailIcon,
  PhoneIcon,
  BriefcaseIcon,
  CalendarIcon,
  DollarSignIcon,
  MapPinIcon,
  XIcon,
  EditIcon,
  UserIcon,
  ClockIcon,
  FileTextIcon,
  TrendingUpIcon,
  AwardIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  LoaderIcon,
  TrashIcon
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const EmployeesPage = () => {
  const { accessToken } = useAuth();
  const API_BASE_URL = import.meta.env.VITE_API_EMPLOYEE_URL || 'http://localhost:8083';

  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    position: '',
    departmentId: '',
    salary: '',
    hireDate: '',
    birthDate: '',
    contractEndDate: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    educationLevel: '',
    totalLeaveDays: '',
    usedLeaveDays: '',
    performanceScore: '',
    status: 'ACTIVE'
  });

  // Fetch employees on mount
  useEffect(() => {
    fetchEmployees();
  }, []);

  // API Functions
  const fetchEmployees = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/employees`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error('Çalışanlar yüklenemedi');
      
      const data = await response.json();
      setEmployees(data);
    } catch (err) {
      setError(err.message);
      console.error('Fetch employees error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const searchEmployees = async (query) => {
    if (!query || query.length < 2) {
      fetchEmployees();
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/employees/search?q=${encodeURIComponent(query)}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error('Arama başarısız');

      const data = await response.json();
      setEmployees(data);
    } catch (err) {
      setError(err.message);
      console.error('Search employees error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const createEmployee = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        position: formData.position,
        departmentId: formData.departmentId,
        hireDate: formData.hireDate,
        status: formData.status
      };

      // Optional fields - only add if they have values
      if (formData.phone) payload.phone = formData.phone;
      if (formData.salary) payload.salary = Number(formData.salary);
      if (formData.birthDate) payload.birthDate = formData.birthDate;
      if (formData.contractEndDate) payload.contractEndDate = formData.contractEndDate;
      if (formData.address) payload.address = formData.address;
      if (formData.emergencyContactName) payload.emergencyContactName = formData.emergencyContactName;
      if (formData.emergencyContactPhone) payload.emergencyContactPhone = formData.emergencyContactPhone;
      if (formData.educationLevel) payload.educationLevel = formData.educationLevel;
      if (formData.totalLeaveDays) payload.totalLeaveDays = Number(formData.totalLeaveDays);
      if (formData.usedLeaveDays) payload.usedLeaveDays = Number(formData.usedLeaveDays);
      if (formData.performanceScore) payload.performanceScore = Number(formData.performanceScore);

      console.log('Creating employee with payload:', payload);

      const response = await fetch(`${API_BASE_URL}/employees`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error('Backend error:', errorData);
        if (errorData?.errors) {
          const fieldErrors = Object.entries(errorData.errors)
            .map(([field, msg]) => `${field}: ${msg}`)
            .join(', ');
          throw new Error(fieldErrors);
        }
        throw new Error(errorData?.message || 'Çalışan eklenemedi');
      }

      const newEmployee = await response.json();
      setEmployees(prev => [...prev, newEmployee]);
      setSuccessMessage('Çalışan başarıyla eklendi');
      setIsAddModalOpen(false);
      resetForm();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Create employee error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateEmployee = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        position: formData.position,
        departmentId: formData.departmentId,
        hireDate: formData.hireDate,
        status: formData.status
      };

      // Optional fields - only add if they have values
      if (formData.phone) payload.phone = formData.phone;
      if (formData.salary) payload.salary = Number(formData.salary);
      if (formData.birthDate) payload.birthDate = formData.birthDate;
      if (formData.contractEndDate) payload.contractEndDate = formData.contractEndDate;
      if (formData.address) payload.address = formData.address;
      if (formData.emergencyContactName) payload.emergencyContactName = formData.emergencyContactName;
      if (formData.emergencyContactPhone) payload.emergencyContactPhone = formData.emergencyContactPhone;
      if (formData.educationLevel) payload.educationLevel = formData.educationLevel;
      if (formData.totalLeaveDays) payload.totalLeaveDays = Number(formData.totalLeaveDays);
      if (formData.usedLeaveDays) payload.usedLeaveDays = Number(formData.usedLeaveDays);
      if (formData.performanceScore) payload.performanceScore = Number(formData.performanceScore);

      console.log('Updating employee with payload:', payload);

      const response = await fetch(`${API_BASE_URL}/employees/${selectedEmployee.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error('Backend error:', errorData);
        if (errorData?.errors) {
          const fieldErrors = Object.entries(errorData.errors)
            .map(([field, msg]) => `${field}: ${msg}`)
            .join(', ');
          throw new Error(fieldErrors);
        }
        throw new Error(errorData?.message || 'Çalışan güncellenemedi');
      }

      const updatedEmployee = await response.json();
      setEmployees(prev => prev.map(emp => emp.id === updatedEmployee.id ? updatedEmployee : emp));
      setSelectedEmployee(updatedEmployee);
      setSuccessMessage('Çalışan başarıyla güncellendi');
      setIsEditMode(false);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Update employee error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteEmployee = async (id) => {
    if (!window.confirm('Bu çalışanı silmek istediğinize emin misiniz?')) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('Çalışan silinemedi');

      setEmployees(prev => prev.filter(emp => emp.id !== id));
      setSuccessMessage('Çalışan başarıyla silindi');
      setIsDetailModalOpen(false);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Delete employee error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateEmployeeStatus = async (id, status) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/employees/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      });

      if (!response.ok) throw new Error('Durum güncellenemedi');

      const updatedEmployee = await response.json();
      setEmployees(prev => prev.map(emp => emp.id === updatedEmployee.id ? updatedEmployee : emp));
      setSuccessMessage('Durum başarıyla güncellendi');
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) {
      setError(err.message);
      console.error('Update status error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper Functions
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    const timeoutId = setTimeout(() => {
      searchEmployees(value);
    }, 500);
    
    return () => clearTimeout(timeoutId);
  };

  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      position: '',
      departmentId: '',
      salary: '',
      hireDate: '',
      birthDate: '',
      contractEndDate: '',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      educationLevel: '',
      totalLeaveDays: '',
      usedLeaveDays: '',
      performanceScore: '',
      status: 'ACTIVE'
    });
  };

  const openAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const openEditMode = () => {
    if (selectedEmployee) {
      setFormData({
        firstName: selectedEmployee.firstName,
        lastName: selectedEmployee.lastName,
        email: selectedEmployee.email,
        phone: selectedEmployee.phone || '',
        position: selectedEmployee.position,
        departmentId: selectedEmployee.departmentId || '',
        salary: selectedEmployee.salary || '',
        hireDate: selectedEmployee.hireDate?.split('T')[0] || '',
        birthDate: selectedEmployee.birthDate?.split('T')[0] || '',
        contractEndDate: selectedEmployee.contractEndDate?.split('T')[0] || '',
        address: selectedEmployee.address || '',
        emergencyContactName: selectedEmployee.emergencyContactName || '',
        emergencyContactPhone: selectedEmployee.emergencyContactPhone || '',
        educationLevel: selectedEmployee.educationLevel || '',
        totalLeaveDays: selectedEmployee.totalLeaveDays || '',
        usedLeaveDays: selectedEmployee.usedLeaveDays || '',
        performanceScore: selectedEmployee.performanceScore || '',
        status: selectedEmployee.status
      });
      setIsEditMode(true);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Arama filtresi
  const filteredEmployees = employees;

  // Çalışan detayını aç
  const openEmployeeDetail = (employee) => {
    setSelectedEmployee(employee);
    setIsDetailModalOpen(true);
    setIsEditMode(false);
  };

  // Tarih formatla
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date(dateString));
  };

  // Kalan gün hesapla (yearsOfService kullanacağız)
  const calculateYearsOfService = (hireDate) => {
    if (!hireDate) return 0;
    const today = new Date();
    const hire = new Date(hireDate);
    const years = today.getFullYear() - hire.getFullYear();
    const monthDiff = today.getMonth() - hire.getMonth();
    return monthDiff < 0 || (monthDiff === 0 && today.getDate() < hire.getDate()) ? years - 1 : years;
  };

  // Departman rengi
  const getDepartmentColor = (department) => {
    const colors = {
      'Teknoloji': '#5EEAD4',
      'Ürün Yönetimi': '#A855F7',
      'Tasarım': '#F472B6',
      'İK': '#3B82F6',
      'Veri Bilimi': '#10B981',
      'Pazarlama': '#F59E0B'
    };
    return colors[department] || '#94A3B8';
  };

  return (
    <div className="dashboard-root">
      <Sidebar />
      
      <div className="employees-container">
        <header className="employees-header">
          <div className="employees-header__inner">
            <div className="employees-header__left">
              <div className="employees-header__icon">
                <UsersIcon size={28} />
              </div>
              <div>
                <h1 className="employees-title">Çalışan İşlemleri</h1>
                <p className="employees-subtitle">
                  {employees.length} aktif çalışan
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
            <button onClick={() => setError(null)} className="alert-close">
              <XIcon size={16} />
            </button>
          </div>
        )}
        
        {successMessage && (
          <div className="alert alert--success">
            <CheckCircleIcon size={20} />
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage(null)} className="alert-close">
              <XIcon size={16} />
            </button>
          </div>
        )}

        <main className="employees-main">
          <div className="employees-toolbar">
            <div className="employees-search">
              <SearchIcon size={20} className="employees-search__icon" />
              <input
                type="text"
                placeholder="Çalışan ara (en az 2 karakter)..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="employees-search__input"
              />
            </div>
            <button onClick={openAddModal} className="btn-add-employee">
              <PlusIcon size={20} />
              <span>Yeni Çalışan Ekle</span>
            </button>
          </div>

          {/* Loading State */}
          {isLoading && filteredEmployees.length === 0 && (
            <div className="loading-state">
              <LoaderIcon size={48} className="spinner" />
              <p>Yükleniyor...</p>
            </div>
          )}

          <div className="employees-grid">
            {filteredEmployees.length === 0 && !isLoading ? (
              <div className="documents-empty">
                <UsersIcon size={64} />
                <p>Henüz çalışan yok</p>
                <button onClick={openAddModal} className="btn-upload-empty">
                  <PlusIcon size={20} />
                  <span>İlk Çalışanı Ekle</span>
                </button>
              </div>
            ) : (
              filteredEmployees.map((employee) => (
                <div 
                  key={employee.id} 
                  className="employee-card"
                  onClick={() => openEmployeeDetail(employee)}
                >
                  <div className="employee-card__header">
                    <div className="employee-card__avatar">
                      <UserIcon size={32} />
                    </div>
                    <span 
                      className="employee-card__status"
                      style={{ backgroundColor: employee.status === 'ACTIVE' ? '#10B981' : employee.status === 'INACTIVE' ? '#94A3B8' : '#FBBF24' }}
                      title={employee.status}
                    />
                  </div>
                  
                  <div className="employee-card__body">
                    <h3 className="employee-card__name">
                      {employee.fullName || `${employee.firstName} ${employee.lastName}`}
                    </h3>
                    <p className="employee-card__title">{employee.position}</p>
                    
                    <div className="employee-card__meta">
                      <div className="employee-meta-item">
                        <BriefcaseIcon size={14} />
                        <span className="employee-department-badge">
                          Dept #{employee.departmentId}
                        </span>
                      </div>
                      <div className="employee-meta-item">
                        <MailIcon size={14} />
                        <span>{employee.email}</span>
                      </div>
                      <div className="employee-meta-item">
                        <PhoneIcon size={14} />
                        <span>{employee.phone || '-'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="employee-card__footer">
                    <div className="employee-quick-stat">
                      <span className="employee-quick-stat__label">Çalışma Süresi</span>
                      <span className="employee-quick-stat__value">
                        {employee.yearsOfService || calculateYearsOfService(employee.hireDate)} yıl
                      </span>
                    </div>
                    <div className="employee-quick-stat">
                      <span className="employee-quick-stat__label">Maaş</span>
                      <span className="employee-quick-stat__value">
                        ₺{employee.salary?.toLocaleString('tr-TR')}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </main>
      </div>

      {/* Employee Detail Modal */}
      {isDetailModalOpen && selectedEmployee && (
        <div className="modal-overlay modal-overlay--large" onClick={() => setIsDetailModalOpen(false)}>
          <div className="employee-detail-modal" onClick={(e) => e.stopPropagation()}>
            <button 
              onClick={() => setIsDetailModalOpen(false)} 
              className="employee-detail-modal__close"
            >
              <XIcon size={24} />
            </button>

            {/* Header */}
            <div className="employee-detail-header">
              <div className="employee-detail-avatar">
                <UserIcon size={48} />
              </div>
              <div className="employee-detail-header__info">
                <h2 className="employee-detail-name">
                  {selectedEmployee.fullName || `${selectedEmployee.firstName} ${selectedEmployee.lastName}`}
                </h2>
                <p className="employee-detail-title">{selectedEmployee.position}</p>
                <span className="employee-detail-department">
                  Departman #{selectedEmployee.departmentId}
                </span>
              </div>
              <div className="employee-detail-actions">
                <button onClick={openEditMode} className="btn-edit-employee" disabled={isLoading}>
                  <EditIcon size={18} />
                  <span>Düzenle</span>
                </button>
                <button 
                  onClick={() => {
                    if (window.confirm('Bu çalışanı silmek istediğinizden emin misiniz?')) {
                      deleteEmployee(selectedEmployee.id);
                      setIsDetailModalOpen(false);
                    }
                  }} 
                  className="btn-delete-employee" 
                  disabled={isLoading}
                >
                  <TrashIcon size={18} />
                  <span>Sil</span>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="employee-detail-body">
              {/* İletişim Bilgileri */}
              <div className="detail-section">
                <h3 className="detail-section__title">İletişim Bilgileri</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <MailIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">E-posta</span>
                      <span className="detail-item__value">{selectedEmployee.email}</span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <PhoneIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Telefon</span>
                      <span className="detail-item__value">{selectedEmployee.phone || '-'}</span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <MapPinIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Adres</span>
                      <span className="detail-item__value">{selectedEmployee.address || '-'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* İş Bilgileri */}
              <div className="detail-section">
                <h3 className="detail-section__title">İş Bilgileri</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <CalendarIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">İşe Başlama</span>
                      <span className="detail-item__value">{formatDate(selectedEmployee.hireDate)}</span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <ClockIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Çalışma Süresi</span>
                      <span className="detail-item__value">
                        {selectedEmployee.yearsOfService || calculateYearsOfService(selectedEmployee.hireDate)} yıl
                      </span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <DollarSignIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Maaş</span>
                      <span className="detail-item__value detail-item__value--highlight">
                        ₺{selectedEmployee.salary?.toLocaleString('tr-TR')}
                      </span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <BriefcaseIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Durum</span>
                      <span className={`detail-item__value detail-status detail-status--${selectedEmployee.status?.toLowerCase()}`}>
                        {selectedEmployee.status === 'ACTIVE' ? 'Aktif' : selectedEmployee.status === 'INACTIVE' ? 'Pasif' : 'İzinli'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Kişisel Bilgiler */}
              <div className="detail-section">
                <h3 className="detail-section__title">Kişisel Bilgiler</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <CalendarIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Doğum Tarihi</span>
                      <span className="detail-item__value">{formatDate(selectedEmployee.birthDate)}</span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <UserIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Yaş</span>
                      <span className="detail-item__value">{selectedEmployee.age || '-'}</span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item__icon">
                      <PhoneIcon size={18} />
                    </div>
                    <div className="detail-item__content">
                      <span className="detail-item__label">Telefon</span>
                      <span className="detail-item__value">{selectedEmployee.phone || '-'}</span>
                    </div>
                  </div>
                  {selectedEmployee.educationLevel && (
                    <div className="detail-item">
                      <div className="detail-item__icon">
                        <BriefcaseIcon size={18} />
                      </div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Eğitim Seviyesi</span>
                        <span className="detail-item__value">{selectedEmployee.educationLevel}</span>
                      </div>
                    </div>
                  )}
                  {selectedEmployee.contractEndDate && (
                    <div className="detail-item">
                      <div className="detail-item__icon">
                        <CalendarIcon size={18} />
                      </div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Sözleşme Bitiş</span>
                        <span className="detail-item__value">{formatDate(selectedEmployee.contractEndDate)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* İzin ve Performans */}
              {(selectedEmployee.totalLeaveDays || selectedEmployee.performanceScore) && (
                <div className="detail-section">
                  <h3 className="detail-section__title">İzin ve Performans</h3>
                  <div className="detail-grid">
                    {selectedEmployee.totalLeaveDays && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <CalendarIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">Toplam İzin</span>
                          <span className="detail-item__value">{selectedEmployee.totalLeaveDays} gün</span>
                        </div>
                      </div>
                    )}
                    {selectedEmployee.usedLeaveDays !== undefined && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <CalendarIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">Kullanılan İzin</span>
                          <span className="detail-item__value">{selectedEmployee.usedLeaveDays} gün</span>
                        </div>
                      </div>
                    )}
                    {selectedEmployee.remainingLeaveDays !== undefined && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <CalendarIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">Kalan İzin</span>
                          <span className="detail-item__value">{selectedEmployee.remainingLeaveDays} gün</span>
                        </div>
                      </div>
                    )}
                    {selectedEmployee.performanceScore && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <BriefcaseIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">Performans Skoru</span>
                          <span className="detail-item__value">{selectedEmployee.performanceScore}/5</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Acil Durum İletişim */}
              {(selectedEmployee.emergencyContactName || selectedEmployee.emergencyContactPhone) && (
                <div className="detail-section">
                  <h3 className="detail-section__title">Acil Durum İletişim</h3>
                  <div className="detail-grid">
                    {selectedEmployee.emergencyContactName && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <UserIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">İsim</span>
                          <span className="detail-item__value">{selectedEmployee.emergencyContactName}</span>
                        </div>
                      </div>
                    )}
                    {selectedEmployee.emergencyContactPhone && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <PhoneIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">Telefon</span>
                          <span className="detail-item__value">{selectedEmployee.emergencyContactPhone}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Employee Modal */}
      {(isAddModalOpen || isEditMode) && (
        <div className="modal-overlay">
          <div className="modal-content modal-content--large">
            <div className="modal-header">
              <h2 className="modal-title">
                {isAddModalOpen ? 'Yeni Çalışan Ekle' : 'Çalışan Düzenle'}
              </h2>
              <button onClick={() => { setIsAddModalOpen(false); setIsEditMode(false); }} className="modal-close">
                <XIcon size={24} />
              </button>
            </div>

            <form onSubmit={isAddModalOpen ? createEmployee : updateEmployee} className="modal-form">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Ad *</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Soyad *</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">E-posta *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Telefon</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Pozisyon *</label>
                  <input
                    type="text"
                    name="position"
                    value={formData.position}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Departman *</label>
                  <select
                    name="departmentId"
                    value={formData.departmentId}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  >
                    <option value="">Departman Seçin</option>
                    <option value="Üretim">Üretim</option>
                    <option value="Kalite Kontrol ve ARGE">Kalite Kontrol ve ARGE</option>
                    <option value="Lojistik">Lojistik</option>
                    <option value="Satış ve Pazarlama">Satış ve Pazarlama</option>
                    <option value="İnsan Kaynakları ve İdari İşler">İnsan Kaynakları ve İdari İşler</option>
                    <option value="IT">IT</option>
                    <option value="Finans ve Muhasebe">Finans ve Muhasebe</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Maaş *</label>
                  <input
                    type="number"
                    name="salary"
                    value={formData.salary}
                    onChange={handleInputChange}
                    className="form-input"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">İşe Başlama Tarihi *</label>
                  <input
                    type="date"
                    name="hireDate"
                    value={formData.hireDate}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Doğum Tarihi</label>
                  <input
                    type="date"
                    name="birthDate"
                    value={formData.birthDate}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Durum *</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="INACTIVE">Pasif</option>
                    <option value="ON_LEAVE">İzinli</option>
                  </select>
                </div>

                <div className="form-group form-group--full">
                  <label className="form-label">Adres</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Acil Durum İsim</label>
                  <input
                    type="text"
                    name="emergencyContactName"
                    value={formData.emergencyContactName}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Acil Durum Telefon</label>
                  <input
                    type="tel"
                    name="emergencyContactPhone"
                    value={formData.emergencyContactPhone}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Eğitim Seviyesi</label>
                  <input
                    type="text"
                    name="educationLevel"
                    value={formData.educationLevel}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Örn: Lisans, Yüksek Lisans"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Toplam İzin Günleri</label>
                  <input
                    type="number"
                    name="totalLeaveDays"
                    value={formData.totalLeaveDays}
                    onChange={handleInputChange}
                    className="form-input"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Kullanılan İzin Günleri</label>
                  <input
                    type="number"
                    name="usedLeaveDays"
                    value={formData.usedLeaveDays}
                    onChange={handleInputChange}
                    className="form-input"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Performans Skoru</label>
                  <input
                    type="number"
                    name="performanceScore"
                    value={formData.performanceScore}
                    onChange={handleInputChange}
                    className="form-input"
                    min="0"
                    max="5"
                    step="0.1"
                    placeholder="0-5 arası"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Sözleşme Bitiş Tarihi</label>
                  <input
                    type="date"
                    name="contractEndDate"
                    value={formData.contractEndDate}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setIsEditMode(false); }}
                  className="btn-cancel"
                >
                  İptal
                </button>
                <button type="submit" className="btn-submit" disabled={isLoading}>
                  {isLoading ? 'İşleniyor...' : (isAddModalOpen ? 'Ekle' : 'Güncelle')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeesPage;
