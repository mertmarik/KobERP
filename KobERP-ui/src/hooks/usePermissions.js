import { useAuth } from '../context/AuthContext';

export const ROLES = {
  ERP_ADMIN:             'ERP_ADMIN',
  STOK_YONETICISI:       'STOK_YONETICISI',
  STOK_PERSONELI:        'STOK_PERSONELI',
  SATIN_ALMA_YONETICISI: 'SATIN_ALMA_YONETICISI',
  SATIN_ALMA_PERSONELI:  'SATIN_ALMA_PERSONELI',
  SATIS_YONETICISI:      'SATIS_YONETICISI',
  SATIS_PERSONELI:       'SATIS_PERSONELI',
  URETIM_YONETICISI:     'URETIM_YONETICISI',
  URETIM_PERSONELI:      'URETIM_PERSONELI',
  FINANS_YONETICISI:     'FINANS_YONETICISI',
  FINANS_PERSONELI:      'FINANS_PERSONELI',
  IK_YONETICISI:         'IK_YONETICISI',
  IK_PERSONELI:          'IK_PERSONELI',
};

/**
 * null  → herkese açık (giriş yapmış herhangi bir kullanıcı)
 * array → sadece listedeki rollere izinli (ERP_ADMIN her zaman eklenir)
 */
export const ROUTE_PERMISSIONS = {
  '/dashboard':        null,
  '/chatbot':          null,
  '/profile':          null,
  '/dokumanlar':       null,
  '/masraf-yonetimi':  null,
  '/proje-yonetimi':   null,

  '/stok': [
    ROLES.STOK_YONETICISI,
    ROLES.STOK_PERSONELI,
  ],
  '/satin-alma': [
    ROLES.SATIN_ALMA_YONETICISI,
    ROLES.SATIN_ALMA_PERSONELI,
    ROLES.FINANS_YONETICISI,
  ],
  '/satislar': [
    ROLES.SATIS_YONETICISI,
    ROLES.SATIS_PERSONELI,
    ROLES.FINANS_YONETICISI,
  ],
  '/uretim': [
    ROLES.URETIM_YONETICISI,
    ROLES.URETIM_PERSONELI,
    ROLES.STOK_YONETICISI,
  ],
  '/finans': [
    ROLES.FINANS_YONETICISI,
    ROLES.FINANS_PERSONELI,
  ],
  '/calisanlar': [
    ROLES.IK_YONETICISI,
    ROLES.IK_PERSONELI,
  ],
  '/is-ilanlari': [
    ROLES.IK_YONETICISI,
    ROLES.IK_PERSONELI,
  ],
  '/saha-servis': [
    ROLES.SATIS_YONETICISI,
    ROLES.SATIS_PERSONELI,
  ],
  '/filo-yonetimi': [
    ROLES.IK_YONETICISI,
    ROLES.FINANS_YONETICISI,
  ],
  '/kalite-yonetimi': [
    ROLES.URETIM_YONETICISI,
    ROLES.URETIM_PERSONELI,
    ROLES.STOK_YONETICISI,
  ],
};

export const usePermissions = () => {
  const { user } = useAuth();
  const roles = user?.roles || [];

  const isAdmin = () => roles.includes(ROLES.ERP_ADMIN);

  const hasRole = (role) => roles.includes(role);

  const hasAnyRole = (...roleList) => roleList.some(r => roles.includes(r));

  /**
   * Belirli bir route path'ine erişim izni var mı?
   * ERP_ADMIN her zaman true döner.
   * null olan (herkese açık) route'lara herkes erişebilir.
   */
  const canAccessPath = (path) => {
    if (isAdmin()) return true;
    const allowed = ROUTE_PERMISSIONS[path];
    if (allowed === null || allowed === undefined) return true;
    return allowed.some(r => roles.includes(r));
  };

  /**
   * Belirli bir modüle yazma/yönetme izni var mı?
   * Yöneticiler tam yetki, personel sadece okuma.
   */
  const canManage = (module) => {
    if (isAdmin()) return true;
    return roles.includes(`${module}_YONETICISI`);
  };

  return { hasRole, hasAnyRole, isAdmin, canAccessPath, canManage, roles };
};
