import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { DataTable } from '@/components/ui/DataTable'
import client from '@/api/client'

interface Immobile {
  id: number
  natura: string
  localita_nome: string | null
  numero_mappa: string | null
  classe: string | null
  consistenza: string | null
  classificazione: string | null
  numero_partita: number
  comune_nome: string
}

const columns: ColumnDef<Immobile>[] = [
  { accessorKey: 'comune_nome',    header: 'Comune' },
  { accessorKey: 'numero_partita', header: 'Partita' },
  { accessorKey: 'natura',         header: 'Natura' },
  { accessorKey: 'localita_nome',  header: 'Località' },
  { accessorKey: 'numero_mappa',   header: 'N. Mappa' },
  { accessorKey: 'classe',         header: 'Classe' },
  { accessorKey: 'classificazione',header: 'Classificazione' },
]

export default function ImmobiliPage() {
  const [natura, setNatura] = useState('')
  const [localita, setLocalita] = useState('')
  const [page, setPage] = useState(0)
  const LIMIT = 50

  const { data, isLoading } = useQuery({
    queryKey: ['immobili', natura, localita, page],
    queryFn: () =>
      client.get('/immobili', {
        params: {
          natura: natura || undefined,
          localita: localita || undefined,
          skip: page * LIMIT, limit: LIMIT,
        },
      }).then((r) => r.data),
    placeholderData: (prev) => prev,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Immobili</h2>
        <span className="text-sm text-gray-500">{data?.total ?? 0} totali</span>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative max-w-xs flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9" placeholder="Natura..." value={natura}
            onChange={(e) => { setNatura(e.target.value); setPage(0) }} />
        </div>
        <div className="relative max-w-xs flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9" placeholder="Località..." value={localita}
            onChange={(e) => { setLocalita(e.target.value); setPage(0) }} />
        </div>
      </div>

      <DataTable<Immobile>
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nessun immobile trovato"
      />

      {data && data.total > LIMIT && (
        <div className="flex items-center gap-3 justify-end text-sm">
          <button className="btn-secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Precedente</button>
          <span className="text-gray-500">Pagina {page + 1} di {Math.ceil(data.total / LIMIT)}</span>
          <button className="btn-secondary" disabled={(page + 1) * LIMIT >= data.total} onClick={() => setPage((p) => p + 1)}>Successiva</button>
        </div>
      )}
    </div>
  )
}