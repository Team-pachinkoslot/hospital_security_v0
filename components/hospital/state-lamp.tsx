import { visualInfo, type VisualState } from '@/lib/exercise/visual'
import { cn } from '@/lib/utils'

// Each state has its own lamp shape so it is never told apart by colour alone (VN-05).
export function LampShape({
  state,
  cx,
  cy,
  r,
  color,
  blink = true,
}: {
  state: VisualState
  cx: number
  cy: number
  r: number
  color?: string
  blink?: boolean
}) {
  const info = visualInfo[state]
  const fill = color ?? info.color
  const blinkClass =
    blink && info.blink === 'fast' ? 'hp-blink-fast' : blink && info.blink === 'slow' ? 'hp-blink-slow' : undefined

  switch (state) {
    case 'warn':
      return (
        <path
          className={blinkClass}
          d={`M${cx} ${cy - r} L${cx + r} ${cy + r * 0.8} L${cx - r} ${cy + r * 0.8} Z`}
          fill={fill}
        />
      )
    case 'down':
      return (
        <rect
          className={blinkClass}
          x={cx - r * 0.85}
          y={cy - r * 0.85}
          width={r * 1.7}
          height={r * 1.7}
          rx={r * 0.2}
          fill={fill}
        />
      )
    case 'isolated':
      return (
        <path
          d={`M${cx} ${cy - r} L${cx + r} ${cy} L${cx} ${cy + r} L${cx - r} ${cy} Z`}
          fill="none"
          stroke={fill}
          strokeWidth={r * 0.45}
          strokeLinejoin="round"
        />
      )
    case 'recovering':
      return <circle cx={cx} cy={cy} r={r * 0.75} fill="none" stroke={fill} strokeWidth={r * 0.45} />
    case 'recovered':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fill} />
          <path
            d={`M${cx - r * 0.5} ${cy} L${cx - r * 0.1} ${cy + r * 0.4} L${cx + r * 0.55} ${cy - r * 0.4}`}
            fill="none"
            stroke="#fff"
            strokeWidth={r * 0.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )
    default:
      return <circle cx={cx} cy={cy} r={r} fill={fill} />
  }
}

export function StateLamp({
  state,
  size = 12,
  tone = 'light',
  className,
}: {
  state: VisualState
  size?: number
  tone?: 'light' | 'dark'
  className?: string
}) {
  const info = visualInfo[state]
  return (
    <svg
      viewBox="0 0 12 12"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <LampShape state={state} cx={6} cy={6} r={5} color={tone === 'dark' ? info.glow : info.color} />
    </svg>
  )
}

// Lamp + text badge (shape, colour and words together).
export function StateBadge({
  state,
  label,
  tone = 'light',
  className,
}: {
  state: VisualState
  label?: string
  tone?: 'light' | 'dark'
  className?: string
}) {
  const info = visualInfo[state]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        className,
      )}
      style={{
        color: tone === 'dark' ? info.glow : info.ink,
        borderColor: `color-mix(in srgb, ${info.color} 45%, transparent)`,
        backgroundColor:
          tone === 'dark' ? 'transparent' : `color-mix(in srgb, ${info.color} 9%, transparent)`,
      }}
    >
      <StateLamp state={state} size={10} tone={tone} />
      {label ?? info.label}
    </span>
  )
}
