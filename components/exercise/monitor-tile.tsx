'use client'

import { StateLamp } from '@/components/hospital/state-lamp'
import { telemetryFor } from '@/lib/exercise/telemetry'
import type { HostView } from '@/lib/exercise/types'
import { visualInfo, visualStateOf } from '@/lib/exercise/visual'
import { useChangeCount } from '@/lib/motion'
import { cn } from '@/lib/utils'

const beat = (o: number) =>
  `L${o + 30} 20 L${o + 34} 15 L${o + 38} 20 L${o + 44} 20 L${o + 47} 25 L${o + 50} 3 L${o + 53} 31 L${o + 56} 20 L${o + 64} 20 L${o + 70} 13 L${o + 76} 20 L${o + 100} 20`
const ECG_PATH = `M0 20 ${[0, 100, 200, 300].map(beat).join(' ')}`

function Waveform({ host }: { host: HostView }) {
  const state = visualStateOf(host.status)
  const { glow } = visualInfo[state]

  if (state === 'down' || state === 'isolated') {
    return (
      <div className="relative flex h-10 items-center overflow-hidden rounded bg-black/25">
        <svg viewBox="0 0 200 36" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
          <line
            x1={0}
            y1={20}
            x2={200}
            y2={20}
            stroke={glow}
            strokeWidth={1.6}
            strokeDasharray={state === 'isolated' ? '4 4' : undefined}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="relative ml-auto mr-2 rounded bg-black/60 px-1.5 text-xs" style={{ color: glow }}>
          {state === 'down' ? '応答なし' : '通信遮断（隔離）'}
        </span>
      </div>
    )
  }

  if (state === 'recovering') {
    const percent = Math.round((host.restoreProgress ?? 0) * 100)
    return (
      <div className="flex h-10 flex-col justify-center gap-1.5 rounded bg-black/25 px-2">
        <div className="flex items-center justify-between text-xs" style={{ color: glow }}>
          <span className="inline-flex items-center gap-1">
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
              <rect x="1" y="2" width="10" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M3.5 6h5" stroke="currentColor" strokeWidth="1.3" />
            </svg>
            バックアップから復元中
          </span>
          <span className="font-mono">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={`${host.system}の復元の進捗`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-1.5 overflow-hidden rounded-full bg-white/10"
        >
          <div
            className="hp-flow h-full rounded-full transition-[width] duration-700"
            style={{ width: `${percent}%`, backgroundColor: glow }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="h-10 overflow-hidden rounded bg-black/25" aria-hidden="true">
      <div className={cn('hp-ecg h-full', state === 'warn' && 'hp-ecg-fast')}>
        <svg viewBox="0 0 400 36" preserveAspectRatio="none" className="size-full">
          <path d={ECG_PATH} fill="none" stroke={glow} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </div>
  )
}

function Sparkline({
  label,
  values,
  unit,
  max,
  color,
}: {
  label: string
  values: number[]
  unit: string
  max: number
  color: string
}) {
  const top = Math.max(max, ...values)
  const points = values
    .map((value, index) => `${(index / (values.length - 1)) * 60},${17 - (value / top) * 15}`)
    .join(' ')
  const current = values[values.length - 1] ?? 0
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <div className="flex items-baseline justify-between gap-1 text-[11px] text-monitor-muted">
        <span className="truncate">{label}</span>
        <span className="font-mono text-xs text-monitor-fg">
          {current}
          <span className="text-[10px] text-monitor-muted">{unit}</span>
        </span>
      </div>
      <svg viewBox="0 0 60 18" preserveAspectRatio="none" className="h-4 w-full" aria-hidden="true">
        <polyline points={points} fill="none" stroke={color} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

export function MonitorTile({
  host,
  elapsedMinutes,
  highlighted,
  disabled,
  onSelect,
  onIsolate,
  onRestore,
}: {
  host: HostView
  elapsedMinutes: number
  highlighted: boolean
  disabled: boolean
  onSelect: (hostId: string) => void
  onIsolate: (hostId: string) => void
  onRestore: (hostId: string) => void
}) {
  const state = visualStateOf(host.status)
  const info = visualInfo[state]
  const changes = useChangeCount(state)
  const telemetry = telemetryFor(host, elapsedMinutes)
  const abnormal = state !== 'ok' && state !== 'recovered'

  return (
    <li
      className={cn(
        'relative flex flex-col gap-2.5 rounded-lg border bg-monitor-tile p-3 text-monitor-fg transition-shadow',
        state === 'isolated' ? 'border-2 border-dashed' : abnormal ? 'border-2' : 'border-monitor-line',
        highlighted && 'ring-3 ring-[var(--hp-primary)] ring-offset-2 ring-offset-monitor',
      )}
      style={abnormal ? { borderColor: info.glow } : undefined}
    >
      {changes > 0 && <span key={changes} className="hp-pulse-ring rounded-lg" style={{ color: info.glow }} />}

      <button
        type="button"
        onClick={() => onSelect(host.id)}
        aria-pressed={highlighted}
        className="flex items-start gap-2 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--hp-status-recovering-glow)]"
      >
        <StateLamp state={state} tone="dark" size={14} className="mt-0.5" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">{host.system}</span>
          <span className="block truncate text-xs text-monitor-muted">{host.label}</span>
        </span>
        <span className="shrink-0 text-xs font-bold" style={{ color: info.glow }}>
          {info.label}
        </span>
      </button>

      <Waveform host={host} />

      <div className="grid grid-cols-3 gap-2">
        <Sparkline label="CPU" values={telemetry.cpu} unit="%" max={100} color="var(--hp-status-recovering-glow)" />
        <Sparkline label="通信量" values={telemetry.traffic} unit="" max={100} color="var(--hp-status-ok-glow)" />
        <Sparkline label="認証失敗" values={telemetry.authFailures} unit="回" max={5} color="var(--hp-status-warn-glow)" />
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-monitor-line pt-2">
        <span className="text-[11px] text-monitor-muted">
          バックアップ：{host.backup === 'offline' ? 'オフライン' : host.backup === 'online' ? 'オンライン' : 'なし'}
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-label={`${host.label}を隔離`}
            disabled={disabled || !host.canIsolate}
            onClick={() => onIsolate(host.id)}
            className="h-7 rounded-md border border-[var(--hp-status-isolated-glow)]/60 px-2.5 text-xs font-medium text-[var(--hp-status-isolated-glow)] transition-colors hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40"
          >
            隔離
          </button>
          <button
            type="button"
            aria-label={`${host.label}を復旧`}
            disabled={disabled || !host.canRestore}
            onClick={() => onRestore(host.id)}
            className="h-7 rounded-md border border-[var(--hp-status-recovering-glow)]/60 px-2.5 text-xs font-medium text-[var(--hp-status-recovering-glow)] transition-colors hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40"
          >
            復旧
          </button>
        </div>
      </div>
    </li>
  )
}
