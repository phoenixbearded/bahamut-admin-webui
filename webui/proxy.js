import { authed, denied } from './lib/auth.js'

export function proxy(request) {
  if (!authed(request)) return denied()
}
