import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const raw = searchParams.get('pincode') || ''
  const pincode = raw.replace(/\D/g, '')

  if (pincode.length !== 6) {
    return NextResponse.json({ error: 'Invalid pincode' }, { status: 400 })
  }

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) {
      return NextResponse.json({ error: 'Lookup service unavailable' }, { status: 502 })
    }

    const data = await res.json()
    const entry = data?.[0]
    const office = entry?.PostOffice?.[0]

    if (!office) {
      return NextResponse.json({ error: 'No city found for this pincode' }, { status: 404 })
    }

    const city = office.District || office.Block || office.Name || ''
    const state = office.State || ''

    return NextResponse.json({ city, state })
  } catch (err) {
    console.error('[PINCODE LOOKUP ERROR]:', err)
    return NextResponse.json({ error: 'Failed to look up pincode' }, { status: 502 })
  }
}
