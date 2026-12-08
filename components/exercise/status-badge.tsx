import { StateBadge } from '@/components/hospital/state-lamp'
import { cn } from '@/lib/utils'
import type { DisplayStatus, ExerciseStatus, Severity } from '@/lib/exercise/types'
import { alertPriorityInfo, alertPriorityOf, visualStateOf, type AlertPriority } from '@/lib/exercise/visual'

// Detailed wording on top of the six display states.
const hostStatusLabel: Record<DisplayStatus, string> = {
  unknown: '正常（異常未検知）',
  normal: '正常',
  suspicious: '異常兆候',
  compromised: '異常兆候（侵害の疑い）',
  encrypted: '停止（暗号化・模擬）',
  isolated: '隔離',
  restoring: '復旧中',
  recovered: '復旧',
}

const exerciseStatusLabel: Record<ExerciseStatus, string> = {
  ready: '準備中',
  running: '実施中',
  paused: '一時停止',
  finished: '終了',
}

const badgeBase =
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap'

export function HostStatusBadge({ status, tone }: { status: DisplayStatus; tone?: 'light' | 'dark' }) {
  return <StateBadge state={visualStateOf(status)} label={hostStatusLabel[status]} tone={tone} />
}

export function ExerciseStatusBadge({ status }: { status: ExerciseStatus }) {
  return (
    <span className={cn(badgeBase, 'border-primary/30 bg-primary/10 text-primary')}>
      {status === 'running' && <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />}
      {exerciseStatusLabel[status]}
    </span>
  )
}

// Priority marker: shape + colour + word (VX-09, VN-05).
export function PriorityMark({
  priority,
  blink = false,
  size = 14,
}: {
  priority: AlertPriority
  blink?: boolean
  size?: number
}) {
  const { color } = alertPriorityInfo[priority]
  return (
    <svg viewBox="0 0 14 14" width={size} height={size} aria-hidden="true" className={cn('shrink-0', blink && 'hp-blink-fast')}>
      {priority === 'high' && <path d="M7 1 13.5 12.5H.5Z" fill={color} />}
      {priority === 'medium' && <path d="M7 .8 13.2 7 7 13.2.8 7Z" fill={color} />}
      {priority === 'low' && <circle cx="7" cy="7" r="5.5" fill={color} />}
      {priority === 'contact' && (
        // PHS handset
        <g fill={color}>
          <rect x="4" y="1" width="6" height="12" rx="1.6" />
          <rect x="5.3" y="2.6" width="3.4" height="3" rx="0.5" fill="#fff" />
        </g>
      )}
    </svg>
  )
}

export function SeverityBadge({ severity, blink = false }: { severity: Severity | null; blink?: boolean }) {
  const priority = alertPriorityOf(severity)
  const info = alertPriorityInfo[priority]
  const word = severity === 'critical' ? '重大' : info.label
  return (
    <span
      className={badgeBase}
      style={{
        color: info.ink,
        borderColor: `color-mix(in srgb, ${info.color} 50%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${info.color} 10%, transparent)`,
      }}
    >
      <PriorityMark priority={priority} blink={blink} size={11} />
      {priority === 'contact' ? '連絡' : `優先度 ${word}`}
    </span>
  )
}
