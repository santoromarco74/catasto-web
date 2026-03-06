import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import AppLayout from '@/components/layout/AppLayout'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import ComuniPage from '@/pages/ComuniPage'
import PartiitePage from '@/pages/PartitePage'
import ImmobiliPage from '@/pages/ImmobiliPage'
import PossessoriPage from '@/pages/PossessoriPage'
import UtentiPage from '@/pages/admin/UtentiPage'
import AuditPage from '@/pages/admin/AuditPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"   element={<DashboardPage />} />
          <Route path="comuni"      element={<ComuniPage />} />
          <Route path="partite"     element={<PartiitePage />} />
          <Route path="immobili"    element={<ImmobiliPage />} />
          <Route path="possessori"  element={<PossessoriPage />} />
          <Route path="admin/utenti" element={<UtentiPage />} />
          <Route path="admin/audit"  element={<AuditPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}