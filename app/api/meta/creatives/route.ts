import { auth } from '@/auth'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const { accountId, name, pageId, imageHash, headline, body: adBody, linkUrl, callToAction } = body

  if (!accountId || !pageId || !imageHash || !linkUrl) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }

  const META_API_VERSION = process.env.META_API_VERSION || 'v21.0'

  const payload = {
    name: name || 'Creative',
    object_story_spec: {
      page_id: pageId,
      link_data: {
        image_hash: imageHash,
        link: linkUrl,
        message: adBody || '',
        name: headline || '',
        call_to_action: {
          type: callToAction || 'LEARN_MORE',
        },
      },
    },
    access_token: session.accessToken,
  }

  const res = await fetch(
    `https://graph.facebook.com/${META_API_VERSION}/${accountId}/adcreatives`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  )

  const data = await res.json()

  if (data.error) {
    return NextResponse.json({ error: data.error.message }, { status: 500 })
  }

  return NextResponse.json({ id: data.id })
}
