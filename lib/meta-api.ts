const META_API_VERSION = process.env.META_API_VERSION || 'v21.0'
const BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`

export class MetaAPI {
  private accessToken: string

  constructor(accessToken: string) {
    this.accessToken = accessToken
  }

  private async request<T>(
    endpoint: string,
    method: 'GET' | 'POST' | 'DELETE' = 'GET',
    body?: Record<string, unknown>
  ): Promise<T> {
    const url = new URL(`${BASE_URL}${endpoint}`)

    if (method === 'GET') {
      url.searchParams.set('access_token', this.accessToken)
    }

    const res = await fetch(url.toString(), {
      method,
      headers: { 'Content-Type': 'application/json' },
      body:
        method !== 'GET'
          ? JSON.stringify({ ...body, access_token: this.accessToken })
          : undefined,
    })

    const data = await res.json()

    if (data.error) {
      throw new Error(data.error.message || 'Meta API Error')
    }

    return data as T
  }

  // ─── Ad Accounts ───────────────────────────────────────────────
  async getAdAccounts() {
    return this.request<{ data: AdAccount[] }>(
      '/me/adaccounts?fields=id,name,account_status,currency,timezone_name,amount_spent,balance'
    )
  }

  // ─── Campaigns ─────────────────────────────────────────────────
  async getCampaigns(adAccountId: string) {
    return this.request<{ data: Campaign[] }>(
      `/${adAccountId}/campaigns?fields=id,name,status,objective,daily_budget,lifetime_budget,start_time,stop_time,created_time`
    )
  }

  async createCampaign(adAccountId: string, payload: CreateCampaignPayload) {
    return this.request<{ id: string }>(
      `/${adAccountId}/campaigns`,
      'POST',
      payload as unknown as Record<string, unknown>
    )
  }

  async updateCampaign(campaignId: string, payload: Partial<CreateCampaignPayload>) {
    return this.request<{ success: boolean }>(
      `/${campaignId}`,
      'POST',
      payload as unknown as Record<string, unknown>
    )
  }

  async deleteCampaign(campaignId: string) {
    return this.request<{ success: boolean }>(`/${campaignId}`, 'DELETE')
  }

  // ─── Ad Sets ───────────────────────────────────────────────────
  async getAdSets(adAccountId: string) {
    return this.request<{ data: AdSet[] }>(
      `/${adAccountId}/adsets?fields=id,name,status,campaign_id,daily_budget,lifetime_budget,optimization_goal,billing_event,targeting,start_time,end_time`
    )
  }

  async createAdSet(adAccountId: string, payload: CreateAdSetPayload) {
    return this.request<{ id: string }>(
      `/${adAccountId}/adsets`,
      'POST',
      payload as unknown as Record<string, unknown>
    )
  }

  async updateAdSet(adSetId: string, payload: Partial<CreateAdSetPayload>) {
    return this.request<{ success: boolean }>(
      `/${adSetId}`,
      'POST',
      payload as unknown as Record<string, unknown>
    )
  }

  // ─── Ads ───────────────────────────────────────────────────────
  async getAds(adAccountId: string) {
    return this.request<{ data: Ad[] }>(
      `/${adAccountId}/ads?fields=id,name,status,adset_id,campaign_id,creative,created_time`
    )
  }

  async createAd(adAccountId: string, payload: CreateAdPayload) {
    return this.request<{ id: string }>(
      `/${adAccountId}/ads`,
      'POST',
      payload as unknown as Record<string, unknown>
    )
  }

  // ─── Insights ──────────────────────────────────────────────────
  async getInsights(adAccountId: string, datePreset = 'last_7d') {
    return this.request<{ data: Insight[] }>(
      `/${adAccountId}/insights?fields=impressions,clicks,spend,ctr,cpc,reach,frequency,actions&date_preset=${datePreset}&level=campaign`
    )
  }

  async getCampaignInsights(campaignId: string, datePreset = 'last_7d') {
    return this.request<{ data: Insight[] }>(
      `/${campaignId}/insights?fields=impressions,clicks,spend,ctr,cpc,reach,frequency,actions&date_preset=${datePreset}`
    )
  }

  // ─── Pages ─────────────────────────────────────────────────────
  async getPages() {
    return this.request<{ data: Page[] }>(
      '/me/accounts?fields=id,name,access_token,picture'
    )
  }
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AdAccount {
  id: string
  name: string
  account_status: number
  currency: string
  timezone_name: string
  amount_spent: string
  balance: string
}

export interface Campaign {
  id: string
  name: string
  status: 'ACTIVE' | 'PAUSED' | 'DELETED' | 'ARCHIVED'
  objective: string
  daily_budget?: string
  lifetime_budget?: string
  start_time?: string
  stop_time?: string
  created_time: string
}

export interface CreateCampaignPayload {
  name: string
  objective: string
  status: 'ACTIVE' | 'PAUSED'
  daily_budget?: number
  lifetime_budget?: number
  start_time?: string
  stop_time?: string
  special_ad_categories?: string[]
}

export interface AdSet {
  id: string
  name: string
  status: 'ACTIVE' | 'PAUSED' | 'DELETED' | 'ARCHIVED'
  campaign_id: string
  daily_budget?: string
  lifetime_budget?: string
  optimization_goal: string
  billing_event: string
  targeting: Record<string, unknown>
  start_time?: string
  end_time?: string
}

export interface CreateAdSetPayload {
  name: string
  campaign_id: string
  status: 'ACTIVE' | 'PAUSED'
  optimization_goal: string
  billing_event: string
  bid_amount?: number
  daily_budget?: number
  lifetime_budget?: number
  targeting: {
    geo_locations?: { countries: string[] }
    age_min?: number
    age_max?: number
    genders?: number[]
  }
  start_time?: string
  end_time?: string
}

export interface Ad {
  id: string
  name: string
  status: 'ACTIVE' | 'PAUSED' | 'DELETED' | 'ARCHIVED'
  adset_id: string
  campaign_id: string
  creative: { id: string }
  created_time: string
}

export interface CreateAdPayload {
  name: string
  adset_id: string
  status: 'ACTIVE' | 'PAUSED'
  creative: { creative_id: string }
}

export interface Insight {
  impressions: string
  clicks: string
  spend: string
  ctr: string
  cpc: string
  reach: string
  frequency: string
  actions?: { action_type: string; value: string }[]
  campaign_name?: string
  campaign_id?: string
  date_start?: string
  date_stop?: string
}

export interface Page {
  id: string
  name: string
  access_token: string
  picture?: { data: { url: string } }
}

export const CAMPAIGN_OBJECTIVES = [
  { value: 'OUTCOME_AWARENESS', label: 'Reconocimiento de marca' },
  { value: 'OUTCOME_TRAFFIC', label: 'Tráfico' },
  { value: 'OUTCOME_ENGAGEMENT', label: 'Interacción' },
  { value: 'OUTCOME_LEADS', label: 'Clientes potenciales' },
  { value: 'OUTCOME_APP_PROMOTION', label: 'Promoción de app' },
  { value: 'OUTCOME_SALES', label: 'Ventas' },
]

export const OPTIMIZATION_GOALS = [
  { value: 'LINK_CLICKS', label: 'Clics en enlace' },
  { value: 'IMPRESSIONS', label: 'Impresiones' },
  { value: 'REACH', label: 'Alcance' },
  { value: 'LEAD_GENERATION', label: 'Generación de leads' },
  { value: 'CONVERSIONS', label: 'Conversiones' },
  { value: 'APP_INSTALLS', label: 'Instalaciones de app' },
]

export const BILLING_EVENTS = [
  { value: 'IMPRESSIONS', label: 'Por impresiones (CPM)' },
  { value: 'LINK_CLICKS', label: 'Por clics (CPC)' },
]
