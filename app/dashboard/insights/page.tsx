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
import { Eye, MousePointer, DollarSign, Users, TrendingUp, Activity } from 'lucide-react'

const DATE_PRESETS = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'last_7d', label: 'Últimos 7 días' },
  { value: 'last_14d', label: 'Últimos 14 días' },
  { value: 'last_30d', label: 'Últimos 30 días' },
  { value: 'this_month', label: 'Este mes' },
  { value: 'last_month', label: 'Mes pasado' },
]

export default function InsightsPage() {
  const { selectedAccount } = useAccount()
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
    (acc, r) => ({
      impressions: acc.impressions + parseInt(r.impressions || '0'),
      clicks: acc.clicks + parseInt(r.clicks || '0'),
      spend: acc.spend + parseFloat(r.spend || '0'),
      reach: acc.reach + parseInt(r.reach || '0'),
    }),
    { impressions: 0, clicks: 0, spend: 0, reach: 0 }
  )

  const ctr =
    totals.impressions > 0
      ? ((totals.clicks / totals.impressions) * 100).toFixed(2)
      : '0.00'
  const cpc =
    totals.clicks > 0 ? (totals.spend / totals.clicks).toFixed(3) : '0.000'
  const cpm =
    totals.impressions > 0
      ? ((totals.spend / totals.impressions) * 1000).toFixed(2)
      : '0.00'

  const stats = [
    { label: 'Impresiones', value: totals.impressions.toLocaleString(), icon: Eye, color: 'text-blue-600 bg-blue-50' },
    { label: 'Alcance', value: totals.reach.toLocaleString(), icon: Users, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Clics', value: totals.clicks.toLocaleString(), icon: MousePointer, color: 'text-green-600 bg-green-50' },
    { label: 'Gasto', value: `$${totals.spend.toFixed(2)}`, icon: DollarSign, color: 'text-purple-600 bg-purple-50' },
    { label: 'CTR', value: `${ctr}%`, icon: TrendingUp, color: 'text-orange-600 bg-orange-50' },
    { label: 'CPC', value: `$${cpc}`, icon: Activity, color: 'text-pink-600 bg-pink-50' },
  ]

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Métricas</h1>
          <p className="text-gray-500 text-sm mt-1">{selectedAccount?.name}</p>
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

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-5 pb-4">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${color}`}>
                <Icon className="w-4 h-4" />
              </div>
              {loading ? (
                <Skeleton className="h-6 w-16 mb-1" />
              ) : (
                <p className="text-xl font-bold text-gray-900">{value}</p>
              )}
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CPM card */}
      <div className="mb-8">
        <Card className="max-w-xs">
          <CardContent className="pt-5 pb-4">
            <p className="text-xs text-gray-500 mb-1">CPM (costo por 1000 impresiones)</p>
            {loading ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <p className="text-2xl font-bold text-gray-900">${cpm}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Campaign breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Desglose por campaña</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : insights.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">
              Sin datos para el período seleccionado.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="text-left py-3 pr-4 font-medium">Campaña</th>
                    <th className="text-right py-3 px-4 font-medium">Impresiones</th>
                    <th className="text-right py-3 px-4 font-medium">Alcance</th>
                    <th className="text-right py-3 px-4 font-medium">Clics</th>
                    <th className="text-right py-3 px-4 font-medium">CTR</th>
                    <th className="text-right py-3 px-4 font-medium">CPC</th>
                    <th className="text-right py-3 pl-4 font-medium">Gasto</th>
                  </tr>
                </thead>
                <tbody>
                  {insights.map((row, i) => {
                    const rowCtr =
                      parseInt(row.impressions || '0') > 0
                        ? (
                            (parseInt(row.clicks || '0') /
                              parseInt(row.impressions || '1')) *
                            100
                          ).toFixed(2)
                        : '0.00'
                    const rowCpc =
                      parseInt(row.clicks || '0') > 0
                        ? (
                            parseFloat(row.spend || '0') /
                            parseInt(row.clicks || '1')
                          ).toFixed(3)
                        : '0.000'
                    return (
                      <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="py-3 pr-4 font-medium text-gray-900">
                          {row.campaign_name || `Campaña ${i + 1}`}
                        </td>
                        <td className="py-3 px-4 text-right text-gray-600">
                          {parseInt(row.impressions || '0').toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-gray-600">
                          {parseInt(row.reach || '0').toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-gray-600">
                          {parseInt(row.clicks || '0').toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-gray-600">{rowCtr}%</td>
                        <td className="py-3 px-4 text-right text-gray-600">${rowCpc}</td>
                        <td className="py-3 pl-4 text-right font-medium text-gray-900">
                          ${parseFloat(row.spend || '0').toFixed(2)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
