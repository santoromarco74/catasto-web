import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, FileSearch, Users, ScrollText, Building2 } from 'lucide-react'
import client from '@/api/client'

type ReportTab = 'possessore' | 'partita'

export default function ReportPage() {
  const [tab, setTab] = useState<ReportTab>('possessore')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const { data: possessoriResults } = useQuery({
    queryKey: ['report-poss-search', search],
    queryFn: () =>
      client.get('/possessori', { params: { search, limit: 20 } }).then((r) => r.data),
    enabled: tab === 'possessore' && search.length >= 2,
  })

  const { data: partiteResults } = useQuery({
    queryKey: ['report-partite-search', search],
    queryFn: () =>
      client.get('/partite', { params: { possessore: search, limit: 20 } }).then((r) => r.data),
    enabled: tab === 'partita' && search.length >= 2,
  })

  const { data: possessoreDetail } = useQuery({
    queryKey: ['report-possessore-detail', selectedId],
    queryFn: () => client.get(`/possessori/${selectedId}`).then((r) => r.data),
    enabled: tab === 'possessore' && selectedId !== null,
  })

  const { data: partitaDetail } = useQuery({
    queryKey: ['report-partita-detail', selectedId],
    queryFn: () => client.get(`/partite/${selectedId}`).then((r) => r.data),
    enabled: tab === 'partita' && selectedId !== null,
  })

  const handleTabChange = (t: ReportTab) => {
    setTab(t)
    setSearch('')
    setSelectedId(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <FileSearch size={20} className="text-gray-600" />
        <h2 className="text-lg font-semibold text-gray-800">Report</h2>
      </div>

      {/* Tab */}
      <div className="flex gap-1 border-b border-gray-200">
        {(['possessore', 'partita'] as ReportTab[]).map((t) => (
          <button
            key={t}
            onClick={() => handleTabChange(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'possessore' ? 'Report Possessore' : 'Report Partita'}
          </button>
        ))}
      </div>

      {/* Ricerca */}
      <div className="flex gap-3 items-start">
        <div className="relative max-w-sm w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9"
            placeholder={tab === 'possessore' ? 'Cerca possessore per nome...' : 'Cerca partita per possessore...'}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSelectedId(null) }}
          />
        </div>
      </div>

      {/* Lista risultati ricerca */}
      {search.length >= 2 && !selectedId && (
        <div className="card divide-y divide-gray-100 max-w-lg">
          {tab === 'possessore' && possessoriResults?.items?.length === 0 && (
            <p className="p-4 text-sm text-gray-500">Nessun possessore trovato</p>
          )}
          {tab === 'possessore' && possessoriResults?.items?.map((p: any) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors"
            >
              <p className="text-sm font-medium text-gray-800">{p.cognome_nome}</p>
              <p className="text-xs text-gray-500">{p.nome_completo} — {p.comune_nome} — {p.num_partite} partite</p>
            </button>
          ))}
          {tab === 'partita' && partiteResults?.items?.length === 0 && (
            <p className="p-4 text-sm text-gray-500">Nessuna partita trovata</p>
          )}
          {tab === 'partita' && partiteResults?.items?.map((p: any) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors"
            >
              <p className="text-sm font-medium text-gray-800">
                {p.comune_nome} — Partita n. {p.numero_partita}
              </p>
              <p className="text-xs text-gray-500">{p.tipo} — {p.stato}</p>
            </button>
          ))}
        </div>
      )}

      {/* Report Possessore */}
      {tab === 'possessore' && possessoreDetail && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <button onClick={() => setSelectedId(null)} className="text-sm text-primary-500 hover:underline">
              ← Nuova ricerca
            </button>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-amber-50 rounded-lg">
                <Users size={20} className="text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">{possessoreDetail.cognome_nome}</h3>
                <p className="text-sm text-gray-500">
                  {possessoreDetail.nome_completo && `${possessoreDetail.nome_completo} — `}
                  {possessoreDetail.paternita && `${possessoreDetail.paternita} — `}
                  {possessoreDetail.comune_nome}
                </p>
              </div>
            </div>

            <h4 className="text-sm font-semibold text-gray-700 mb-2">
              Partite ({possessoreDetail.partite?.length ?? 0})
            </h4>
            {possessoreDetail.partite?.length === 0 ? (
              <p className="text-sm text-gray-400">Nessuna partita associata</p>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
                {possessoreDetail.partite?.map((p: any) => (
                  <div key={p.id} className="px-4 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {p.comune_nome} — n. {p.numero_partita}
                      </p>
                      <p className="text-xs text-gray-500">{p.tipo} · {p.tipo_diritto} {p.quota && `(${p.quota})`}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      p.stato === 'attiva' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                    }`}>{p.stato}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Report Partita */}
      {tab === 'partita' && partitaDetail && (
        <div className="space-y-4">
          <div>
            <button onClick={() => setSelectedId(null)} className="text-sm text-primary-500 hover:underline">
              ← Nuova ricerca
            </button>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-violet-50 rounded-lg">
                <ScrollText size={20} className="text-violet-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">
                  Partita n. {partitaDetail.numero_partita} — {partitaDetail.comune_nome}
                </h3>
                <p className="text-sm text-gray-500">
                  {partitaDetail.tipo} ·{' '}
                  <span className={`font-medium ${partitaDetail.stato === 'attiva' ? 'text-emerald-600' : 'text-gray-400'}`}>
                    {partitaDetail.stato}
                  </span>
                  {partitaDetail.data_impianto && ` · Impianto: ${partitaDetail.data_impianto}`}
                </p>
              </div>
            </div>

            {/* Possessori */}
            <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
              <Users size={14} /> Possessori ({partitaDetail.possessori?.length ?? 0})
            </h4>
            {partitaDetail.possessori?.length === 0 ? (
              <p className="text-sm text-gray-400 mb-4">Nessun possessore associato</p>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-lg mb-4">
                {partitaDetail.possessori?.map((p: any) => (
                  <div key={p.id} className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-800">{p.cognome_nome}</p>
                    <p className="text-xs text-gray-500">
                      {p.tipo_diritto && `${p.tipo_diritto}`}{p.quota && ` — ${p.quota}`}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Immobili */}
            <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
              <Building2 size={14} /> Immobili ({partitaDetail.immobili?.length ?? 0})
            </h4>
            {partitaDetail.immobili?.length === 0 ? (
              <p className="text-sm text-gray-400">Nessun immobile associato</p>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
                {partitaDetail.immobili?.map((i: any) => (
                  <div key={i.id} className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-800">
                      {i.natura ?? 'N/D'} — {i.localita_nome ?? ''}
                    </p>
                    <p className="text-xs text-gray-500">
                      {[i.numero_mappa && `mappa ${i.numero_mappa}`, i.classe && `cl. ${i.classe}`,
                        i.consistenza, i.classificazione].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {partitaDetail.note && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-xs font-medium text-gray-500 mb-1">Note</p>
                <p className="text-sm text-gray-700">{partitaDetail.note}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
