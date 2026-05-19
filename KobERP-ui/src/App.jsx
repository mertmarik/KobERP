import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import FinancialDashboard from './pages/FinancialDashboard'
import ChatbotPage from './pages/ChatbotPage'
import StockManagementPage from './pages/StockManagementPage'
import PurchasingPage from './pages/PurchasingPage'
import FinanceAccountingPage from './pages/FinanceAccountingPage'
import DocumentsPage from './pages/DocumentsPage'
import EmployeesPage from './pages/EmployeesPage'
import JobPostingsPage from './pages/JobPostingsPage'
import SalesPage from './pages/SalesPage'
import ProductionPage from './pages/ProductionPage'
import FieldServicePage from './pages/FieldServicePage'
import ExpenseManagementPage from './pages/ExpenseManagementPage'
import ProjectManagementPage from './pages/ProjectManagementPage'
import FleetManagementPage from './pages/FleetManagementPage'
import QmsManagementPage from './pages/QmsManagementPage'
import AdminPage from './pages/AdminPage'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminProtectedRoute from './components/AdminProtectedRoute'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import ProtectedRoute from './components/ProtectedRoute'
import { ROUTE_PERMISSIONS } from './hooks/usePermissions'
import Auth0ProviderWithNavigate from './components/Auth0ProviderWithNavigate'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import './styles/auth.css'

// Root redirect component
const RootRedirect = () => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return <div>Loading...</div>;
  }
  
  return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
};

function App() {
  return (
    <ThemeProvider>
    <BrowserRouter>
      <Auth0ProviderWithNavigate>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <FinancialDashboard />
              </ProtectedRoute>
            } />
            <Route path="/chatbot" element={
              <ProtectedRoute>
                <ChatbotPage />
              </ProtectedRoute>
            } />
            <Route path="/stok" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/stok']}>
                <StockManagementPage />
              </ProtectedRoute>
            } />
            <Route path="/dokumanlar" element={
              <ProtectedRoute>
                <DocumentsPage />
              </ProtectedRoute>
            } />
            <Route path="/calisanlar" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/calisanlar']}>
                <EmployeesPage />
              </ProtectedRoute>
            } />
            <Route path="/is-ilanlari" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/is-ilanlari']}>
                <JobPostingsPage />
              </ProtectedRoute>
            } />
            <Route path="/satislar" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/satislar']}>
                <SalesPage />
              </ProtectedRoute>
            } />
            <Route path="/satin-alma" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/satin-alma']}>
                <PurchasingPage />
              </ProtectedRoute>
            } />
            <Route path="/uretim" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/uretim']}>
                <ProductionPage />
              </ProtectedRoute>
            } />
            <Route path="/finans" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/finans']}>
                <FinanceAccountingPage />
              </ProtectedRoute>
            } />
            <Route path="/saha-servis" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/saha-servis']}>
                <FieldServicePage />
              </ProtectedRoute>
            } />
            <Route path="/masraf-yonetimi" element={
              <ProtectedRoute>
                <ExpenseManagementPage />
              </ProtectedRoute>
            } />
            <Route path="/proje-yonetimi" element={
              <ProtectedRoute>
                <ProjectManagementPage />
              </ProtectedRoute>
            } />
            <Route path="/filo-yonetimi" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/filo-yonetimi']}>
                <FleetManagementPage />
              </ProtectedRoute>
            } />
            <Route path="/kalite-yonetimi" element={
              <ProtectedRoute allowedRoles={ROUTE_PERMISSIONS['/kalite-yonetimi']}>
                <QmsManagementPage />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={
              <AdminProtectedRoute>
                <AdminPage />
              </AdminProtectedRoute>
            } />
          </Routes>
        </AuthProvider>
      </Auth0ProviderWithNavigate>
    </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
