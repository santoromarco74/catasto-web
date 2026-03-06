import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: number
  username: string
  nome_completo: string | null
  ruolo: 'admin' | 'archivista' | 'consultatore'
  email: string | null
}

interface AuthState {
  token: string | null
  user: User | null
  isAuthenticated: boolean
  login: (token: string, user: User) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      login: (token, user) => set({ token, user, isAuthenticated: true }),
      logout: () => set({ token: null, user: null, isAuthenticated: false }),
    }),
    {
      name: 'meridiana-auth',
      partialize: (s) => ({ token: s.token, user: s.user, isAuthenticated: s.isAuthenticated }),
    },
  ),
)

// Helper per i controlli ruolo
export const isAdmin = (user: User | null) => user?.ruolo === 'admin'
export const isArchivista = (user: User | null) =>
  user?.ruolo === 'admin' || user?.ruolo === 'archivista'