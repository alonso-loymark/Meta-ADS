'use client'

import { useEffect, useState } from 'react'
import { useAccount } from '@/lib/account-context'
import { AdSet, Campaign, OPTIMIZATION_GOALS } from '@/lib/meta-api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/status-badge'
import { Plus, RefreshCw, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export default function AdSetsPage() {
  const { selectedAccount } = useAccount()
  const [adsets, setAdSets] = useState<AdSet[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name: '',
    campaign_id: '',
    optimization_goal: '',
    billing_event: 'IMPRESSIONS',
    daily_budget: '',
    targeting_countries: 'US',
    age_min: '18',
    age_max: '65',
    status: 'PAUSED',
  })

  const fetchData = () => {
    if (!selectedAccount) return
    setLoading(true)
    Promise.all([
      fetch(`/api/meta/adsets?accountId=${selectedAccount.id}`).then((r) => r.json()),
      fetch(`/api/meta/campaigns?accountId=${selectedAccount.id}`).then((r) => r.json()),
    ])
      .then(([adsetData, campaignData]) => {
        setAdSets(adsetData.data || [])
        setCampaigns(campaignData.data || [])
      })
      .catch(() => toast.error('Error al cargar datos'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccount])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAccount) return
    if (!form.name || !form.campaign_id || !form.optimization_goal) {
      return toast.error('Completa los campos requeridos')
    }

    setSaving(true)
    try {
      const res = await fetch('/api/meta/adsets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: selectedAccount.id,
          name: form.name,
          campaign_id: form.campaign_id,
          optimization_goal: form.optimization_goal,
          billing_event: form.billing_event,
          daily_budget: form.daily_budget
            ? Math.round(parseFloat(form.daily_budget) * 100)
            : undefined,
          targeting: {
            geo_locations: { countries: [form.targeting_countries] },
            age_min: parseInt(form.age_min),
            age_max: parseInt(form.age_max),
          },
          status: form.status,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      toast.success('Conjunto de anuncios creado')
      setOpen(false)
      fetchData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Conjuntos de anuncios</h1>
          <p className="text-gray-500 text-sm mt-1">{adsets.length} conjunto{adsets.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchData}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1.5 font-medium transition-colors">
              <Plus className="w-4 h-4" />
              Nuevo conjunto
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Nuevo conjunto de anuncios</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label>Nombre *</Label>
                  <Input
                    placeholder="Ej: Audiencia 18-35 México"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Campaña *</Label>
                  <Select
                    value={form.campaign_id}
                    onValueChange={(v) => v && setForm({ ...form, campaign_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona campaña" />
                    </SelectTrigger>
                    <SelectContent>
                      {campaigns.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Objetivo de optimización *</Label>
                  <Select
                    value={form.optimization_goal}
                    onValueChange={(v) => v && setForm({ ...form, optimization_goal: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona objetivo" />
                    </SelectTrigger>
                    <SelectContent>
                      {OPTIMIZATION_GOALS.map((g) => (
                        <SelectItem key={g.value} value={g.value}>
                          {g.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>País objetivo</Label>
                    <Input
                      placeholder="US, MX, ES..."
                      value={form.targeting_countries}
                      onChange={(e) =>
                        setForm({ ...form, targeting_countries: e.target.value.toUpperCase() })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Presupuesto diario ($)</Label>
                    <Input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="10.00"
                      value={form.daily_budget}
                      onChange={(e) => setForm({ ...form, daily_budget: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Edad mínima</Label>
                    <Input
                      type="number"
                      min="13"
                      max="65"
                      value={form.age_min}
                      onChange={(e) => setForm({ ...form, age_min: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Edad máxima</Label>
                    <Input
                      type="number"
                      min="13"
                      max="65"
                      value={form.age_max}
                      onChange={(e) => setForm({ ...form, age_max: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={saving}
                  >
                    {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Crear conjunto
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Todos los conjuntos de anuncios</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : adsets.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">
              No hay conjuntos de anuncios.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="text-left py-3 pr-4 font-medium">Nombre</th>
                    <th className="text-left py-3 px-4 font-medium">Estado</th>
                    <th className="text-left py-3 px-4 font-medium">Optimización</th>
                    <th className="text-right py-3 pl-4 font-medium">Presupuesto</th>
                  </tr>
                </thead>
                <tbody>
                  {adsets.map((s) => (
                    <tr key={s.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-3 pr-4 font-medium text-gray-900">{s.name}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="py-3 px-4 text-gray-600">{s.optimization_goal}</td>
                      <td className="py-3 pl-4 text-right text-gray-600">
                        {s.daily_budget
                          ? `$${(parseInt(s.daily_budget) / 100).toFixed(2)}/día`
                          : '—'}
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
