import Link from 'next/link'
import { createExerciseAction } from '@/app/actions'
import type { MapHost } from '@/components/hospital/hospital-map'
import { Button, buttonVariants } from '@/components/ui/button'
import { SIM_SPEED } from '@/lib/exercise/config'
import { formatScenarioDuration } from '@/lib/exercise/format'
import type { ScenarioDef } from '@/lib/exercise/types'
import { externalLinkInfo } from '@/lib/hospital'
import { damageOutcomeLabel, finalDamageHostIds } from '@/lib/scenarios'

const difficultyColor: Record<ScenarioDef['difficulty'], string> = {
  初級: 'var(--hp-status-ok-ink)',
  中級: 'var(--hp-dept-outpatient)',
  上級: 'var(--hp-status-down-ink)',
}

// Difficulty shown like a department sign plate (VX-04).
export function DifficultyPlate({ difficulty }: { difficulty: ScenarioDef['difficulty'] }) {
  return (
    <span
      className="inline-flex rounded-sm px-2 py-1 text-xs font-bold text-white shadow-sm"
      style={{ backgroundColor: difficultyColor[difficulty] }}
    >
      {difficulty}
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

// Simplified attack path for the card: entry point → systems that end up stopped.
function AttackPath({ entry, damaged, outcome }: { entry: string; damaged: string[]; outcome: string }) {
  return (
    <div className="flex items-stretch gap-2 text-sm">
      <div className="flex min-w-0 flex-1 flex-col justify-center rounded-md border-2 border-hp-down-ink/70 bg-card px-3 py-2">
        <span className="text-xs text-muted-foreground">侵入口</span>
        <span className="font-bold text-hp-down-ink">{entry}</span>
      </div>
      <svg viewBox="0 0 24 24" className="w-6 shrink-0 self-center text-hp-down-ink" aria-hidden="true">
        <path d="M3 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="flex min-w-0 flex-[1.4] flex-col justify-center rounded-md border border-hp-down-ink/40 bg-[color-mix(in_srgb,var(--hp-status-down)_8%,white)] px-3 py-2">
        <span className="text-xs text-muted-foreground">{outcome}</span>
        <span className="font-bold">{damaged.join('・')}</span>
      </div>
    </div>
  )
}

export function ScenarioCard({ scenario }: { scenario: ScenarioDef }) {
  const damaged = finalDamageHostIds(scenario)
  const damagedNames = scenario.hosts
    .filter((host) => damaged.includes(host.id))
    .map((host) => host.system)
  const detailHref = `/scenarios/${scenario.id}`
  const titleId = `scenario-${scenario.id}-title`

  return (
    <article
      aria-labelledby={titleId}
      className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-[border-color,box-shadow] duration-[var(--hp-motion-micro)] hover:border-hp-primary/50 hover:shadow-md"
    >
      <div className="border-b border-border bg-background p-4">
        <AttackPath
          entry={externalLinkInfo[scenario.entry].label}
          damaged={damagedNames}
          outcome={damageOutcomeLabel(scenario)}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <DifficultyPlate difficulty={scenario.difficulty} />
          <span className="text-xs text-muted-foreground">
            {formatScenarioDuration(scenario.durationMinutes, SIM_SPEED)}・{scenario.hosts.length}システム
          </span>
        </div>
        <h2 id={titleId} className="text-lg font-bold text-balance">
          <Link href={detailHref} className="hover:text-hp-primary hover:underline">
            {scenario.name}
          </Link>
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{scenario.summary}</p>
        <ul className="flex flex-wrap gap-1.5" aria-label="想定される攻撃段階">
          {scenario.tactics.map((tactic) => (
            <li key={tactic} className="rounded-md bg-muted px-2 py-0.5 text-xs">
              {tactic}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <form action={createExerciseAction}>
            <input type="hidden" name="scenarioId" value={scenario.id} />
            <Button type="submit" size="lg" className="px-4">
              このシナリオで演習する
            </Button>
          </form>
          <Link href={detailHref} className={buttonVariants({ variant: 'outline', size: 'lg', className: 'px-4' })}>
            詳細を見る
          </Link>
        </div>
      </div>
    </article>
  )
}
