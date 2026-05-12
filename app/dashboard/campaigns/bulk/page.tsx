'use client'

import { useEffect, useRef, useState } from 'react'
import { useAccount } from '@/lib/account-context'
import { CAMPAIGN_OBJECTIVES, Page } from '@/lib/meta-api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Plus, Trash2, Upload, CheckCircle, Loader2, ImageIcon, X } from 'lucide-react'
import Link from 'next/link'

const CALL_TO_ACTIONS = [
  { value: 'LEARN_MORE', label: 'Más información' },
  { value: 'SHOP_NOW', label: 'Comprar ahora' },
  { value: 'SIGN_UP', label: 'Registrarse' },
  { value: 'CONTACT_US', label: 'Contáctanos' },
  { value: 'GET_QUOTE', label: 'Obtener cotización' },
  { value: 'BOOK_TRAVEL', label: 'Reservar' },
  { value: 'DOWNLOAD', label: 'Descargar' },
]

interface CampaignSlot {
  id: string
  // Campaign
  name: string
  objective: string
  dailyBudget: string
  // Targeting
  countries: string
  ageMin: string
  ageMax: string
  // Ad creative
  image: File | null
  imagePreview: string
  headline: string
  adBody: string
  linkUrl: string
  callToAction: string
  // State
  status: 'idle' | 'uploading' | 'creating' | 'done' | 'error'
  error: string
}

const defaultSlot = (): CampaignSlot => ({
  id: Math.random().toString(36).slice(2),
  name: '',
  objective: 'OUTCOME_TRAFFIC',
  dailyBudget: '10',
  countries: 'US',
  ageMin: '18',
  ageMax: '65',
  image: null,
  imagePreview: '',
  headline: '',
  adBody: '',
  linkUrl: '',
  callToAction: 'LEARN_MORE',
  status: 'idle',
  error: '',
})

export default function BulkCampaignsPage() {
  const { selectedAccount } = useAccount()
  const router = useRouter()
  const [slots, setSlots] = useState<CampaignSlot[]>([defaultSlot()])
  const [pages, setPages] = useState<Page[]>([])
  const [selectedPage, setSelectedPage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    fetch('/api/meta/pages')
      .then((r) => r.json())
      .then((d) => {
        if (d.data?.length) {
          setPages(d.data)
          setSelectedPage(d.data[0].id)
        }
      })
      .catch(() => {})
  }, [])

  const updateSlot = (id: string, patch: Partial<CampaignSlot>) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  const addSlot = () => setSlots((prev) => [...prev, defaultSlot()])

  const removeSlot = (id: string) => {
    setSlots((prev) => prev.filter((s) => s.id !== id))
  }

  const handleImageSelect = (id: string, file: File) => {
    const preview = URL.createObjectURL(file)
    updateSlot(id, { image: file, imagePreview: preview })
  }

  const handleDrop = (id: string, e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) handleImageSelect(id, file)
  }

  const createOneCampaign = async (slot: CampaignSlot): Promise<void> => {
    if (!selectedAccount || !selectedPage) throw new Error('Cuenta o página no seleccionada')
    if (!slot.name) throw new Error('Nombre requerido')
    if (!slot.image) throw new Error('Sube una imagen')
    if (!slot.linkUrl) throw new Error('URL de destino requerida')

    // 1. Upload image
    updateSlot(slot.id, { status: 'uploading' })
    const imgForm = new FormData()
    imgForm.append('file', slot.image)
    imgForm.append('accountId', selectedAccount.id)
    const imgRes = await fetch('/api/meta/images', { method: 'POST', body: imgForm })
    const imgData = await imgRes.json()
    if (imgData.error) throw new Error(imgData.error)
    const imageHash = imgData.hash

    updateSlot(slot.id, { status: 'creating' })

    // 2. Create campaign
    const campRes = await fetch('/api/meta/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: selectedAccount.id,
        name: slot.name,
        objective: slot.objective,
        status: 'PAUSED',
        special_ad_categories: [],
        daily_budget: Math.round(parseFloat(slot.dailyBudget) * 100),
      }),
    })
    const campData = await campRes.json()
    if (campData.error) throw new Error(campData.error)
    const campaignId = campData.id

    // 3. Create ad set
    const adsetRes = await fetch('/api/meta/adsets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: selectedAccount.id,
        name: `${slot.name} - Ad Set`,
        campaign_id: campaignId,
        optimization_goal: 'LINK_CLICKS',
        billing_event: 'IMPRESSIONS',
        daily_budget: Math.round(parseFloat(slot.dailyBudget) * 100),
        targeting: {
          geo_locations: { countries: slot.countries.split(',').map((c) => c.trim()) },
          age_min: parseInt(slot.ageMin),
          age_max: parseInt(slot.ageMax),
        },
        status: 'PAUSED',
      }),
    })
    const adsetData = await adsetRes.json()
    if (adsetData.error) throw new Error(adsetData.error)
    const adsetId = adsetData.id

    // 4. Create creative
    const creativeRes = await fetch('/api/meta/creatives', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: selectedAccount.id,
        name: `${slot.name} - Creative`,
        pageId: selectedPage,
        imageHash,
        headline: slot.headline,
        body: slot.adBody,
        linkUrl: slot.linkUrl,
        callToAction: slot.callToAction,
      }),
    })
    const creativeData = await creativeRes.json()
    if (creativeData.error) throw new Error(creativeData.error)
    const creativeId = creativeData.id

    // 5. Create ad
    const adRes = await fetch('/api/meta/ads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: selectedAccount.id,
        name: `${slot.name} - Anuncio`,
        adset_id: adsetId,
        status: 'PAUSED',
        creative: { creative_id: creativeId },
      }),
    })
    const adData = await adRes.json()
    if (adData.error) throw new Error(adData.error)

    updateSlot(slot.id, { status: 'done' })
  }

  const handleSubmitAll = async () => {
    if (!selectedAccount) return toast.error('Selecciona una cuenta publicitaria')
    if (!selectedPage) return toast.error('Selecciona una página de Facebook')

    const invalid = slots.find((s) => !s.name || !s.image || !s.linkUrl)
    if (invalid) return toast.error('Completa nombre, imagen y URL en todas las campañas')

    setSubmitting(true)

    let successCount = 0
    // Run sequentially to avoid API rate limits
    for (const slot of slots) {
      try {
        await createOneCampaign(slot)
        successCount++
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error desconocido'
        updateSlot(slot.id, { status: 'error', error: msg })
        toast.error(`Error en "${slot.name}": ${msg}`)
      }
    }

    setSubmitting(false)

    if (successCount > 0) {
      toast.success(
        `${successCount} campaña${successCount > 1 ? 's' : ''} creada${successCount > 1 ? 's' : ''} correctamente`
      )
    }

    const allDone = slots.every((s) => s.status === 'done')
    if (allDone) setTimeout(() => router.push('/dashboard/campaigns'), 1500)
  }

  const doneCount = slots.filter((s) => s.status === 'done').length

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/campaigns">
          <button className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Subida masiva de campañas</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Crea múltiples campañas con sus artes de una sola vez
          </p>
        </div>
      </div>

      {/* Page selector */}
      <Card className="mb-6">
        <CardContent className="pt-5 pb-5">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex-1 min-w-48">
              <Label className="mb-1.5 block">Página de Facebook *</Label>
              <Select value={selectedPage} onValueChange={(v) => v && setSelectedPage(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona tu página" />
                </SelectTrigger>
                <SelectContent>
                  {pages.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-gray-500 bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 flex-1">
              Todas las campañas se crean en estado <strong>PAUSADO</strong>. Actívalas desde el listado cuando estén listas.
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress bar */}
      {submitting || doneCount > 0 ? (
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Progreso</span>
            <span>{doneCount} / {slots.length}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${(doneCount / slots.length) * 100}%` }}
            />
          </div>
        </div>
      ) : null}

      {/* Campaign slots */}
      <div className="space-y-4 mb-6">
        {slots.map((slot, idx) => (
          <Card
            key={slot.id}
            className={
              slot.status === 'done'
                ? 'border-green-300 bg-green-50'
                : slot.status === 'error'
                ? 'border-red-300 bg-red-50'
                : ''
            }
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  {slot.name || `Campaña ${idx + 1}`}
                  {slot.status === 'uploading' && (
                    <Badge variant="outline" className="text-blue-600 border-blue-300 text-xs">
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Subiendo imagen...
                    </Badge>
                  )}
                  {slot.status === 'creating' && (
                    <Badge variant="outline" className="text-blue-600 border-blue-300 text-xs">
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Creando en Meta...
                    </Badge>
                  )}
                  {slot.status === 'done' && (
                    <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">
                      <CheckCircle className="w-3 h-3 mr-1" /> Creada
                    </Badge>
                  )}
                  {slot.status === 'error' && (
                    <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">
                      Error: {slot.error}
                    </Badge>
                  )}
                </CardTitle>
                {slots.length > 1 && slot.status === 'idle' && (
                  <button
                    onClick={() => removeSlot(slot.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* Left column */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Nombre de la campaña *</Label>
                    <Input
                      placeholder="Ej: Promo Verano 2025"
                      value={slot.name}
                      onChange={(e) => updateSlot(slot.id, { name: e.target.value })}
                      disabled={slot.status !== 'idle'}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Objetivo</Label>
                    <Select
                      value={slot.objective}
                      onValueChange={(v) => v && updateSlot(slot.id, { objective: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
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

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Presupuesto diario ($)</Label>
                      <Input
                        type="number"
                        min="1"
                        value={slot.dailyBudget}
                        onChange={(e) => updateSlot(slot.id, { dailyBudget: e.target.value })}
                        disabled={slot.status !== 'idle'}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>País(es)</Label>
                      <Input
                        placeholder="US, MX, ES"
                        value={slot.countries}
                        onChange={(e) => updateSlot(slot.id, { countries: e.target.value })}
                        disabled={slot.status !== 'idle'}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Titular del anuncio</Label>
                    <Input
                      placeholder="Ej: ¡50% de descuento hoy!"
                      value={slot.headline}
                      onChange={(e) => updateSlot(slot.id, { headline: e.target.value })}
                      disabled={slot.status !== 'idle'}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Texto del anuncio</Label>
                    <Input
                      placeholder="Descripción que verá el usuario"
                      value={slot.adBody}
                      onChange={(e) => updateSlot(slot.id, { adBody: e.target.value })}
                      disabled={slot.status !== 'idle'}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>URL de destino *</Label>
                    <Input
                      placeholder="https://tu-sitio.com/landing"
                      value={slot.linkUrl}
                      onChange={(e) => updateSlot(slot.id, { linkUrl: e.target.value })}
                      disabled={slot.status !== 'idle'}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Llamada a la acción</Label>
                    <Select
                      value={slot.callToAction}
                      onValueChange={(v) => v && updateSlot(slot.id, { callToAction: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CALL_TO_ACTIONS.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Right column — Image upload */}
                <div className="space-y-1.5">
                  <Label>Arte / Imagen del anuncio *</Label>
                  <div
                    className={`relative border-2 border-dashed rounded-xl transition-colors ${
                      slot.imagePreview
                        ? 'border-blue-300'
                        : 'border-gray-200 hover:border-blue-300 cursor-pointer'
                    } h-64 flex items-center justify-center overflow-hidden`}
                    onDrop={(e) => handleDrop(slot.id, e)}
                    onDragOver={(e) => e.preventDefault()}
                    onClick={() => !slot.imagePreview && fileRefs.current[slot.id]?.click()}
                  >
                    {slot.imagePreview ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slot.imagePreview}
                          alt="preview"
                          className="w-full h-full object-cover rounded-xl"
                        />
                        {slot.status === 'idle' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              updateSlot(slot.id, { image: null, imagePreview: '' })
                            }}
                            className="absolute top-2 right-2 bg-white rounded-full p-1 shadow hover:bg-red-50 transition-colors"
                          >
                            <X className="w-4 h-4 text-gray-600" />
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="text-center p-6">
                        <ImageIcon className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm text-gray-500 font-medium">
                          Arrastra tu imagen aquí
                        </p>
                        <p className="text-xs text-gray-400 mt-1">o haz clic para seleccionar</p>
                        <button
                          type="button"
                          onClick={() => fileRefs.current[slot.id]?.click()}
                          className="mt-3 inline-flex items-center gap-1.5 text-xs bg-blue-50 text-blue-600 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-100 transition-colors"
                        >
                          <Upload className="w-3 h-3" />
                          Seleccionar archivo
                        </button>
                      </div>
                    )}
                  </div>
                  <input
                    ref={(el) => { fileRefs.current[slot.id] = el }}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleImageSelect(slot.id, file)
                    }}
                  />
                  <p className="text-xs text-gray-400">
                    JPG, PNG, GIF · Recomendado: 1200×628px
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <button
          onClick={addSlot}
          disabled={submitting}
          className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium disabled:opacity-40 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Agregar otra campaña
        </button>

        <div className="flex gap-3">
          <Link href="/dashboard/campaigns">
            <button className="text-sm text-gray-500 hover:text-gray-900 px-4 py-2 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
              Cancelar
            </button>
          </Link>
          <button
            onClick={handleSubmitAll}
            disabled={submitting}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creando campañas...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                Crear {slots.length} campaña{slots.length > 1 ? 's' : ''}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
