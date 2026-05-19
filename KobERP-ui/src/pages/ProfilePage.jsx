import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  UserIcon, 
  MailIcon, 
  PhoneIcon, 
  EditIcon, 
  SaveIcon, 
  XIcon,
  CameraIcon,
  CalendarIcon,
  BriefcaseIcon,
  MapPinIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  CloudIcon,
  MoonIcon,
  SunIcon,
  MonitorIcon
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userService } from '../services/userService';
import api from '../services/api';

const ProfilePage = () => {
  const { user, updateUserProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    username: '',
    phone: '',
    bio: '',
    department: '',
    position: '',
    location: '',
    joinDate: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        username: user.username || '',
        phone: user.phone || '',
        bio: user.bio || '',
        department: user.department || '',
        position: user.position || user.role || 'Kullanıcı',
        location: user.location || '',
        joinDate: user.joinDate || new Date().toISOString().split('T')[0]
      });
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSaveProfile = async () => {
    setIsLoading(true);
    setMessage(null);

    try {
      const updatedData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        username: formData.username,
        phone: formData.phone,
        bio: formData.bio,
        department: formData.department,
        position: formData.position,
        location: formData.location,
        role: user.role,
        isActive: true,
        picture: user.picture
      };

      // Auth0 ve Backend entegrasyonu ile profil güncelleme
      const updatedUser = await updateUserProfile(updatedData);
      
      setMessage({
        type: 'success',
        text: 'Profil bilgileriniz başarıyla güncellendi!'
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Profil güncelleme hatası:', error);
      setMessage({
        type: 'error',
        text: 'Profil güncellenirken bir hata oluştu: ' + error.message
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setMessage(null);
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        username: user.username || '',
        phone: user.phone || '',
        bio: user.bio || '',
        department: user.department || 'Genel',
        position: user.position || user.role || 'Kullanıcı',
        location: user.location || 'İstanbul, Türkiye',
        joinDate: user.joinDate || new Date().toISOString().split('T')[0]
      });
    }
  };

  return (
    <div className="page-container">
      <Sidebar />
      
      <div className="main-content">
        <div className="profile-container">
          <div className="profile-header">
            <h1 className="profile-title">Profil Bilgileri</h1>
            <p className="profile-subtitle">Hesap bilgilerinizi görüntüleyin ve güncelleyin</p>
          </div>

          {message && (
            <div className={`profile-message profile-message--${message.type}`}>
              {message.type === 'success' ? <CheckCircleIcon size={20} /> : <AlertCircleIcon size={20} />}
              <span>{message.text}</span>
            </div>
          )}

          <div className="profile-content">
            {/* Avatar Section */}
            <div className="profile-avatar-section">
              <div className="profile-avatar">
                {user?.picture ? (
                  <img 
                    src={user.picture} 
                    alt={`${user.firstName} ${user.lastName}`}
                    className="avatar-image"
                  />
                ) : (
                  <div className="avatar-placeholder">
                    <UserIcon size={40} />
                  </div>
                )}
                <button className="avatar-edit-btn" title="Fotoğraf değiştir">
                  <CameraIcon size={16} />
                </button>
              </div>
              <div className="profile-user-info">
                <h2 className="profile-user-name">
                  {user?.firstName} {user?.lastName}
                </h2>
                <p className="profile-user-role">{user?.position || user?.role}</p>
                <p className="profile-user-email">{user?.email}</p>
              </div>
            </div>

            {/* Profile Form */}
            <div className="profile-form-section">
              <div className="profile-form-header">
                <h3 className="form-section-title">Kişisel Bilgiler</h3>
                <div className="profile-form-actions">
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="btn-edit"
                    >
                      <EditIcon size={18} />
                      <span>Düzenle</span>
                    </button>
                  ) : (
                    <div className="edit-actions">
                      <button
                        onClick={handleCancel}
                        className="btn-cancel"
                        disabled={isLoading}
                      >
                        <XIcon size={18} />
                        <span>İptal</span>
                      </button>
                      <button
                        onClick={handleSaveProfile}
                        className="btn-save"
                        disabled={isLoading}
                      >
                        <SaveIcon size={18} />
                        <span>{isLoading ? 'Kaydediliyor...' : 'Kaydet'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="profile-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="firstName" className="form-label">
                      <UserIcon size={16} />
                      Ad
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="Adınız"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="lastName" className="form-label">
                      <UserIcon size={16} />
                      Soyad
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="Soyadınız"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="email" className="form-label">
                      <MailIcon size={16} />
                      E-posta
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="email@ornek.com"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="username" className="form-label">
                      <UserIcon size={16} />
                      Kullanıcı Adı
                    </label>
                    <input
                      type="text"
                      id="username"
                      name="username"
                      value={formData.username}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="kullaniciadi"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="phone" className="form-label">
                      <PhoneIcon size={16} />
                      Telefon
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="+90 532 123 4567"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="location" className="form-label">
                      <MapPinIcon size={16} />
                      Konum
                    </label>
                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="İstanbul, Türkiye"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="department" className="form-label">
                      <BriefcaseIcon size={16} />
                      Departman
                    </label>
                    <input
                      type="text"
                      id="department"
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="Bilgi Teknolojileri"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="position" className="form-label">
                      <BriefcaseIcon size={16} />
                      Pozisyon
                    </label>
                    <input
                      type="text"
                      id="position"
                      name="position"
                      value={formData.position}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      className="profile-input"
                      placeholder="Yazılım Geliştirici"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="bio" className="form-label">
                    <UserIcon size={16} />
                    Hakkımda
                  </label>
                  <textarea
                    id="bio"
                    name="bio"
                    value={formData.bio}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="profile-textarea"
                    placeholder="Kendiniz hakkında kısa bir açıklama yazın..."
                    rows={4}
                  />
                </div>
              </div>
            </div>

            {/* Theme Toggle Section */}
            <div className="theme-toggle-section">
              <div className="theme-toggle-header">
                <div>
                  <h3 className="theme-toggle-title">Görünüm Ayarları</h3>
                  <p className="theme-toggle-subtitle">Uygulama temasını tercihlerinize göre ayarlayın</p>
                </div>
              </div>
              <div className="theme-toggle-body">
                <div className="theme-toggle-options">
                  <button
                    onClick={() => setTheme('dark')}
                    className={`theme-option-btn${theme === 'dark' ? ' theme-option-btn--active' : ''}`}
                    title="Koyu tema"
                  >
                    <span className="theme-option-icon">
                      <MoonIcon size={22} />
                    </span>
                    <span className="theme-option-label">Koyu</span>
                  </button>

                  <button
                    onClick={() => setTheme('light')}
                    className={`theme-option-btn${theme === 'light' ? ' theme-option-btn--active' : ''}`}
                    title="Açık tema"
                  >
                    <span className="theme-option-icon">
                      <SunIcon size={22} />
                    </span>
                    <span className="theme-option-label">Açık</span>
                  </button>

                  <button
                    onClick={() => setTheme('system')}
                    className={`theme-option-btn${theme === 'system' ? ' theme-option-btn--active' : ''}`}
                    title="Sistem teması"
                  >
                    <span className="theme-option-icon">
                      <MonitorIcon size={22} />
                    </span>
                    <span className="theme-option-label">Sistem</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;