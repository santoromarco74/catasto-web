import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/ui/DataTable'
import client from '@/api/client'

interface AuditRow {
  id: number
  timestamp: string
  username: string | null
  action: string
  table_name: string | null
  record_id: number | null
  details: any
}

const columns: ColumnDef<AuditRow>[] = [
  {
    accessorKey: 'timestamp',
    header: 'Data/Ora',
    cell: ({ getValue }) => new Date(getValue<string>()).toLocaleString('it-IT'),
  },
  { accessorKey: 'username',   header: 'Utente' },
  { accessorKey: 'action',     header: 'Azione' },
  { accessorKey: 'table_name', header: 'Tabella' },
  { accessorKey: 'record_id',  header: 'ID Record' },
]

export default function AuditPage() {
  const [page, setPage] = useState(0)
  const LIMIT = 100

  const { data, isLoading } = useQuery({
    queryKey: ['audit', page],
    queryFn: () =>
      client.get('/admin/audit', { params: { skip: page * LIMIT, limit: LIMIT } })
        .then((r) => r.data),
    placeholderData: (prev) => prev,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Audit Log</h2>
        <span className="text-sm text-gray-500">{data?.total ?? 0} eventi</span>
      </div>

      <DataTable<AuditRow>
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nessun evento registrato"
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
