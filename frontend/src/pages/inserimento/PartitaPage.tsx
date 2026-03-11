import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle } from 'lucide-react'
import client from '@/api/client'

const EMPTY = {
  comune_id: '',
  numero_partita: '',
  tipo: 'principale',
  stato: 'attiva',
  data_impianto: '',
  note: '',
}

export default function NuovaPartitaPage() {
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
      client.post('/partite', {
        ...body,
        comune_id: Number(body.comune_id),
        numero_partita: Number(body.numero_partita),
        data_impianto: body.data_impianto || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['partite'] })
      setForm(EMPTY)
      setError('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    },
    onError: (e: any) => setError(e.response?.data?.detail ?? 'Errore durante il salvataggio'),
  })

  const set = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((s) => ({ ...s, [k]: e.target.value }))

  return (
    <div className="space-y-4 max-w-lg">
      <h2 className="text-lg font-semibold text-gray-800">Nuova Partita</h2>

      <div className="card p-5 space-y-4">
        {error && <p className="text-sm text-red-500">{error}</p>}
        {success && (
          <div className="flex items-center gap-2 text-sm text-emerald-600">
            <CheckCircle size={16} /> Partita salvata con successo
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Comune *</label>
          <select className="input" value={form.comune_id} onChange={set('comune_id')}>
            <option value="">— Seleziona comune —</option>
            {comuniData?.items?.map((c: { id: number; nome: string; provincia: string }) => (
              <option key={c.id} value={c.id}>{c.nome} ({c.provincia})</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Numero Partita *</label>
            <input className="input" type="number" min="1" value={form.numero_partita}
              onChange={set('numero_partita')} placeholder="es. 1234" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Data Impianto</label>
            <input className="input" type="date" value={form.data_impianto} onChange={set('data_impianto')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Tipo</label>
            <select className="input" value={form.tipo} onChange={set('tipo')}>
              <option value="principale">Principale</option>
              <option value="secondaria">Secondaria</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Stato</label>
            <select className="input" value={form.stato} onChange={set('stato')}>
              <option value="attiva">Attiva</option>
              <option value="inattiva">Inattiva</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Note</label>
          <textarea className="input resize-none" rows={3} value={form.note} onChange={set('note')} />
        </div>

        <div className="flex gap-2 pt-1">
          <button
            className="btn-primary"
            onClick={() => mutation.mutate(form)}
            disabled={mutation.isPending || !form.comune_id || !form.numero_partita}
          >
            {mutation.isPending ? 'Salvataggio...' : 'Salva Partita'}
          </button>
          <button className="btn-secondary" onClick={() => { setForm(EMPTY); setError('') }}>
            Azzera
          </button>
        </div>
      </div>
    </div>
  )
}
