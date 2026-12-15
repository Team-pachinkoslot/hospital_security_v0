// HS256 JWT, verified with the secret shared with the Vercel app. No dependencies.
import { createHmac, timingSafeEqual } from 'node:crypto'

export const AUDIENCE = 'hospital-range'
const EXERCISE_ID = /^(local-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const SCENARIO_ID = /^[a-z0-9-]{1,40}$/

const b64url = (input) => Buffer.from(input).toString('base64url')

export function signToken(payload, secret) {
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify(payload))
  const sig = createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')
  return `${head}.${body}.${sig}`
}

// Returns { exerciseId, scenarioId } or throws with a short reason.
export function verifyToken(token, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (typeof token !== 'string' || token.length > 2048) throw new Error('token')
  const parts = token.split('.')
  if (parts.length !== 3) throw new Error('token')
  const [head, body, sig] = parts
  const header = JSON.parse(Buffer.from(head, 'base64url').toString())
  if (header.alg !== 'HS256') throw new Error('alg')
  const expected = createHmac('sha256', secret).update(`${head}.${body}`).digest()
  const given = Buffer.from(sig, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new Error('signature')
  const claims = JSON.parse(Buffer.from(body, 'base64url').toString())
  if (claims.aud !== AUDIENCE) throw new Error('audience')
  if (typeof claims.exp !== 'number' || claims.exp < nowSec) throw new Error('expired')
  if (!EXERCISE_ID.test(claims.sub ?? '')) throw new Error('subject')
  if (!SCENARIO_ID.test(claims.scn ?? '')) throw new Error('scenario')
  return { exerciseId: claims.sub, scenarioId: claims.scn }
}
