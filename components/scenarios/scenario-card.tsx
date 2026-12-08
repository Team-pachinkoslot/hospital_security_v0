import Link from 'next/link'
import { HospitalMap, type MapHost } from '@/components/hospital/hospital-map'
import type { ScenarioDef } from '@/lib/exercise/types'
import { externalLinkInfo } from '@/lib/hospital'
import { finalDamageHostIds } from '@/lib/scenarios'

const difficultyPlate: Record<ScenarioDef['difficulty'], { color: string; label: string }> = {
  初級: { color: 'var(--hp-status-ok-ink)', label: 'Beginner' },
  中級: { color: 'var(--hp-dept-outpatient)', label: 'Intermediate' },
  上級: { color: 'var(--hp-status-down-ink)', label: 'Advanced' },
}

// Difficulty shown like a department sign plate (VX-04).
export function DifficultyPlate({ difficulty }: { difficulty: ScenarioDef['difficulty'] }) {
  const plate = difficultyPlate[difficulty]
  return (
    <span className="inline-flex overflow-hidden rounded-sm text-xs font-bold shadow-sm">
      <span className="px-2 py-1 text-white" style={{ backgroundColor: plate.color }}>
        {difficulty}
      </span>
      <span className="bg-[#1e293b] px-2 py-1 font-medium tracking-wide text-white">{plate.label}</span>
    </span>
  )
}

export function scenarioMapHosts(scenario: ScenarioDef): { hosts: MapHost[]; damaged: string[] } {
  const damaged = finalDamageHostIds(scenario)
  return {
    damaged,
    hosts: scenario.hosts.map((host) => ({
      id: host.id,
      system: host.system,
      label: host.label,
      placement: host.placement,
      state: damaged.includes(host.id) ? 'down' : 'ok',
    })),
  }
}

export function ScenarioCard({ scenario }: { scenario: ScenarioDef }) {
  const { hosts, damaged } = scenarioMapHosts(scenario)
  const damagedNames = scenario.hosts
    .filter((host) => damaged.includes(host.id))
    .map((host) => host.system)
    .join('・')

  return (
    <Link
      href={`/scenarios/${scenario.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-[border-color,box-shadow] duration-[var(--hp-motion-micro)] hover:border-hp-primary/50 hover:shadow-md"
    >
      <div className="border-b border-border bg-background px-3 pt-3 pb-2">
        <HospitalMap
          hosts={hosts}
          entry={scenario.entry}
          markedIds={damaged}
          compact
          label={`院内マップの縮小図。侵入口は${externalLinkInfo[scenario.entry].label}、最終的な被害は${damagedNames}`}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <DifficultyPlate difficulty={scenario.difficulty} />
          <span className="text-xs text-muted-foreground">
            {scenario.durationMinutes}分・{scenario.hosts.length}システム
          </span>
        </div>
        <h2 className="text-lg font-bold text-balance group-hover:text-hp-primary">{scenario.name}</h2>
        <p className="text-sm text-pretty text-muted-foreground">{scenario.summary}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">侵入口</dt>
          <dd className="font-medium text-hp-down-ink">{externalLinkInfo[scenario.entry].label}</dd>
          <dt className="text-muted-foreground">最終的な被害</dt>
          <dd className="font-medium">{damagedNames}</dd>
        </dl>
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-2" aria-label="想定される攻撃段階">
          {scenario.tactics.map((tactic) => (
            <li key={tactic} className="rounded-md bg-muted px-2 py-0.5 text-xs">
              {tactic}
            </li>
          ))}
        </ul>
      </div>
    </Link>
  )
}
