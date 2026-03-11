import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, Search } from 'lucide-react'
import client from '@/api/client'

const EMPTY = { possessore_id: '', partita_id: '', tipo_diritto: '', quota: '' }

export default function RegistraProprietaPage() {
  const qc = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const [searchPoss, setSearchPoss] = useState('')
  const [comuneId, setComuneId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const { data: comuniData } = useQuery({
    queryKey: ['comuni', '', 0],
    queryFn: () => client.get('/comuni', { params: { limit: 500 } }).then((r) => r.data),
  })

  const { data: possessoriData } = useQuery({
    queryKey: ['possessori-select', searchPoss],
    queryFn: () =>
      client.get('/possessori', { params: { search: searchPoss || undefined, limit: 100 } })
        .then((r) => r.data),
  })

  const { data: partiteData } = useQuery({
    queryKey: ['partite-select', comuneId],
    queryFn: () =>
      client.get('/partite', { params: { comune_id: comuneId || undefined, limit: 500 } })
        .then((r) => r.data),
  })

  const mutation = useMutation({
    mutationFn: (body: typeof form) =>
      client.post('/proprieta', {
        possessore_id: Number(body.possessore_id),
        partita_id: Number(body.partita_id),
        tipo_diritto: body.tipo_diritto || null,
        quota: body.quota || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['possessori'] })
      qc.invalidateQueries({ queryKey: ['partite'] })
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
      <h2 className="text-lg font-semibold text-gray-800">Registra Proprietà</h2>
      <p className="text-sm text-gray-500">Collega un possessore a una partita catastale.</p>

      <div className="card p-5 space-y-4">
        {error && <p className="text-sm text-red-500">{error}</p>}
        {success && (
          <div className="flex items-center gap-2 text-sm text-emerald-600">
            <CheckCircle size={16} /> Proprietà registrata con successo
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Cerca Possessore</label>
          <div className="relative mb-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-8" placeholder="Digita per filtrare..."
              value={searchPoss} onChange={(e) => setSearchPoss(e.target.value)} />
          </div>
          <select className="input" value={form.possessore_id} onChange={set('possessore_id')}>
            <option value="">— Seleziona possessore —</option>
            {possessoriData?.items?.map((p: { id: number; cognome_nome: string; comune_nome: string }) => (
              <option key={p.id} value={p.id}>{p.cognome_nome} — {p.comune_nome}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Filtra Partite per Comune</label>
          <select className="input mb-2" value={comuneId} onChange={(e) => { setComuneId(e.target.value); setForm((s) => ({ ...s, partita_id: '' })) }}>
            <option value="">— Tutti i comuni —</option>
            {comuniData?.items?.map((c: { id: number; nome: string; provincia: string }) => (
              <option key={c.id} value={c.id}>{c.nome} ({c.provincia})</option>
            ))}
          </select>
          <select className="input" value={form.partita_id} onChange={set('partita_id')}>
            <option value="">— Seleziona partita —</option>
            {partiteData?.items?.map((p: { id: number; numero_partita: number; comune_nome: string; stato: string }) => (
              <option key={p.id} value={p.id}>
                {p.comune_nome} — n. {p.numero_partita} ({p.stato})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Tipo Diritto</label>
            <input className="input" value={form.tipo_diritto} onChange={set('tipo_diritto')}
              placeholder="es. Proprietà, Usufrutto" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Quota</label>
            <input className="input" value={form.quota} onChange={set('quota')}
              placeholder="es. 1/2, 100%" />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            className="btn-primary"
            onClick={() => mutation.mutate(form)}
            disabled={mutation.isPending || !form.possessore_id || !form.partita_id}
          >
            {mutation.isPending ? 'Salvataggio...' : 'Registra Proprietà'}
          </button>
          <button className="btn-secondary" onClick={() => { setForm(EMPTY); setError('') }}>
            Azzera
          </button>
        </div>
      </div>
    </div>
  )
}
