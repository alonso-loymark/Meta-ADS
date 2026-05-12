import { auth } from '@/auth'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File
  const accountId = formData.get('accountId') as string

  if (!file || !accountId) {
    return NextResponse.json({ error: 'file y accountId requeridos' }, { status: 400 })
  }

  const META_API_VERSION = process.env.META_API_VERSION || 'v21.0'

  // Upload image to Meta
  const metaForm = new FormData()
  metaForm.append('access_token', session.accessToken)
  metaForm.append('filename', file, file.name)

  const res = await fetch(
    `https://graph.facebook.com/${META_API_VERSION}/${accountId}/adimages`,
    { method: 'POST', body: metaForm }
  )

  const data = await res.json()

  if (data.error) {
    return NextResponse.json({ error: data.error.message }, { status: 500 })
  }

  // Response has images[filename] = { hash, url, ... }
  const images = data.images
  const key = Object.keys(images)[0]
  const image = images[key]

  return NextResponse.json({ hash: image.hash, url: image.url })
}
