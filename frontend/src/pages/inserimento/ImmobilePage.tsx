import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle } from 'lucide-react'
import client from '@/api/client'

const EMPTY = {
  partita_id: '',
  natura: '',
  localita_nome: '',
  numero_mappa: '',
  classe: '',
  consistenza: '',
  classificazione: '',
}

export default function NuovoImmobilePage() {
  const qc = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const [comuneId, setComuneId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const { data: comuniData } = useQuery({
    queryKey: ['comuni', '', 0],
    queryFn: () => client.get('/comuni', { params: { limit: 500 } }).then((r) => r.data),
  })

  const { data: partiteData } = useQuery({
    queryKey: ['partite-select', comuneId],
    queryFn: () =>
      client.get('/partite', { params: { comune_id: comuneId || undefined, limit: 500 } })
        .then((r) => r.data),
    enabled: true,
  })

  const mutation = useMutation({
    mutationFn: (body: typeof form) =>
      client.post('/immobili', { ...body, partita_id: Number(body.partita_id) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['immobili'] })
      setForm(EMPTY)
      setError('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    },
    onError: (e: any) => setError(e.response?.data?.detail ?? 'Errore durante il salvataggio'),
  })

  const set = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((s) => ({ ...s, [k]: e.target.value }))

  return (
    <div className="space-y-4 max-w-lg">
      <h2 className="text-lg font-semibold text-gray-800">Nuovo Immobile</h2>

      <div className="card p-5 space-y-4">
        {error && <p className="text-sm text-red-500">{error}</p>}
        {success && (
          <div className="flex items-center gap-2 text-sm text-emerald-600">
            <CheckCircle size={16} /> Immobile salvato con successo
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Filtra per Comune</label>
          <select className="input" value={comuneId} onChange={(e) => { setComuneId(e.target.value); setForm((s) => ({ ...s, partita_id: '' })) }}>
            <option value="">— Tutti i comuni —</option>
            {comuniData?.items?.map((c: { id: number; nome: string; provincia: string }) => (
              <option key={c.id} value={c.id}>{c.nome} ({c.provincia})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Partita *</label>
          <select className="input" value={form.partita_id} onChange={set('partita_id')}>
            <option value="">— Seleziona partita —</option>
            {partiteData?.items?.map((p: { id: number; numero_partita: number; comune_nome: string }) => (
              <option key={p.id} value={p.id}>
                {p.comune_nome} — n. {p.numero_partita}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Natura</label>
            <input className="input" value={form.natura} onChange={set('natura')}
              placeholder="es. Fabbricato" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Località</label>
            <input className="input" value={form.localita_nome} onChange={set('localita_nome')}
              placeholder="es. Centro storico" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">N. Mappa</label>
            <input className="input" value={form.numero_mappa} onChange={set('numero_mappa')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Classe</label>
            <input className="input" value={form.classe} onChange={set('classe')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Consistenza</label>
            <input className="input" value={form.consistenza} onChange={set('consistenza')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Classificazione</label>
            <input className="input" value={form.classificazione} onChange={set('classificazione')} />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            className="btn-primary"
            onClick={() => mutation.mutate(form)}
            disabled={mutation.isPending || !form.partita_id}
          >
            {mutation.isPending ? 'Salvataggio...' : 'Salva Immobile'}
          </button>
          <button className="btn-secondary" onClick={() => { setForm(EMPTY); setError('') }}>
            Azzera
          </button>
        </div>
      </div>
    </div>
  )
}
