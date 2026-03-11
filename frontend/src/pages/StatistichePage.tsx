import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts'
import { BarChart3 } from 'lucide-react'
import client from '@/api/client'

const COLORS = ['#0078D4', '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16']

interface StatsAvanzate {
  per_stato: { stato: string; totale: number }[]
  per_tipo: { tipo: string; totale: number }[]
  per_natura: { natura: string; totale: number }[]
  per_classificazione: { classificazione: string; totale: number }[]
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">{title}</h3>
      {children}
    </div>
  )
}

export default function StatistichePage() {
  const { data, isLoading } = useQuery<StatsAvanzate>({
    queryKey: ['stats-avanzate'],
    queryFn: () => client.get('/statistiche/avanzate').then((r) => r.data),
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">Statistiche</h2>
        <p className="text-sm text-gray-400">Caricamento statistiche...</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 size={20} className="text-gray-600" />
        <h2 className="text-lg font-semibold text-gray-800">Statistiche Avanzate</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Partite per Stato */}
        {data?.per_stato && data.per_stato.length > 0 && (
          <ChartCard title="Partite per Stato">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={data.per_stato}
                  dataKey="totale"
                  nameKey="stato"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ stato, totale }) => `${stato}: ${totale}`}
                >
                  {data.per_stato.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Partite per Tipo */}
        {data?.per_tipo && data.per_tipo.length > 0 && (
          <ChartCard title="Partite per Tipo">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.per_tipo} margin={{ left: 0, right: 16 }}>
                <XAxis dataKey="tipo" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="totale" name="Partite" radius={[4, 4, 0, 0]}>
                  {data.per_tipo.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Immobili per Natura */}
        {data?.per_natura && data.per_natura.length > 0 && (
          <ChartCard title="Immobili per Natura">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.per_natura} layout="vertical" margin={{ left: 80, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="natura" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Bar dataKey="totale" name="Immobili" radius={[0, 4, 4, 0]}>
                  {data.per_natura.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Immobili per Classificazione */}
        {data?.per_classificazione && data.per_classificazione.length > 0 && (
          <ChartCard title="Immobili per Classificazione">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.per_classificazione} layout="vertical" margin={{ left: 100, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="classificazione" tick={{ fontSize: 10 }} width={100} />
                <Tooltip />
                <Bar dataKey="totale" name="Immobili" radius={[0, 4, 4, 0]}>
                  {data.per_classificazione.map((_, i) => (
                    <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Tabelle riepilogative */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {data?.per_stato?.map((s) => (
          <div key={s.stato} className="card p-4 text-center">
            <p className="text-2xl font-bold text-gray-800">{s.totale.toLocaleString('it-IT')}</p>
            <p className="text-sm text-gray-500 mt-1">Partite {s.stato}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
