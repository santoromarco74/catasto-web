import { useNavigate } from 'react-router-dom'
import { LogOut, Database } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'

const roleLabel: Record<string, string> = {
  admin: 'Admin',
  archivista: 'Archivista',
  consultatore: 'Consultatore',
}

const roleColors: Record<string, string> = {
  admin:        'bg-red-100 text-red-700',
  archivista:   'bg-blue-100 text-blue-700',
  consultatore: 'bg-gray-100 text-gray-600',
}

export default function TopBar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="h-12 bg-white border-b border-gray-200 flex items-center px-4 gap-3 shrink-0 z-10">
      {/* Logo + titolo */}
      <span className="text-base font-bold text-gray-800 tracking-tight">Meridiana</span>
      <span className="text-xs text-gray-400 hidden sm:inline">— Archivio Catastale Storico</span>

      <div className="flex-1" />

      {/* Stato DB */}
      <span className="flex items-center gap-1 text-xs text-green-600">
        <Database size={13} />
        <span className="hidden sm:inline">Connesso</span>
      </span>

      <div className="w-px h-5 bg-gray-200" />

      {/* Nome utente */}
      {user && (
        <>
          <span className="text-sm text-gray-700">{user.nome_completo || user.username}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleColors[user.ruolo] ?? 'bg-gray-100 text-gray-600'}`}>
            {roleLabel[user.ruolo] ?? user.ruolo}
          </span>
        </>
      )}

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 border border-gray-200 rounded px-2 py-1 transition-colors"
      >
        <LogOut size={14} />
        <span className="hidden sm:inline">Logout</span>
      </button>
    </header>
  )
}