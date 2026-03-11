import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Building2, ScrollText, Home, Users,
  FileSearch, Upload, BarChart3, ClipboardList, ShieldCheck,
  Database, Search,
} from 'lucide-react'
import { useAuthStore, isAdmin, isArchivista } from '@/store/authStore'
import { clsx } from 'clsx'

interface NavItem {
  label: string
  to: string
  icon: React.ReactNode
  adminOnly?: boolean
  archivistaOnly?: boolean
}

const sections: Array<{ title: string; items: NavItem[] }> = [
  {
    title: '',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: <LayoutDashboard size={16} /> },
    ],
  },
  {
    title: 'ARCHIVIO',
    items: [
      { label: 'Comuni',        to: '/comuni',      icon: <Home size={16} /> },
      { label: 'Partite',       to: '/partite',     icon: <ScrollText size={16} /> },
      { label: 'Immobili',      to: '/immobili',    icon: <Building2 size={16} /> },
      { label: 'Possessori',    to: '/possessori',  icon: <Users size={16} /> },
      { label: 'Ricerca',       to: '/ricerca',     icon: <Search size={16} /> },
    ],
  },
  {
    title: 'INSERIMENTO',
    items: [
      { label: 'Nuovo Comune',    to: '/inserimento/comune',    icon: <Home size={16} />,          archivistaOnly: true },
      { label: 'Nuovo Possessore',to: '/inserimento/possessore',icon: <Users size={16} />,         archivistaOnly: true },
      { label: 'Nuova Partita',   to: '/inserimento/partita',   icon: <ScrollText size={16} />,    archivistaOnly: true },
      { label: 'Nuovo Immobile',   to: '/inserimento/localita',  icon: <Building2 size={16} />,     archivistaOnly: true },
      { label: 'Reg. Proprietà',  to: '/inserimento/proprieta', icon: <ClipboardList size={16} />, archivistaOnly: true },
    ],
  },
  {
    title: 'ANALISI',
    items: [
      { label: 'Esportazioni', to: '/esportazioni', icon: <Upload size={16} /> },
      { label: 'Report',       to: '/report',       icon: <FileSearch size={16} /> },
      { label: 'Statistiche',  to: '/statistiche',  icon: <BarChart3 size={16} /> },
    ],
  },
  {
    title: 'SISTEMA',
    items: [
      { label: 'Gestione Utenti', to: '/admin/utenti', icon: <ShieldCheck size={16} />, adminOnly: true },
      { label: 'Audit Log',       to: '/admin/audit',  icon: <Database size={16} />,    adminOnly: true },
    ],
  },
]

export default function Sidebar() {
  const { user } = useAuthStore()

  return (
    <aside className="w-56 bg-white border-r border-gray-200 flex flex-col overflow-y-auto shrink-0">
      <nav className="flex flex-col py-2">
        {sections.map((section) => {
          const visibleItems = section.items.filter((item) => {
            if (item.adminOnly && !isAdmin(user)) return false
            if (item.archivistaOnly && !isArchivista(user)) return false
            return true
          })
          if (visibleItems.length === 0) return null

          return (
            <div key={section.title} className="mb-1">
              {section.title && (
                <p className="px-4 pt-3 pb-1 text-[10px] font-semibold tracking-widest text-gray-400 uppercase">
                  {section.title}
                </p>
              )}
              {visibleItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-2.5 mx-2 px-3 py-2 rounded-md text-sm transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-500 font-medium border-l-2 border-primary-500'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                    )
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}