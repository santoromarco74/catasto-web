import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { DataTable } from '@/components/ui/DataTable'
import client from '@/api/client'

interface Comune {
  id: number
  nome: string
  provincia: string
  regione: string
  codice_catastale: string | null
  num_partite: number
}

const columns: ColumnDef<Comune>[] = [
  { accessorKey: 'nome',              header: 'Comune' },
  { accessorKey: 'provincia',         header: 'Prov.' },
  { accessorKey: 'regione',           header: 'Regione' },
  { accessorKey: 'codice_catastale',  header: 'Cod. Catastale' },
  { accessorKey: 'num_partite',       header: 'Partite' },
]

export default function ComuniPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const LIMIT = 50

  const { data, isLoading } = useQuery({
    queryKey: ['comuni', search, page],
    queryFn: () =>
      client.get('/comuni', { params: { search: search || undefined, skip: page * LIMIT, limit: LIMIT } })
        .then((r) => r.data),
    placeholderData: (prev) => prev,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Comuni</h2>
        <span className="text-sm text-gray-500">{data?.total ?? 0} totali</span>
      </div>

      {/* Barra ricerca */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Cerca comune..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
        />
      </div>

      <DataTable<Comune>
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nessun comune trovato"
      />

      {/* Paginazione */}
      {data && data.total > LIMIT && (
        <div className="flex items-center gap-3 justify-end text-sm">
          <button
            className="btn-secondary"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            Precedente
          </button>
          <span className="text-gray-500">
            Pagina {page + 1} di {Math.ceil(data.total / LIMIT)}
          </span>
          <button
            className="btn-secondary"
            disabled={(page + 1) * LIMIT >= data.total}
            onClick={() => setPage((p) => p + 1)}
          >
            Successiva
          </button>
        </div>
      )}
    </div>
  )
}