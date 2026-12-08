import { StateLamp } from '@/components/hospital/state-lamp'
import type { HostView } from '@/lib/exercise/types'
import { stoppedImpacts, visualStateOf } from '@/lib/exercise/visual'
import { impactInfo } from '@/lib/hospital'

export function ImpactPanel({ hosts }: { hosts: HostView[] }) {
  const unavailable = hosts.filter((host) => host.unavailable)
  const stopped = [...stoppedImpacts(hosts)]

  return (
    <section aria-labelledby="impact-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="impact-heading" className="text-lg font-bold">診療への影響</h2>
        <p className="text-sm text-muted-foreground">
          停止中 <span className="font-mono font-medium text-foreground">{unavailable.length}</span> / {hosts.length} システム
        </p>
      </div>

      {unavailable.length === 0 ? (
        <p className="text-sm text-muted-foreground">すべてのシステムが利用できます。</p>
      ) : (
        <>
          <ul className="flex flex-wrap gap-1.5" aria-label="止まっている業務">
            {stopped.map((impact) => (
              <li
                key={impact}
                className="rounded-md border border-hp-down/40 bg-hp-down/10 px-2 py-0.5 text-xs font-medium text-hp-down-ink"
              >
                {impactInfo[impact].label}：{impactInfo[impact].stopped}
              </li>
            ))}
          </ul>
          <ul className="flex flex-col gap-2">
            {unavailable.map((host) => (
              <li key={host.id} className="rounded-md border border-border bg-background px-3 py-2">
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <StateLamp state={visualStateOf(host.status)} size={11} />
                  {host.system}が利用できません
                </p>
                <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{host.clinicalImpact}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
