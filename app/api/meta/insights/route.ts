import { auth } from '@/auth'
import { MetaAPI } from '@/lib/meta-api'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const accountId = req.nextUrl.searchParams.get('accountId')
  const datePreset = req.nextUrl.searchParams.get('datePreset') || 'last_7d'

  if (!accountId) {
    return NextResponse.json({ error: 'accountId required' }, { status: 400 })
  }

  try {
    const api = new MetaAPI(session.accessToken)
    const data = await api.getInsights(accountId, datePreset)
    return NextResponse.json(data)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
