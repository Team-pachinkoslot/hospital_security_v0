import Link from 'next/link'
import { MotionToggle } from '@/components/motion/motion-preferences'
import { HOSPITAL } from '@/lib/hospital'

export function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="4" y="9" width="24" height="20" rx="2" fill="var(--hp-primary)" />
      <rect x="11" y="3" width="10" height="8" rx="1.5" fill="var(--hp-primary)" />
      <path d="M16 4.6v4.8M13.6 7h4.8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <g fill="#fff">
        <rect x="7.5" y="13" width="4" height="3" rx="0.6" />
        <rect x="14" y="13" width="4" height="3" rx="0.6" />
        <rect x="20.5" y="13" width="4" height="3" rx="0.6" />
        <rect x="7.5" y="19" width="4" height="3" rx="0.6" />
        <rect x="20.5" y="19" width="4" height="3" rx="0.6" />
        <rect x="13.5" y="20" width="5" height="9" rx="0.6" />
      </g>
    </svg>
  )
}

// Always shown so screenshots cannot be mistaken for a real outage (VN-11).
export function TrainingBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border-2 border-hp-down-ink px-1.5 py-0.5 text-xs font-bold tracking-widest text-hp-down-ink ${className}`}
    >
      演習用
    </span>
  )
}

// Receipt-number display style (VX-01).
function ReceptionNumber({ value }: { value: string }) {
  return (
    <div className="flex items-stretch overflow-hidden rounded-md border border-[#1c2a31] text-xs">
      <span className="flex items-center bg-[#1c2a31] px-2 font-medium text-[#cfe3ea]">演習番号</span>
      <span className="flex items-center bg-[#0b1419] px-2.5 font-mono text-base font-bold tracking-[0.2em] text-[#fbbf24]">
        {value}
      </span>
    </div>
  )
}

export function HospitalHeader({
  exerciseNo,
  clock,
  subtitle = 'サイバー攻防シミュレーション',
}: {
  exerciseNo?: string
  clock?: React.ReactNode
  subtitle?: string
}) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 md:px-6">
        <Link href="/scenarios" className="flex items-center gap-2.5">
          <BuildingIcon className="size-8" />
          <span className="leading-tight">
            <span className="block text-sm font-bold">
              {HOSPITAL.name}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">（{HOSPITAL.tag}）</span>
            </span>
            <span className="block text-xs text-muted-foreground">{subtitle}</span>
          </span>
        </Link>
        <TrainingBadge />
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          {exerciseNo && <ReceptionNumber value={exerciseNo} />}
          {clock}
          <MotionToggle />
        </div>
      </div>
    </header>
  )
}
