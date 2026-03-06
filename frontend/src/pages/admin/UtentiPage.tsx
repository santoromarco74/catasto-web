import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { UserPlus, CheckCircle, XCircle } from 'lucide-react'
import { DataTable } from '@/components/ui/DataTable'
import client from '@/api/client'

interface Utente {
  id: number
  username: string
  nome_completo: string | null
  ruolo: string
  email: string | null
  attivo: boolean
}

const roleColors: Record<string, string> = {
  admin:        'bg-red-100 text-red-700',
  archivista:   'bg-blue-100 text-blue-700',
  consultatore: 'bg-gray-100 text-gray-500',
}

export default function UtentiPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ username: '', password: '', nome_completo: '', ruolo: 'consultatore', email: '' })
  const [error, setError] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['utenti'],
    queryFn: () => client.get('/admin/utenti').then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (body: typeof form) => client.post('/admin/utenti', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['utenti'] })
      setShowForm(false)
      setForm({ username: '', password: '', nome_completo: '', ruolo: 'consultatore', email: '' })
      setError('')
    },
    onError: (e: any) => setError(e.response?.data?.detail ?? 'Errore'),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, attivo }: { id: number; attivo: boolean }) =>
      client.patch(`/admin/utenti/${id}`, { attivo }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['utenti'] }),
  })

  const columns: ColumnDef<Utente>[] = [
    { accessorKey: 'username',      header: 'Username' },
    { accessorKey: 'nome_completo', header: 'Nome' },
    {
      accessorKey: 'ruolo',
      header: 'Ruolo',
      cell: ({ getValue }) => {
        const v = getValue<string>()
        return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleColors[v] ?? ''}`}>{v}</span>
      },
    },
    { accessorKey: 'email', header: 'Email' },
    {
      accessorKey: 'attivo',
      header: 'Attivo',
      cell: ({ row }) => (
        <button onClick={() => toggleMutation.mutate({ id: row.original.id, attivo: !row.original.attivo })}>
          {row.original.attivo
            ? <CheckCircle size={18} className="text-emerald-500" />
            : <XCircle size={18} className="text-red-400" />}
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Gestione Utenti</h2>
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowForm((s) => !s)}>
          <UserPlus size={15} /> Nuovo Utente
        </button>
      </div>

      {/* Form nuovo utente */}
      {showForm && (
        <div className="card p-5 space-y-3 max-w-lg">
          <h3 className="font-medium text-gray-700">Crea nuovo utente</h3>
          {error && <p className="text-sm text-red-500">{error}</p>}
          {(['username', 'password', 'nome_completo', 'email'] as const).map((f) => (
            <div key={f}>
              <label className="block text-sm font-medium text-gray-600 mb-1 capitalize">{f.replace('_', ' ')}</label>
              <input
                className="input"
                type={f === 'password' ? 'password' : 'text'}
                value={form[f]}
                onChange={(e) => setForm((s) => ({ ...s, [f]: e.target.value }))}
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Ruolo</label>
            <select className="input" value={form.ruolo}
              onChange={(e) => setForm((s) => ({ ...s, ruolo: e.target.value }))}>
              <option value="consultatore">Consultatore</option>
              <option value="archivista">Archivista</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-2 pt-1">
            <button className="btn-primary" onClick={() => createMutation.mutate(form)}
              disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Salvataggio...' : 'Crea Utente'}
            </button>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Annulla</button>
          </div>
        </div>
      )}

      <DataTable<Utente>
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nessun utente trovato"
      />
    </div>
  )
}
