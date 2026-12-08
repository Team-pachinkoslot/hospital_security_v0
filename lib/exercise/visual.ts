import type { DisplayStatus, ExerciseView, HostStatus, HostView, ImpactKey, Severity } from './types'

// The six host states of visual requirements 4.1.
export type VisualState = 'ok' | 'warn' | 'down' | 'isolated' | 'recovering' | 'recovered'

type VisualInfo = {
  label: string
  // Lamp / border colour on light surfaces.
  color: string
  // Text colour on light surfaces (contrast 4.5:1 or more).
  ink: string
  // Lamp and text colour on the dark central-monitor surface.
  glow: string
  blink: 'fast' | 'slow' | null
}

export const visualInfo: Record<VisualState, VisualInfo> = {
  ok: {
    label: '正常',
    color: 'var(--hp-status-ok)',
    ink: 'var(--hp-status-ok-ink)',
    glow: 'var(--hp-status-ok-glow)',
    blink: null,
  },
  warn: {
    label: '異常兆候',
    color: 'var(--hp-status-warn)',
    ink: 'var(--hp-status-warn-ink)',
    glow: 'var(--hp-status-warn-glow)',
    blink: 'slow',
  },
  down: {
    label: '停止',
    color: 'var(--hp-status-down)',
    ink: 'var(--hp-status-down-ink)',
    glow: 'var(--hp-status-down-glow)',
    blink: 'fast',
  },
  isolated: {
    label: '隔離',
    color: 'var(--hp-status-isolated)',
    ink: 'var(--hp-status-isolated-ink)',
    glow: 'var(--hp-status-isolated-glow)',
    blink: null,
  },
  recovering: {
    label: '復旧中',
    color: 'var(--hp-status-recovering)',
    ink: 'var(--hp-status-recovering-ink)',
    glow: 'var(--hp-status-recovering-glow)',
    blink: null,
  },
  recovered: {
    label: '復旧',
    color: 'var(--hp-status-ok)',
    ink: 'var(--hp-status-ok-ink)',
    glow: 'var(--hp-status-ok-glow)',
    blink: null,
  },
}

// What Blue sees: undetected hosts look normal (4.3: nothing undetected is shown).
export function visualStateOf(status: DisplayStatus): VisualState {
  switch (status) {
    case 'unknown':
    case 'normal':
      return 'ok'
    case 'suspicious':
    case 'compromised':
      return 'warn'
    case 'encrypted':
      return 'down'
    case 'isolated':
      return 'isolated'
    case 'restoring':
      return 'recovering'
    case 'recovered':
      return 'recovered'
  }
}

// What White and the review see: the real state, including undetected compromise.
export function truthVisualStateOf(host: HostView, actual: HostStatus | undefined): VisualState {
  if (host.restoring) return 'recovering'
  if (host.isolated) return 'isolated'
  if (host.status === 'recovered') return 'recovered'
  switch (actual) {
    case 'suspicious':
    case 'compromised':
      return 'warn'
    case 'encrypted':
      return 'down'
    default:
      return visualStateOf(host.status)
  }
}

export type AlertPriority = 'high' | 'medium' | 'low' | 'contact'

export function alertPriorityOf(severity: Severity | null): AlertPriority {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'high'
    case 'medium':
      return 'medium'
    case 'low':
      return 'low'
    default:
      return 'contact'
  }
}

export const alertPriorityInfo: Record<AlertPriority, { label: string; color: string; ink: string }> = {
  high: { label: '高', color: 'var(--hp-status-down)', ink: 'var(--hp-status-down-ink)' },
  medium: { label: '中', color: 'var(--hp-status-warn)', ink: 'var(--hp-status-warn-ink)' },
  low: { label: '低', color: 'var(--hp-status-recovering)', ink: 'var(--hp-status-recovering-ink)' },
  contact: { label: '連絡', color: 'var(--hp-dept-admin)', ink: 'var(--foreground)' },
}

// Screen themes of visual requirements 2.2.
export type ScreenTheme = 'normal' | 'incident' | 'bcp'

export function themeOf(view: ExerciseView): ScreenTheme {
  if (view.status === 'ready') return 'normal'
  const ehrDown = view.hosts.some((host) => host.screen === 'ehr' && host.unavailable)
  if (ehrDown) return 'bcp'
  const anyAbnormal = view.hosts.some((host) => {
    const state = visualStateOf(host.status)
    return state !== 'ok' && state !== 'recovered'
  })
  const openHighAlert = view.alerts.some(
    (alert) => !alert.acknowledged && (alert.severity === 'high' || alert.severity === 'critical'),
  )
  return anyAbnormal || openHighAlert ? 'incident' : 'normal'
}

export function stoppedImpacts(hosts: HostView[]): Set<ImpactKey> {
  const stopped = new Set<ImpactKey>()
  for (const host of hosts) {
    if (!host.unavailable) continue
    for (const impact of host.impacts) stopped.add(impact)
  }
  return stopped
}
