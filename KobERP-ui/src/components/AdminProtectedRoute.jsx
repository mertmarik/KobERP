import { Navigate } from 'react-router-dom';
import { isAdminLoggedIn } from '../pages/AdminLoginPage';

const AdminProtectedRoute = ({ children }) => {
  if (!isAdminLoggedIn()) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
};

export default AdminProtectedRoute;
