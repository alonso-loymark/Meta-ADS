'use client'

import { useEffect, useState } from 'react'
import { useAccount } from '@/lib/account-context'
import { Insight } from '@/lib/meta-api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Eye, MousePointer, DollarSign, TrendingUp } from 'lucide-react'

const DATE_PRESETS = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'last_7d', label: 'Últimos 7 días' },
  { value: 'last_14d', label: 'Últimos 14 días' },
  { value: 'last_30d', label: 'Últimos 30 días' },
  { value: 'this_month', label: 'Este mes' },
]

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  loading,
}: {
  title: string
  value: string
  icon: React.ElementType
  color: string
  loading: boolean
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{title}</p>
            {loading ? (
              <Skeleton className="h-7 w-24 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            )}
          </div>
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${color}`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const { selectedAccount, loading: accountLoading } = useAccount()
  const [insights, setInsights] = useState<Insight[]>([])
  const [loading, setLoading] = useState(false)
  const [datePreset, setDatePreset] = useState('last_7d')

  useEffect(() => {
    if (!selectedAccount) return
    setLoading(true)
    fetch(`/api/meta/insights?accountId=${selectedAccount.id}&datePreset=${datePreset}`)
      .then((r) => r.json())
      .then((d) => setInsights(d.data || []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [selectedAccount, datePreset])

  const totals = insights.reduce(
    (acc, row) => ({
      impressions: acc.impressions + parseInt(row.impressions || '0'),
      clicks: acc.clicks + parseInt(row.clicks || '0'),
      spend: acc.spend + parseFloat(row.spend || '0'),
      reach: acc.reach + parseInt(row.reach || '0'),
    }),
    { impressions: 0, clicks: 0, spend: 0, reach: 0 }
  )

  const ctr =
    totals.impressions > 0
      ? ((totals.clicks / totals.impressions) * 100).toFixed(2)
      : '0.00'

  const isLoading = accountLoading || loading

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            {selectedAccount?.name || 'Selecciona una cuenta publicitaria'}
          </p>
        </div>
        <Select value={datePreset} onValueChange={(v) => v && setDatePreset(v)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DATE_PRESETS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Impresiones"
          value={totals.impressions.toLocaleString()}
          icon={Eye}
          color="bg-blue-500"
          loading={isLoading}
        />
        <StatCard
          title="Clics"
          value={totals.clicks.toLocaleString()}
          icon={MousePointer}
          color="bg-green-500"
          loading={isLoading}
        />
        <StatCard
          title="Gasto total"
          value={`$${totals.spend.toFixed(2)}`}
          icon={DollarSign}
          color="bg-purple-500"
          loading={isLoading}
        />
        <StatCard
          title="CTR"
          value={`${ctr}%`}
          icon={TrendingUp}
          color="bg-orange-500"
          loading={isLoading}
        />
      </div>

      {/* Campaign Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rendimiento por campaña</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : insights.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">
              No hay datos para el período seleccionado.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="text-left py-2 pr-4 font-medium">Campaña</th>
                    <th className="text-right py-2 px-4 font-medium">Impresiones</th>
                    <th className="text-right py-2 px-4 font-medium">Clics</th>
                    <th className="text-right py-2 px-4 font-medium">CTR</th>
                    <th className="text-right py-2 pl-4 font-medium">Gasto</th>
                  </tr>
                </thead>
                <tbody>
                  {insights.map((row, i) => (
                    <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-3 pr-4 font-medium text-gray-900">
                        {row.campaign_name || `Campaña ${i + 1}`}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600">
                        {parseInt(row.impressions || '0').toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600">
                        {parseInt(row.clicks || '0').toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600">
                        {parseFloat(row.ctr || '0').toFixed(2)}%
                      </td>
                      <td className="py-3 pl-4 text-right text-gray-900 font-medium">
                        ${parseFloat(row.spend || '0').toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
