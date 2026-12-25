import { authed, denied } from '../../../lib/auth.js'
import { save, state } from '../../../lib/settings.js'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  if (!authed(request)) return denied()
  return Response.json(await state())
}

export async function POST(request) {
  if (!authed(request)) return denied()
  // requiring JSON blocks cross-site form posts
  if (request.headers.get('content-type') !== 'application/json') return new Response('bad request', { status: 400 })
  try {
    await save(await request.json())
  } catch (e) {
    const bad = e instanceof RangeError || e instanceof SyntaxError
    return new Response(e.message, { status: bad ? 400 : 500 })
  }
  return new Response('ok')
}
