import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, FileSpreadsheet, FileText } from 'lucide-react'
import client from '@/api/client'

interface ExportCardProps {
  title: string
  description: string
  filters: React.ReactNode
  onExport: (formato: 'excel' | 'csv') => void
  loading: boolean
}

function ExportCard({ title, description, filters, onExport, loading }: ExportCardProps) {
  return (
    <div className="card p-5 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-800">{title}</h3>
        <p className="text-sm text-gray-500 mt-0.5">{description}</p>
      </div>
      {filters}
      <div className="flex gap-2 pt-1">
        <button
          className="btn-primary flex items-center gap-2"
          onClick={() => onExport('excel')}
          disabled={loading}
        >
          <FileSpreadsheet size={15} />
          {loading ? 'Esportazione...' : 'Excel (.xlsx)'}
        </button>
        <button
          className="btn-secondary flex items-center gap-2"
          onClick={() => onExport('csv')}
          disabled={loading}
        >
          <FileText size={15} /> CSV
        </button>
      </div>
    </div>
  )
}

async function downloadFile(url: string, params: Record<string, any>, filename: string) {
  const response = await client.get(url, { params, responseType: 'blob' })
  const href = URL.createObjectURL(new Blob([response.data]))
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  a.click()
  URL.revokeObjectURL(href)
}

export default function EsportazioniPage() {
  const [loadingPartite, setLoadingPartite] = useState(false)
  const [loadingPossessori, setLoadingPossessori] = useState(false)
  const [loadingImmobili, setLoadingImmobili] = useState(false)

  const [filtriPartite, setFiltriPartite] = useState({ comune_id: '', stato: '' })
  const [filtriPossessori, setFiltriPossessori] = useState({ search: '', comune_id: '' })
  const [filtriImmobili, setFiltriImmobili] = useState({ comune_id: '', natura: '' })

  const { data: comuniData } = useQuery({
    queryKey: ['comuni', '', 0],
    queryFn: () => client.get('/comuni', { params: { limit: 500 } }).then((r) => r.data),
  })
  const comuni = comuniData?.items ?? []

  const handlePartite = async (formato: 'excel' | 'csv') => {
    setLoadingPartite(true)
    try {
      await downloadFile('/esportazioni/partite', {
        formato,
        comune_id: filtriPartite.comune_id || undefined,
        stato: filtriPartite.stato || undefined,
      }, `partite.${formato === 'excel' ? 'xlsx' : 'csv'}`)
    } finally {
      setLoadingPartite(false)
    }
  }

  const handlePossessori = async (formato: 'excel' | 'csv') => {
    setLoadingPossessori(true)
    try {
      await downloadFile('/esportazioni/possessori', {
        formato,
        search: filtriPossessori.search || undefined,
        comune_id: filtriPossessori.comune_id || undefined,
      }, `possessori.${formato === 'excel' ? 'xlsx' : 'csv'}`)
    } finally {
      setLoadingPossessori(false)
    }
  }

  const handleImmobili = async (formato: 'excel' | 'csv') => {
    setLoadingImmobili(true)
    try {
      await downloadFile('/esportazioni/immobili', {
        formato,
        comune_id: filtriImmobili.comune_id || undefined,
        natura: filtriImmobili.natura || undefined,
      }, `immobili.${formato === 'excel' ? 'xlsx' : 'csv'}`)
    } finally {
      setLoadingImmobili(false)
    }
  }

  const ComuneSelect = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <div>
      <label className="block text-sm font-medium text-gray-600 mb-1">Comune</label>
      <select className="input max-w-xs" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Tutti i comuni</option>
        {comuni.map((c: { id: number; nome: string; provincia: string }) => (
          <option key={c.id} value={c.id}>{c.nome} ({c.provincia})</option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Download size={20} className="text-gray-600" />
        <h2 className="text-lg font-semibold text-gray-800">Esportazioni</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ExportCard
          title="Partite"
          description="Esporta le partite catastali con filtri opzionali"
          loading={loadingPartite}
          onExport={handlePartite}
          filters={
            <div className="space-y-3">
              <ComuneSelect
                value={filtriPartite.comune_id}
                onChange={(v) => setFiltriPartite((s) => ({ ...s, comune_id: v }))}
              />
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Stato</label>
                <select
                  className="input max-w-xs"
                  value={filtriPartite.stato}
                  onChange={(e) => setFiltriPartite((s) => ({ ...s, stato: e.target.value }))}
                >
                  <option value="">Tutti gli stati</option>
                  <option value="attiva">Attiva</option>
                  <option value="inattiva">Inattiva</option>
                </select>
              </div>
            </div>
          }
        />

        <ExportCard
          title="Possessori"
          description="Esporta i possessori con filtri opzionali"
          loading={loadingPossessori}
          onExport={handlePossessori}
          filters={
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Cerca per nome</label>
                <input
                  className="input max-w-xs"
                  placeholder="es. Rossi"
                  value={filtriPossessori.search}
                  onChange={(e) => setFiltriPossessori((s) => ({ ...s, search: e.target.value }))}
                />
              </div>
              <ComuneSelect
                value={filtriPossessori.comune_id}
                onChange={(v) => setFiltriPossessori((s) => ({ ...s, comune_id: v }))}
              />
            </div>
          }
        />

        <ExportCard
          title="Immobili"
          description="Esporta gli immobili con filtri opzionali"
          loading={loadingImmobili}
          onExport={handleImmobili}
          filters={
            <div className="space-y-3">
              <ComuneSelect
                value={filtriImmobili.comune_id}
                onChange={(v) => setFiltriImmobili((s) => ({ ...s, comune_id: v }))}
              />
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Natura</label>
                <input
                  className="input max-w-xs"
                  placeholder="es. Fabbricato"
                  value={filtriImmobili.natura}
                  onChange={(e) => setFiltriImmobili((s) => ({ ...s, natura: e.target.value }))}
                />
              </div>
            </div>
          }
        />
      </div>
    </div>
  )
}
