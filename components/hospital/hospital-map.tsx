'use client'

import { LampShape } from '@/components/hospital/state-lamp'
import type { ExternalLink, Floor, HostPlacement, HostView } from '@/lib/exercise/types'
import { visualInfo, visualStateOf, type VisualState } from '@/lib/exercise/visual'
import {
  HOSPITAL,
  ambientSystems,
  departmentInfo,
  externalLinkInfo,
  floorPlan,
  remoteLinks,
} from '@/lib/hospital'
import { useChangeCount } from '@/lib/motion'
import { cn } from '@/lib/utils'

export type MapHost = {
  id: string
  system: string
  label: string
  placement: HostPlacement
  state: VisualState
  progress?: number | null
}

export function toMapHosts(
  hosts: HostView[],
  stateOf: (host: HostView) => VisualState = (host) => visualStateOf(host.status),
): MapHost[] {
  return hosts.map((host) => ({
    id: host.id,
    system: host.system,
    label: host.label,
    placement: host.placement,
    state: stateOf(host),
    progress: host.restoreProgress,
  }))
}

// ---- Geometry (SVG user units) ----
const W = 720
const H = 368
const BLD_X = 140
const BLD_R = 712
const FLOOR_H = 80
const LAN_X = 176
const HOST_W = 92
const HOST_H = 36
const floorTop = (floor: Floor) => 36 + (4 - floor) * FLOOR_H
const busY = (floor: Floor) => floorTop(floor) + 72
const slotX = (slot: number) => 206 + slot * 100
const hostY = (floor: Floor) => floorTop(floor) + 24
const linkY = (link: ExternalLink) => floorTop(externalLinkInfo[link].floor) + 40

const LINKS: ExternalLink[] = ['vpn', 'vendor', 'internet']

function HostNode({
  host,
  highlighted,
  marked,
  compact,
  onSelect,
}: {
  host: MapHost
  highlighted: boolean
  marked: boolean
  compact: boolean
  onSelect?: (id: string) => void
}) {
  const info = visualInfo[host.state]
  const x = slotX(host.placement.slot)
  const y = hostY(host.placement.floor)
  const changes = useChangeCount(host.state)
  const abnormal = host.state !== 'ok' && host.state !== 'recovered'
  const interactive = Boolean(onSelect)

  return (
    <g
      transform={`translate(${x} ${y})`}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `${host.system}（${host.label}）：${info.label}` : undefined}
      aria-pressed={interactive ? highlighted : undefined}
      onClick={interactive ? () => onSelect?.(host.id) : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onSelect?.(host.id)
              }
            }
          : undefined
      }
      className={cn(interactive && 'cursor-pointer outline-none [&:focus-visible>.hp-focus]:opacity-100')}
    >
      {interactive && (
        <rect
          className="hp-focus opacity-0"
          x={-5}
          y={-5}
          width={HOST_W + 10}
          height={HOST_H + 10}
          rx={9}
          fill="none"
          stroke="var(--ring)"
          strokeWidth={2}
        />
      )}
      {highlighted && (
        <rect
          x={-5}
          y={-5}
          width={HOST_W + 10}
          height={HOST_H + 10}
          rx={9}
          fill="color-mix(in srgb, var(--hp-primary) 12%, transparent)"
          stroke="var(--hp-primary)"
          strokeWidth={3}
        />
      )}
      <rect
        width={HOST_W}
        height={HOST_H}
        rx={6}
        fill={host.state === 'down' ? 'color-mix(in srgb, var(--hp-status-down) 8%, white)' : 'var(--card)'}
        stroke={abnormal || marked ? info.color : 'var(--border)'}
        strokeWidth={abnormal || marked ? 2 : 1.2}
      />
      {changes > 0 && (
        <rect
          key={changes}
          className="hp-pulse-svg"
          x={-2}
          y={-2}
          width={HOST_W + 4}
          height={HOST_H + 4}
          rx={8}
          fill="none"
          stroke={info.color}
        />
      )}
      <LampShape state={host.state} cx={11} cy={compact ? 18 : 12} r={5} />
      <text
        x={21}
        y={compact ? 22 : 16}
        fontSize={11}
        fontWeight={700}
        fill="var(--foreground)"
      >
        {host.system}
      </text>
      {!compact && (
        <text x={21} y={30} fontSize={9.5} fontWeight={500} fill={info.ink}>
          {info.label}
        </text>
      )}
      {host.state === 'down' && (
        // Lock mark over a stopped system (4.1).
        <g transform={`translate(${HOST_W - 16} ${compact ? 10 : 20})`} aria-hidden="true">
          <rect x={0} y={5} width={11} height={8} rx={1.5} fill={info.color} />
          <path d="M2.5 5V3.5a3 3 0 0 1 6 0V5" fill="none" stroke={info.color} strokeWidth={1.6} />
        </g>
      )}
      {host.state === 'isolated' && (
        <rect
          className="hp-draw"
          pathLength={100}
          x={-7}
          y={-7}
          width={HOST_W + 14}
          height={HOST_H + 14}
          rx={10}
          fill="none"
          stroke={info.color}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      )}
      {host.state === 'recovering' && (
        <g>
          <rect x={6} y={HOST_H - 6} width={HOST_W - 12} height={3} rx={1.5} fill="var(--muted)" />
          <rect
            x={6}
            y={HOST_H - 6}
            width={(HOST_W - 12) * (host.progress ?? 0)}
            height={3}
            rx={1.5}
            fill={info.color}
          />
        </g>
      )}
    </g>
  )
}

export function HospitalMap({
  hosts,
  entry,
  highlightId = null,
  markedIds = [],
  remoteBlocked = false,
  compact = false,
  label,
  onSelectHost,
  className,
}: {
  hosts: MapHost[]
  // Highlights the attack entry point (scenario cards, White, review).
  entry?: ExternalLink
  highlightId?: string | null
  markedIds?: string[]
  remoteBlocked?: boolean
  compact?: boolean
  label: string
  onSelectHost?: (id: string) => void
  className?: string
}) {
  const usedSlots = new Set(hosts.map((host) => `${host.placement.floor}:${host.placement.slot}`))
  const ambient = ambientSystems.filter((item) => !usedSlots.has(`${item.floor}:${item.slot}`))

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={label}
      className={cn('h-auto w-full select-none', className)}
    >
      {/* Ground */}
      <rect x={0} y={H - 10} width={W} height={10} fill="color-mix(in srgb, var(--hp-dept-admin) 18%, transparent)" />

      {/* Outside the building: external connections (VX-03) */}
      <text x={68} y={22} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--muted-foreground)">
        院外
      </text>
      {LINKS.map((link) => {
        const y = linkY(link)
        const isEntry = entry === link
        const blocked = remoteBlocked && remoteLinks.includes(link)
        const stroke = blocked
          ? 'var(--muted-foreground)'
          : isEntry
            ? 'var(--hp-status-down)'
            : 'var(--hp-dept-admin)'
        return (
          <g key={link}>
            <line
              x1={126}
              y1={y}
              x2={LAN_X}
              y2={y}
              stroke={stroke}
              strokeWidth={isEntry ? 3 : 2}
              strokeDasharray={blocked ? '3 4' : undefined}
              className={isEntry && !blocked ? 'hp-dash-flow' : undefined}
            />
            {blocked && (
              <g transform={`translate(${BLD_X} ${y})`} aria-hidden="true">
                <circle r={8} fill="var(--card)" stroke="var(--muted-foreground)" strokeWidth={1.5} />
                <path d="M-4 -4 4 4M4 -4 -4 4" stroke="var(--hp-status-down-ink)" strokeWidth={2} />
              </g>
            )}
            <rect
              x={10}
              y={y - 18}
              width={116}
              height={36}
              rx={18}
              fill="var(--card)"
              stroke={isEntry ? 'var(--hp-status-down)' : 'var(--border)'}
              strokeWidth={isEntry ? 2.5 : 1.2}
            />
            <text x={68} y={y - 2} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--foreground)">
              {externalLinkInfo[link].label}
            </text>
            <text x={68} y={y + 11} textAnchor="middle" fontSize={9} fill={isEntry ? 'var(--hp-status-down-ink)' : 'var(--muted-foreground)'}>
              {isEntry ? '侵入口' : blocked ? '遮断中' : externalLinkInfo[link].sub}
            </text>
          </g>
        )
      })}

      {/* Building */}
      <rect x={BLD_X} y={6} width={BLD_R - BLD_X} height={28} rx={4} fill="var(--hp-primary)" />
      <rect x={BLD_X + 10} y={11} width={18} height={18} rx={3} fill="#fff" />
      <text x={BLD_X + 19} y={25} textAnchor="middle" fontSize={14} fontWeight={800} fill="var(--hp-primary)">
        H
      </text>
      <text x={BLD_X + 36} y={25} fontSize={13} fontWeight={700} fill="#fff">
        {HOSPITAL.name}（{HOSPITAL.tag}）
      </text>

      {floorPlan.map(({ floor, departments }) => {
        const top = floorTop(floor)
        return (
          <g key={floor}>
            <rect
              x={BLD_X}
              y={top}
              width={BLD_R - BLD_X}
              height={FLOOR_H}
              fill="color-mix(in srgb, var(--card) 70%, transparent)"
              stroke="var(--border)"
            />
            <text x={BLD_X + 9} y={top + 17} fontSize={13} fontWeight={800} fill="var(--foreground)">
              {floor}F
            </text>
            {departments.map(({ dept, from, to }) => {
              const x1 = 200 + from * 100
              const x2 = 200 + to * 100 - 4
              const info = departmentInfo[dept]
              return (
                <g key={dept}>
                  <rect
                    x={x1}
                    y={top + 4}
                    width={x2 - x1}
                    height={15}
                    rx={2}
                    fill={`color-mix(in srgb, ${info.color} 14%, transparent)`}
                  />
                  <rect x={x1} y={top + 4} width={4} height={15} fill={info.color} />
                  <text x={x1 + 9} y={top + 15} fontSize={9.5} fontWeight={700} fill="var(--foreground)">
                    {info.label}
                  </text>
                </g>
              )
            })}
            {/* Floor network: the 3F bus is the medical-device network. */}
            <line
              x1={LAN_X}
              y1={busY(floor)}
              x2={BLD_R - 8}
              y2={busY(floor)}
              stroke={floor === 3 ? 'var(--hp-dept-lab)' : 'var(--hp-dept-admin)'}
              strokeWidth={floor === 3 ? 2 : 1.6}
              strokeDasharray={floor === 3 ? '7 4' : undefined}
              opacity={0.75}
            />
            {floor === 2 && (
              // Management segment: logs and backups (dotted).
              <line
                x1={LAN_X + 10}
                y1={busY(2) - 6}
                x2={BLD_R - 8}
                y2={busY(2) - 6}
                stroke="var(--hp-primary)"
                strokeWidth={1.4}
                strokeDasharray="1.5 3"
              />
            )}
          </g>
        )
      })}

      {/* In-hospital LAN riser */}
      <line x1={LAN_X} y1={busY(4)} x2={LAN_X} y2={busY(1)} stroke="var(--hp-dept-admin)" strokeWidth={3} />

      {/* Drops from the floor bus to each host */}
      {hosts.map((host) => {
        const cx = slotX(host.placement.slot) + HOST_W / 2
        const top = hostY(host.placement.floor) + HOST_H
        const bottom = busY(host.placement.floor)
        if (host.state === 'isolated') {
          return (
            <g key={`drop-${host.id}`} aria-hidden="true">
              <line x1={cx} y1={bottom} x2={cx} y2={bottom - 3} stroke="var(--hp-status-isolated)" strokeWidth={2} />
              <path
                d={`M${cx - 4} ${bottom - 9} l8 6 M${cx + 4} ${bottom - 9} l-8 6`}
                stroke="var(--hp-status-isolated)"
                strokeWidth={2}
              />
            </g>
          )
        }
        return (
          <line
            key={`drop-${host.id}`}
            x1={cx}
            y1={top}
            x2={cx}
            y2={bottom}
            stroke={host.state === 'recovering' ? 'var(--hp-status-recovering)' : 'var(--hp-dept-admin)'}
            strokeWidth={host.state === 'recovering' ? 3 : 1.6}
            className={host.state === 'recovering' ? 'hp-dash-flow' : undefined}
          />
        )
      })}

      {/* Systems not used by this scenario (context only) */}
      {ambient.map((item) => (
        <g key={item.id} transform={`translate(${slotX(item.slot)} ${hostY(item.floor)})`} aria-hidden="true">
          <rect
            width={HOST_W}
            height={HOST_H}
            rx={6}
            fill="transparent"
            stroke="var(--border)"
            strokeDasharray="4 3"
          />
          <text x={HOST_W / 2} y={compact ? 22 : 16} textAnchor="middle" fontSize={10.5} fill="var(--muted-foreground)">
            {item.system}
          </text>
          {!compact && (
            <text x={HOST_W / 2} y={29} textAnchor="middle" fontSize={8.5} fill="var(--muted-foreground)">
              演習対象外
            </text>
          )}
        </g>
      ))}

      {hosts.map((host) => (
        <HostNode
          key={host.id}
          host={host}
          highlighted={highlightId === host.id}
          marked={markedIds.includes(host.id)}
          compact={compact}
          onSelect={onSelectHost}
        />
      ))}
    </svg>
  )
}

export function MapLegend() {
  const states: VisualState[] = ['ok', 'warn', 'down', 'isolated', 'recovering', 'recovered']
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {states.map((state) => (
        <span key={state} className="inline-flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
            <LampShape state={state} cx={6} cy={6} r={5} blink={false} />
          </svg>
          {visualInfo[state].label}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 24 6" className="h-1.5 w-6" aria-hidden="true">
          <line x1={0} y1={3} x2={24} y2={3} stroke="var(--hp-dept-admin)" strokeWidth={2} />
        </svg>
        院内LAN
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 24 6" className="h-1.5 w-6" aria-hidden="true">
          <line x1={0} y1={3} x2={24} y2={3} stroke="var(--hp-dept-lab)" strokeWidth={2} strokeDasharray="5 3" />
        </svg>
        医療機器NW
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 24 6" className="h-1.5 w-6" aria-hidden="true">
          <line x1={0} y1={3} x2={24} y2={3} stroke="var(--hp-primary)" strokeWidth={2} strokeDasharray="1.5 3" />
        </svg>
        管理セグメント
      </span>
    </div>
  )
}

// Same content as the map in table form for screen readers and keyboard users (VN-08).
export function MapTable({ hosts, caption }: { hosts: MapHost[]; caption: string }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
        院内マップを表で見る
      </summary>
      <table className="mt-2 w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-1.5 font-medium">階・部門</th>
            <th scope="col" className="px-3 py-1.5 font-medium">システム</th>
            <th scope="col" className="px-3 py-1.5 font-medium">状態</th>
          </tr>
        </thead>
        <tbody>
          {[...hosts]
            .sort((a, b) => b.placement.floor - a.placement.floor || a.placement.slot - b.placement.slot)
            .map((host) => (
              <tr key={host.id} className="border-t border-border">
                <td className="px-3 py-1.5">
                  {host.placement.floor}F・{departmentInfo[host.placement.department].label}
                </td>
                <th scope="row" className="px-3 py-1.5 text-left font-medium">
                  {host.system}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">{host.label}</span>
                </th>
                <td className="px-3 py-1.5" style={{ color: visualInfo[host.state].ink }}>
                  {visualInfo[host.state].label}
                  {host.state === 'recovering' && host.progress != null && `（${Math.round(host.progress * 100)}%）`}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </details>
  )
}
