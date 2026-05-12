'use client'

import { useState } from 'react'
import { useAccount } from '@/lib/account-context'
import { CAMPAIGN_OBJECTIVES } from '@/lib/meta-api'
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
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'

export default function CreateCampaignPage() {
  const { selectedAccount } = useAccount()
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    name: '',
    objective: '',
    status: 'PAUSED',
    daily_budget: '',
    special_ad_categories: [] as string[],
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAccount) return toast.error('Selecciona una cuenta publicitaria')
    if (!form.name) return toast.error('El nombre es requerido')
    if (!form.objective) return toast.error('El objetivo es requerido')

    setLoading(true)
    try {
      const payload: Record<string, unknown> = {
        accountId: selectedAccount.id,
        name: form.name,
        objective: form.objective,
        status: form.status,
        special_ad_categories: form.special_ad_categories,
      }

      if (form.daily_budget) {
        // Meta API expects budget in cents
        payload.daily_budget = Math.round(parseFloat(form.daily_budget) * 100)
      }

      const res = await fetch('/api/meta/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (data.error) throw new Error(data.error)

      toast.success('Campaña creada correctamente')
      router.push('/dashboard/campaigns')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear campaña'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/dashboard/campaigns">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Volver
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nueva campaña</h1>
          <p className="text-gray-500 text-sm mt-1">
            {selectedAccount?.name}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configuración de la campaña</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Nombre de la campaña *</Label>
              <Input
                id="name"
                placeholder="Ej: Ventas Verano 2025"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            {/* Objective */}
            <div className="space-y-2">
              <Label>Objetivo de la campaña *</Label>
              <Select
                value={form.objective}
                onValueChange={(v) => v && setForm({ ...form, objective: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un objetivo" />
                </SelectTrigger>
                <SelectContent>
                  {CAMPAIGN_OBJECTIVES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Daily Budget */}
            <div className="space-y-2">
              <Label htmlFor="budget">Presupuesto diario (USD)</Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 text-sm">$</span>
                <Input
                  id="budget"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="10.00"
                  className="pl-7"
                  value={form.daily_budget}
                  onChange={(e) => setForm({ ...form, daily_budget: e.target.value })}
                />
              </div>
            </div>

            {/* Status */}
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
                  <SelectItem value="PAUSED">Pausada (recomendado)</SelectItem>
                  <SelectItem value="ACTIVE">Activa</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-400">
                Las campañas se crean pausadas por defecto para que puedas configurar los anuncios antes de activarlas.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700"
                disabled={loading}
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Crear campaña
              </Button>
              <Link href="/dashboard/campaigns">
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
