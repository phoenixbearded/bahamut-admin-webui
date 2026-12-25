import { timingSafeEqual, createHash } from 'node:crypto'

const hash = (s) => createHash('sha256').update(s).digest()

export function authed(request) {
  const password = process.env.WEBUI_PASSWORD
  if (!password) return false // no password set: nobody gets in
  const want = 'Basic ' + Buffer.from(`admin:${password}`).toString('base64')
  return timingSafeEqual(hash(request.headers.get('authorization') ?? ''), hash(want))
}

export const denied = () =>
  new Response('login required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="bahamut"' } })
