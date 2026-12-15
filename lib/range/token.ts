// Issues short-lived tokens for the range gateway (see range-gateway/).
// Server-only: uses the shared secret. The gateway verifies the same HS256 JWT.
import { createHmac } from 'node:crypto'

const AUDIENCE = 'hospital-range'
const TOKEN_MINUTES = 10

export type RangeConfig = { url: string; secret: string }

// The terminal is enabled only when both settings are present.
export function rangeConfig(): RangeConfig | null {
  const url = process.env.RANGE_GATEWAY_URL?.replace(/\/+$/, '')
  const secret = process.env.RANGE_TOKEN_SECRET
  if (!url || !secret || secret.length < 32) return null
  return { url, secret }
}

const b64url = (value: string) => Buffer.from(value).toString('base64url')

export function signRangeToken(
  secret: string,
  exerciseId: string,
  scenarioId: string,
  nowMs: number = Date.now(),
): { token: string; expiresAt: number } {
  const iat = Math.floor(nowMs / 1000)
  const exp = iat + TOKEN_MINUTES * 60
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify({ aud: AUDIENCE, sub: exerciseId, scn: scenarioId, iat, exp }))
  const sig = createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')
  return { token: `${head}.${body}.${sig}`, expiresAt: exp * 1000 }
}
