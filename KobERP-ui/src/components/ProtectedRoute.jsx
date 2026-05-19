import { useAuth } from '../context/AuthContext';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldOffIcon } from 'lucide-react';

// 403 ekranı — yetkisiz erişim
const ForbiddenPage = ({ allowedRoles }) => {
  const navigate = useNavigate();
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
      color: 'white',
      gap: 24,
      padding: 32,
      textAlign: 'center',
    }}>
      <div style={{
        width: 80,
        height: 80,
        borderRadius: '50%',
        background: 'rgba(239,68,68,0.15)',
        border: '2px solid rgba(239,68,68,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <ShieldOffIcon size={36} color="#ef4444" />
      </div>
      <div>
        <h1 style={{ margin: '0 0 8px', fontSize: 24, fontWeight: 700 }}>
          Erişim Yetkiniz Yok
        </h1>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.6)', fontSize: 15 }}>
          Bu sayfayı görüntülemek için gerekli role sahip değilsiniz.
        </p>
      </div>
      {allowedRoles?.length > 0 && (
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 12,
          padding: '16px 24px',
          maxWidth: 480,
        }}>
          <p style={{ margin: '0 0 12px', fontSize: 13, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>
            Gerekli Roller
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {allowedRoles.map(r => (
              <span key={r} style={{
                padding: '4px 12px',
                background: 'rgba(99,102,241,0.15)',
                border: '1px solid rgba(99,102,241,0.4)',
                borderRadius: 20,
                fontSize: 12,
                color: '#a5b4fc',
                fontWeight: 600,
              }}>{r}</span>
            ))}
          </div>
        </div>
      )}
      <button
        onClick={() => navigate(-1)}
        style={{
          padding: '10px 28px',
          background: 'rgba(99,102,241,0.2)',
          border: '1px solid rgba(99,102,241,0.5)',
          borderRadius: 8,
          color: '#a5b4fc',
          cursor: 'pointer',
          fontSize: 14,
          fontWeight: 600,
        }}
      >
        Geri Dön
      </button>
    </div>
  );
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        fontSize: '18px',
        fontWeight: '600',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 40, height: 40,
            border: '4px solid rgba(255,255,255,0.3)',
            borderTop: '4px solid white',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }} />
          <p>Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Rol kısıtlaması varsa kontrol et
  if (allowedRoles && allowedRoles.length > 0) {
    const roles = user?.roles || [];
    const isAdmin = roles.includes('ERP_ADMIN');
    if (!isAdmin && !allowedRoles.some(r => roles.includes(r))) {
      return <ForbiddenPage allowedRoles={allowedRoles} />;
    }
  }

  return children;
};

export default ProtectedRoute;