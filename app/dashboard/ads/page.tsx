'use client'

import { useEffect, useState } from 'react'
import { useAccount } from '@/lib/account-context'
import { Ad, AdSet } from '@/lib/meta-api'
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

export default function AdsPage() {
  const { selectedAccount } = useAccount()
  const [ads, setAds] = useState<Ad[]>([])
  const [adsets, setAdSets] = useState<AdSet[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name: '',
    adset_id: '',
    creative_id: '',
    status: 'PAUSED',
  })

  const fetchData = () => {
    if (!selectedAccount) return
    setLoading(true)
    Promise.all([
      fetch(`/api/meta/ads?accountId=${selectedAccount.id}`).then((r) => r.json()),
      fetch(`/api/meta/adsets?accountId=${selectedAccount.id}`).then((r) => r.json()),
    ])
      .then(([adsData, adsetsData]) => {
        setAds(adsData.data || [])
        setAdSets(adsetsData.data || [])
      })
      .catch(() => toast.error('Error al cargar anuncios'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccount])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAccount) return
    if (!form.name || !form.adset_id || !form.creative_id) {
      return toast.error('Completa todos los campos requeridos')
    }

    setSaving(true)
    try {
      const res = await fetch('/api/meta/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: selectedAccount.id,
          name: form.name,
          adset_id: form.adset_id,
          status: form.status,
          creative: { creative_id: form.creative_id },
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      toast.success('Anuncio creado correctamente')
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
          <h1 className="text-2xl font-bold text-gray-900">Anuncios</h1>
          <p className="text-gray-500 text-sm mt-1">{ads.length} anuncio{ads.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchData}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1.5 font-medium transition-colors">
              <Plus className="w-4 h-4" />
              Nuevo anuncio
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Nuevo anuncio</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label>Nombre del anuncio *</Label>
                  <Input
                    placeholder="Ej: Banner Hero - Versión A"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Conjunto de anuncios *</Label>
                  <Select
                    value={form.adset_id}
                    onValueChange={(v) => v && setForm({ ...form, adset_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un conjunto" />
                    </SelectTrigger>
                    <SelectContent>
                      {adsets.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>ID del Creative *</Label>
                  <Input
                    placeholder="ID del creative en Meta"
                    value={form.creative_id}
                    onChange={(e) => setForm({ ...form, creative_id: e.target.value })}
                  />
                  <p className="text-xs text-gray-400">
                    Crea el creative desde el Ads Manager de Meta y pega aquí su ID.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Estado inicial</Label>
                  <Select
                    value={form.status}
                    onValueChange={(v) => v && setForm({ ...form, status: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PAUSED">Pausado</SelectItem>
                      <SelectItem value="ACTIVE">Activo</SelectItem>
                    </SelectContent>
                  </Select>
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
                    Crear anuncio
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Todos los anuncios</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : ads.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">
              No hay anuncios todavía.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="text-left py-3 pr-4 font-medium">Nombre</th>
                    <th className="text-left py-3 px-4 font-medium">Estado</th>
                    <th className="text-left py-3 px-4 font-medium">Creative ID</th>
                    <th className="text-left py-3 pl-4 font-medium">Creado</th>
                  </tr>
                </thead>
                <tbody>
                  {ads.map((ad) => (
                    <tr key={ad.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-3 pr-4 font-medium text-gray-900">{ad.name}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={ad.status} />
                      </td>
                      <td className="py-3 px-4 text-gray-500 font-mono text-xs">
                        {ad.creative?.id || '—'}
                      </td>
                      <td className="py-3 pl-4 text-gray-500">
                        {new Date(ad.created_time).toLocaleDateString('es-ES')}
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
