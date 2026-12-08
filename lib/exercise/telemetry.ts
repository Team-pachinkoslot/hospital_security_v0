import type { HostView } from './types'
import { visualStateOf } from './visual'

// Simulated monitor values for the central-monitor tiles. They are derived only
// from what Blue can already see (the displayed state), so they reveal nothing
// undetected. They are labelled as simulated values in the UI.

const POINTS = 12

function noise(seed: string, n: number): number {
  let h = 2166136261
  const text = `${seed}:${n}`
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 1000) / 1000
}

export type Telemetry = {
  cpu: number[]
  traffic: number[]
  authFailures: number[]
}

export function telemetryFor(host: HostView, elapsedMinutes: number): Telemetry {
  const state = visualStateOf(host.status)
  const now = Math.floor(elapsedMinutes)
  const cpu: number[] = []
  const traffic: number[] = []
  const authFailures: number[] = []

  for (let i = POINTS - 1; i >= 0; i -= 1) {
    const t = now - i
    const recent = i < 4
    let c = 18 + noise(host.id + 'c', t) * 22
    let tr = 20 + noise(host.id + 't', t) * 25
    let af = noise(host.id + 'a', t) > 0.85 ? 1 : 0

    if (recent) {
      if (state === 'warn') {
        tr += 35 + noise(host.id + 'tw', t) * 20
        af += Math.round(noise(host.id + 'aw', t) * 6) + 2
      } else if (state === 'down') {
        c = 92 + noise(host.id + 'cd', t) * 8
        tr = 5 + noise(host.id + 'td', t) * 5
      } else if (state === 'isolated') {
        tr = 0
        af = 0
      } else if (state === 'recovering') {
        c = 55 + noise(host.id + 'cr', t) * 20
        tr = 0
        af = 0
      }
    }
    cpu.push(Math.round(Math.min(100, c)))
    traffic.push(Math.round(Math.min(100, tr)))
    authFailures.push(af)
  }

  return { cpu, traffic, authFailures }
}
