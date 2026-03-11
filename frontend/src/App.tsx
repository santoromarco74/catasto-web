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
import NuovoComunePage from '@/pages/inserimento/ComunePage'
import NuovoPossessorePage from '@/pages/inserimento/PossessorePage'
import NuovaPartitaPage from '@/pages/inserimento/PartitaPage'
import NuovoImmobilePage from '@/pages/inserimento/ImmobilePage'
import RegistraProprietaPage from '@/pages/inserimento/ProprietaPage'
import RicercaPage from '@/pages/RicercaPage'
import EsportazioniPage from '@/pages/EsportazioniPage'
import ReportPage from '@/pages/ReportPage'
import StatistichePage from '@/pages/StatistichePage'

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
          <Route path="inserimento/comune"     element={<NuovoComunePage />} />
          <Route path="inserimento/possessore" element={<NuovoPossessorePage />} />
          <Route path="inserimento/partita"    element={<NuovaPartitaPage />} />
          <Route path="inserimento/localita"   element={<NuovoImmobilePage />} />
          <Route path="inserimento/proprieta"  element={<RegistraProprietaPage />} />
          <Route path="ricerca"       element={<RicercaPage />} />
          <Route path="esportazioni"  element={<EsportazioniPage />} />
          <Route path="report"        element={<ReportPage />} />
          <Route path="statistiche"   element={<StatistichePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}