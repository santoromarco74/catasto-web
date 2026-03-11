import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle } from 'lucide-react'
import client from '@/api/client'

const EMPTY = { nome: '', provincia: '', regione: '', codice_catastale: '', note: '' }

export default function NuovoComunePage() {
  const qc = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const mutation = useMutation({
    mutationFn: (body: typeof form) => client.post('/comuni', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comuni'] })
      setForm(EMPTY)
      setError('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    },
    onError: (e: any) => setError(e.response?.data?.detail ?? 'Errore durante il salvataggio'),
  })

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((s) => ({ ...s, [k]: e.target.value }))

  return (
    <div className="space-y-4 max-w-lg">
      <h2 className="text-lg font-semibold text-gray-800">Nuovo Comune</h2>

      <div className="card p-5 space-y-4">
        {error && <p className="text-sm text-red-500">{error}</p>}
        {success && (
          <div className="flex items-center gap-2 text-sm text-emerald-600">
            <CheckCircle size={16} /> Comune salvato con successo
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-600 mb-1">Nome *</label>
            <input className="input" value={form.nome} onChange={set('nome')} placeholder="es. Roma" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Provincia *</label>
            <input className="input" value={form.provincia} onChange={set('provincia')} placeholder="es. RM" maxLength={5} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Regione *</label>
            <input className="input" value={form.regione} onChange={set('regione')} placeholder="es. Lazio" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Codice Catastale</label>
            <input className="input" value={form.codice_catastale} onChange={set('codice_catastale')} placeholder="es. H501" maxLength={10} />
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
            disabled={mutation.isPending || !form.nome || !form.provincia || !form.regione}
          >
            {mutation.isPending ? 'Salvataggio...' : 'Salva Comune'}
          </button>
          <button className="btn-secondary" onClick={() => { setForm(EMPTY); setError('') }}>
            Azzera
          </button>
        </div>
      </div>
    </div>
  )
}
