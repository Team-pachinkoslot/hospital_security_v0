// URL of the range gateway (range-gateway/). The investigation terminal is
// shown only when it is set. Participants unlock it with an invite code that
// the gateway checks, so no secret is needed on this side.
export function rangeGatewayUrl(): string | undefined {
  const url = process.env.RANGE_GATEWAY_URL?.trim().replace(/\/+$/, '')
  return url && /^https?:\/\//.test(url) ? url : undefined
}
