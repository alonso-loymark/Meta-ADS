import { auth } from '@/auth'
import { MetaAPI } from '@/lib/meta-api'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const api = new MetaAPI(session.accessToken)
    const data = await api.getAdAccounts()
    return NextResponse.json(data)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
