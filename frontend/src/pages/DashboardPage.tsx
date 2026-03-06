import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { ScrollText, Building2, Users, Home } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import client from '@/api/client'

interface Stats {
  n_comuni: number
  n_partite: number
  n_partite_attive: number
  n_possessori: number
  n_immobili: number
  top_comuni: { nome: string; num_partite: number }[]
}

function StatCard({ label, value, icon, color }: {
  label: string; value: number | undefined; icon: React.ReactNode; color: string
}) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`p-3 rounded-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-800">
          {value?.toLocaleString('it-IT') ?? '—'}
        </p>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuthStore()

  const { data, isLoading } = useQuery<Stats>({
    queryKey: ['stats-dashboard'],
    queryFn: () => client.get('/statistiche/dashboard').then((r) => r.data),
  })

  return (
    <div className="space-y-6">
      {/* Intestazione */}
      <div>
        <h2 className="text-xl font-semibold text-gray-800">
          Benvenuto, {user?.nome_completo || user?.username}
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">
          {user?.ruolo} — {new Date().toLocaleDateString('it-IT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stat cards */}
      {isLoading ? (
        <div className="text-sm text-gray-400">Caricamento statistiche...</div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Comuni"    value={data?.n_comuni}     icon={<Home      size={20} className="text-blue-600" />}   color="bg-blue-50" />
          <StatCard label="Partite"   value={data?.n_partite}    icon={<ScrollText size={20} className="text-violet-600" />} color="bg-violet-50" />
          <StatCard label="Possessori"value={data?.n_possessori} icon={<Users     size={20} className="text-amber-600" />}  color="bg-amber-50" />
          <StatCard label="Immobili"  value={data?.n_immobili}   icon={<Building2 size={20} className="text-emerald-600" />}color="bg-emerald-50" />
        </div>
      )}

      {/* Grafico top comuni */}
      {data?.top_comuni && data.top_comuni.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Partite per Comune (top 10)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.top_comuni} margin={{ left: 0, right: 16 }}>
              <XAxis dataKey="nome" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="num_partite" name="Partite" radius={[4, 4, 0, 0]}>
                {data.top_comuni.map((_, i) => (
                  <Cell key={i} fill="#0078D4" fillOpacity={0.8 - i * 0.05} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}