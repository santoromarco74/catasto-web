import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { DataTable } from '@/components/ui/DataTable'
import client from '@/api/client'

interface Partita {
  id: number
  numero_partita: number
  tipo: string
  stato: string
  data_impianto: string | null
  comune_nome: string
}

const columns: ColumnDef<Partita>[] = [
  { accessorKey: 'comune_nome',   header: 'Comune' },
  { accessorKey: 'numero_partita',header: 'N. Partita' },
  { accessorKey: 'tipo',          header: 'Tipo' },
  {
    accessorKey: 'stato',
    header: 'Stato',
    cell: ({ getValue }) => {
      const v = getValue<string>()
      return (
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          v === 'attiva' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
        }`}>
          {v}
        </span>
      )
    },
  },
  { accessorKey: 'data_impianto', header: 'Data Impianto' },
]

export default function PartitePage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const LIMIT = 50

  const { data, isLoading } = useQuery({
    queryKey: ['partite', search, page],
    queryFn: () =>
      client.get('/partite', {
        params: { possessore: search || undefined, skip: page * LIMIT, limit: LIMIT },
      }).then((r) => r.data),
    placeholderData: (prev) => prev,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Partite Catastali</h2>
        <span className="text-sm text-gray-500">{data?.total ?? 0} totali</span>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Cerca per possessore..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
        />
      </div>

      <DataTable<Partita>
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nessuna partita trovata"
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