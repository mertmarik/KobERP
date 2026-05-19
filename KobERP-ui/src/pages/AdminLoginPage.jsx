import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '1234';
const ADMIN_SESSION_KEY = 'koberp_admin_session';

export const isAdminLoggedIn = () => {
  return localStorage.getItem(ADMIN_SESSION_KEY) === 'true';
};

export const adminLogin = (username, password) => {
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    localStorage.setItem(ADMIN_SESSION_KEY, 'true');
    return true;
  }
  return false;
};

export const adminLogout = () => {
  localStorage.removeItem(ADMIN_SESSION_KEY);
};

const AdminLoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 300));
    if (adminLogin(username, password)) {
      navigate('/admin');
    } else {
      setError('Kullanıcı adı veya şifre hatalı.');
    }
    setLoading(false);
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-login-icon-wrap">🛡️</div>
          <h1 className="admin-login-title">Yönetim Paneli</h1>
          <p className="admin-login-subtitle">KobERP Admin Girişi</p>
        </div>

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <div className="admin-login-field">
            <label className="admin-login-label">Kullanıcı Adı</label>
            <input
              type="text"
              className="admin-login-input"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="admin"
              required
              autoFocus
            />
          </div>

          <div className="admin-login-field">
            <label className="admin-login-label">Şifre</label>
            <input
              type="password"
              className="admin-login-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="admin-login-error">{error}</div>
          )}

          <button
            type="submit"
            className="admin-login-btn"
            disabled={loading}
          >
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>

        <p className="admin-login-footer">
          Bu sayfa yalnızca sistem yöneticilerine açıktır.
        </p>
      </div>
    </div>
  );
};

export default AdminLoginPage;
