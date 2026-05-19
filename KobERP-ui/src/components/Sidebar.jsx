import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MenuIcon,
  XIcon,
  PackageIcon,
  MessageSquareIcon,
  FileTextIcon,
  UsersIcon,
  BriefcaseIcon,
  ShoppingCartIcon,
  ShoppingBagIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  UserIcon,
  LandmarkIcon,
  FactoryIcon,
  WrenchIcon,
  WalletIcon,
  FolderKanbanIcon,
  TruckIcon,
  ShieldCheckIcon,
  ShieldIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('sidebar-open');
    } else {
      document.body.classList.remove('sidebar-open');
    }
    return () => document.body.classList.remove('sidebar-open');
  }, [isOpen]);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { isAdmin, canAccessPath } = usePermissions();

  const allMenuItems = [
    { id: 0, label: 'Dashboard',          icon: LayoutDashboardIcon, path: '/dashboard'   },
    { id: 1, label: 'Stok İşlemleri',     icon: PackageIcon,         path: '/stok'         },
    { id: 2, label: 'Satın Alma',          icon: ShoppingBagIcon,     path: '/satin-alma'   },
    { id: 3, label: 'Satışlar',            icon: ShoppingCartIcon,    path: '/satislar'     },
    { id: 4, label: 'Üretim Yönetimi',     icon: FactoryIcon,         path: '/uretim'       },
    { id: 5, label: 'Finans & Cari',       icon: LandmarkIcon,        path: '/finans'       },
    { id: 6, label: 'Chatbot',             icon: MessageSquareIcon,   path: '/chatbot'      },
    { id: 7, label: 'Dokümanlarım',        icon: FileTextIcon,        path: '/dokumanlar'   },
    { id: 8, label: 'Çalışan İşlemleri',  icon: UsersIcon,           path: '/calisanlar'   },
    { id: 9, label: 'İş İlanları',         icon: BriefcaseIcon,       path: '/is-ilanlari'  },
    { id: 10, label: 'Saha Servis',         icon: WrenchIcon,          path: '/saha-servis'  },
    { id: 11, label: 'Masraf Yönetimi',    icon: WalletIcon,          path: '/masraf-yonetimi' },
    { id: 13, label: 'Proje Yönetimi',     icon: FolderKanbanIcon,    path: '/proje-yonetimi' },
    { id: 14, label: 'Filo Yönetimi',       icon: TruckIcon,           path: '/filo-yonetimi'   },
    { id: 15, label: 'Kalite Yönetimi',      icon: ShieldCheckIcon,     path: '/kalite-yonetimi' },
    { id: 12, label: 'Profil',             icon: UserIcon,            path: '/profile'      },
    ...(isAdmin() ? [{ id: 99, label: 'Yönetim Paneli', icon: ShieldIcon, path: '/admin' }] : []),
  ];

  // Kullanıcının erişim iznine sahip olmadığı menü öğelerini gizle
  const menuItems = allMenuItems.filter(item =>
    item.path === '/admin' ? isAdmin() : canAccessPath(item.path)
  );

  const handleNavigation = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsOpen(false);
  };

  return (
    <>
      {/* Sidebar Toggle Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="sidebar-toggle"
        aria-label="Menüyü Aç"
      >
        <MenuIcon size={24} />
      </button>

      {/* Overlay */}
      {isOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar-header">
          <h2 className="sidebar-title">Menü</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="sidebar-close"
            aria-label="Menüyü Kapat"
          >
            <XIcon size={24} />
          </button>
        </div>

        {/* User Info */}
        <button 
          className="sidebar-user" 
          onClick={() => handleNavigation('/profile')}
          title="Profilime Git"
        >
          <div className="sidebar-user-avatar">
            {user?.picture ? (
              <img 
                src={user.picture} 
                alt={`${user.firstName} ${user.lastName}`}
                className="sidebar-avatar-image"
              />
            ) : (
              <UserIcon size={20} />
            )}
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">
              {user?.firstName} {user?.lastName}
            </span>
            <span className="sidebar-user-email">{user?.email}</span>
          </div>
        </button>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''}`}
                onClick={() => handleNavigation(item.path)}
              >
                <Icon size={20} className="sidebar-nav-icon" />
                <span className="sidebar-nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className="sidebar-footer">
          <button
            onClick={handleLogout}
            className="sidebar-logout"
          >
            <LogOutIcon size={20} className="sidebar-nav-icon" />
            <span className="sidebar-nav-label">Çıkış Yap</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
