'use client'

import { useEffect, useState } from 'react'
import { useAccount } from '@/lib/account-context'
import { Campaign } from '@/lib/meta-api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/status-badge'
import { Plus, Pause, Play, Trash2, RefreshCw, Layers } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

export default function CampaignsPage() {
  const { selectedAccount } = useAccount()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(false)

  const fetchCampaigns = () => {
    if (!selectedAccount) return
    setLoading(true)
    fetch(`/api/meta/campaigns?accountId=${selectedAccount.id}`)
      .then((r) => r.json())
      .then((d) => setCampaigns(d.data || []))
      .catch(() => toast.error('Error al cargar campañas'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchCampaigns()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccount])

  const toggleStatus = async (campaign: Campaign) => {
    const newStatus = campaign.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
    try {
      await fetch(`/api/meta/campaigns/${campaign.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      toast.success(`Campaña ${newStatus === 'ACTIVE' ? 'activada' : 'pausada'}`)
      fetchCampaigns()
    } catch {
      toast.error('Error al actualizar campaña')
    }
  }

  const deleteCampaign = async (id: string) => {
    if (!confirm('¿Eliminar esta campaña?')) return
    try {
      await fetch(`/api/meta/campaigns/${id}`, { method: 'DELETE' })
      toast.success('Campaña eliminada')
      fetchCampaigns()
    } catch {
      toast.error('Error al eliminar campaña')
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campañas</h1>
          <p className="text-gray-500 text-sm mt-1">
            {campaigns.length} campaña{campaigns.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchCampaigns}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Link href="/dashboard/campaigns/bulk">
            <Button size="sm" variant="outline">
              <Layers className="w-4 h-4 mr-1" />
              Subida masiva
            </Button>
          </Link>
          <Link href="/dashboard/campaigns/create">
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-1" />
              Nueva campaña
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Todas las campañas</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 text-sm mb-4">No hay campañas todavía.</p>
              <Link href="/dashboard/campaigns/create">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-1" />
                  Crear primera campaña
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="text-left py-3 pr-4 font-medium">Nombre</th>
                    <th className="text-left py-3 px-4 font-medium">Objetivo</th>
                    <th className="text-left py-3 px-4 font-medium">Estado</th>
                    <th className="text-right py-3 px-4 font-medium">Presupuesto diario</th>
                    <th className="text-left py-3 px-4 font-medium">Creada</th>
                    <th className="text-right py-3 pl-4 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c) => (
                    <tr key={c.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-3 pr-4 font-medium text-gray-900">{c.name}</td>
                      <td className="py-3 px-4 text-gray-600">{c.objective}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600">
                        {c.daily_budget
                          ? `$${(parseInt(c.daily_budget) / 100).toFixed(2)}`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-gray-500">
                        {new Date(c.created_time).toLocaleDateString('es-ES')}
                      </td>
                      <td className="py-3 pl-4">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleStatus(c)}
                            title={c.status === 'ACTIVE' ? 'Pausar' : 'Activar'}
                          >
                            {c.status === 'ACTIVE' ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteCampaign(c.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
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
