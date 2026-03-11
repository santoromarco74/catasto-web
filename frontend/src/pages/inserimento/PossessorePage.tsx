import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle } from 'lucide-react'
import client from '@/api/client'

const EMPTY = { cognome_nome: '', nome_completo: '', paternita: '', comune_id: '' }

export default function NuovoPossessorePage() {
  const qc = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const { data: comuniData } = useQuery({
    queryKey: ['comuni', '', 0],
    queryFn: () => client.get('/comuni', { params: { limit: 500 } }).then((r) => r.data),
  })

  const mutation = useMutation({
    mutationFn: (body: typeof form) =>
      client.post('/possessori', { ...body, comune_id: Number(body.comune_id) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['possessori'] })
      setForm(EMPTY)
      setError('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    },
    onError: (e: any) => setError(e.response?.data?.detail ?? 'Errore durante il salvataggio'),
  })

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((s) => ({ ...s, [k]: e.target.value }))

  return (
    <div className="space-y-4 max-w-lg">
      <h2 className="text-lg font-semibold text-gray-800">Nuovo Possessore</h2>

      <div className="card p-5 space-y-4">
        {error && <p className="text-sm text-red-500">{error}</p>}
        {success && (
          <div className="flex items-center gap-2 text-sm text-emerald-600">
            <CheckCircle size={16} /> Possessore salvato con successo
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Cognome e Nome *</label>
          <input className="input" value={form.cognome_nome} onChange={set('cognome_nome')}
            placeholder="es. ROSSI MARIO" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Nome Completo</label>
          <input className="input" value={form.nome_completo} onChange={set('nome_completo')}
            placeholder="es. Mario Rossi" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Paternità</label>
          <input className="input" value={form.paternita} onChange={set('paternita')}
            placeholder="es. fu Giovanni" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Comune *</label>
          <select className="input" value={form.comune_id} onChange={set('comune_id')}>
            <option value="">— Seleziona comune —</option>
            {comuniData?.items?.map((c: { id: number; nome: string; provincia: string }) => (
              <option key={c.id} value={c.id}>{c.nome} ({c.provincia})</option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            className="btn-primary"
            onClick={() => mutation.mutate(form)}
            disabled={mutation.isPending || !form.cognome_nome || !form.comune_id}
          >
            {mutation.isPending ? 'Salvataggio...' : 'Salva Possessore'}
          </button>
          <button className="btn-secondary" onClick={() => { setForm(EMPTY); setError('') }}>
            Azzera
          </button>
        </div>
      </div>
    </div>
  )
}
