import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { DataTable } from '@/components/ui/DataTable'
import client from '@/api/client'

type Tab = 'partite' | 'possessori' | 'immobili'

const TAB_LABELS: Record<Tab, string> = {
  partite: 'Partite',
  possessori: 'Possessori',
  immobili: 'Immobili',
}

const partiteColumns: ColumnDef<any>[] = [
  { accessorKey: 'comune_nome',     header: 'Comune' },
  { accessorKey: 'numero_partita',  header: 'N. Partita' },
  { accessorKey: 'tipo',            header: 'Tipo' },
  {
    accessorKey: 'stato',
    header: 'Stato',
    cell: ({ getValue }) => {
      const v = getValue<string>()
      return (
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          v === 'attiva' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
        }`}>{v}</span>
      )
    },
  },
  { accessorKey: 'data_impianto', header: 'Data Impianto' },
]

const possessoriColumns: ColumnDef<any>[] = [
  { accessorKey: 'cognome_nome',  header: 'Cognome e Nome' },
  { accessorKey: 'nome_completo', header: 'Nome Completo' },
  { accessorKey: 'paternita',     header: 'Paternità' },
  { accessorKey: 'comune_nome',   header: 'Comune' },
  { accessorKey: 'num_partite',   header: 'Partite' },
]

const immobiliColumns: ColumnDef<any>[] = [
  { accessorKey: 'comune_nome',    header: 'Comune' },
  { accessorKey: 'numero_partita', header: 'N. Partita' },
  { accessorKey: 'natura',         header: 'Natura' },
  { accessorKey: 'localita_nome',  header: 'Località' },
  { accessorKey: 'numero_mappa',   header: 'N. Mappa' },
  { accessorKey: 'classificazione',header: 'Classificazione' },
]

export default function RicercaPage() {
  const [tab, setTab] = useState<Tab>('partite')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const LIMIT = 50

  const handleTabChange = (t: Tab) => { setTab(t); setSearch(''); setPage(0) }

  const { data: partiteData, isLoading: loadPartite } = useQuery({
    queryKey: ['ricerca-partite', search, page],
    queryFn: () =>
      client.get('/partite', {
        params: { possessore: search || undefined, skip: page * LIMIT, limit: LIMIT },
      }).then((r) => r.data),
    enabled: tab === 'partite',
    placeholderData: (prev) => prev,
  })

  const { data: possessoriData, isLoading: loadPoss } = useQuery({
    queryKey: ['ricerca-possessori', search, page],
    queryFn: () =>
      client.get('/possessori', {
        params: { search: search || undefined, skip: page * LIMIT, limit: LIMIT },
      }).then((r) => r.data),
    enabled: tab === 'possessori',
    placeholderData: (prev) => prev,
  })

  const { data: immobiliData, isLoading: loadImm } = useQuery({
    queryKey: ['ricerca-immobili', search, page],
    queryFn: () =>
      client.get('/immobili', {
        params: { localita: search || undefined, skip: page * LIMIT, limit: LIMIT },
      }).then((r) => r.data),
    enabled: tab === 'immobili',
    placeholderData: (prev) => prev,
  })

  const activeData = tab === 'partite' ? partiteData : tab === 'possessori' ? possessoriData : immobiliData
  const isLoading = tab === 'partite' ? loadPartite : tab === 'possessori' ? loadPoss : loadImm
  const columns = tab === 'partite' ? partiteColumns : tab === 'possessori' ? possessoriColumns : immobiliColumns
  const placeholders: Record<Tab, string> = {
    partite: 'Cerca per possessore...',
    possessori: 'Cerca per nome o cognome...',
    immobili: 'Cerca per località...',
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-800">Ricerca Avanzata</h2>

      {/* Tab */}
      <div className="flex gap-1 border-b border-gray-200">
        {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => handleTabChange(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="relative max-w-sm w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9"
            placeholder={placeholders[tab]}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0) }}
          />
        </div>
        <span className="text-sm text-gray-500">{activeData?.total ?? 0} risultati</span>
      </div>

      <DataTable
        data={activeData?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nessun risultato trovato"
      />

      {activeData && activeData.total > LIMIT && (
        <div className="flex items-center gap-3 justify-end text-sm">
          <button className="btn-secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Precedente
          </button>
          <span className="text-gray-500">
            Pagina {page + 1} di {Math.ceil(activeData.total / LIMIT)}
          </span>
          <button
            className="btn-secondary"
            disabled={(page + 1) * LIMIT >= activeData.total}
            onClick={() => setPage((p) => p + 1)}
          >
            Successiva
          </button>
        </div>
      )}
    </div>
  )
}
