import { StorageSetupNotice } from '@/components/scenarios/storage-setup-notice'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createExerciseAction } from '@/app/actions'
import { MotionNotice } from '@/components/hospital/motion-notice'
import { HospitalMap, MapLegend } from '@/components/hospital/hospital-map'
import { DifficultyPlate, scenarioMapHosts } from '@/components/scenarios/scenario-card'
import { Button } from '@/components/ui/button'
import { SIM_SPEED } from '@/lib/exercise/config'
import { formatScenarioDuration } from '@/lib/exercise/format'
import { externalLinkInfo } from '@/lib/hospital'
import { ScenarioDocSections } from '@/components/scenarios/scenario-doc-sections'
import { getScenarioDoc, toRegistrationJson } from '@/lib/scenario-docs'
import { damageOutcomeLabel, getScenario } from '@/lib/scenarios'

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const scenario = getScenario(id)
  if (!scenario) notFound()
  const { hosts, damaged } = scenarioMapHosts(scenario)
  const doc = getScenarioDoc(scenario.id)
  const registration = toRegistrationJson(scenario.id, scenario.name)

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 md:px-6">
      <Link href="/scenarios" className="text-sm text-muted-foreground hover:text-foreground">
        ← シナリオ一覧
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <DifficultyPlate difficulty={scenario.difficulty} />
          <span className="text-sm text-muted-foreground">
            {formatScenarioDuration(scenario.durationMinutes, SIM_SPEED)}・{scenario.hosts.length}システム
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-balance">{scenario.name}</h1>
        <p className="text-pretty text-muted-foreground">{scenario.summary}</p>
      </header>

      <section aria-labelledby="map-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <h2 id="map-heading" className="text-lg font-bold">院内マップ</h2>
        <p className="text-sm text-muted-foreground">
          侵入口は<span className="font-medium text-hp-down-ink">{externalLinkInfo[scenario.entry].label}</span>
          です。何も対応しなかった場合に{damageOutcomeLabel(scenario) === '対応しないと停止' ? '停止する' : '情報が流出する'}システムを赤で示しています。
        </p>
        <HospitalMap
          hosts={hosts}
          entry={scenario.entry}
          markedIds={damaged}
          label={`院内マップ。侵入口は${externalLinkInfo[scenario.entry].label}`}
        />
        <MapLegend />
      </section>

      <section aria-labelledby="tactics-heading" className="flex flex-col gap-3">
        <h2 id="tactics-heading" className="text-lg font-bold">想定される攻撃段階</h2>
        <ol className="flex flex-col gap-2 text-sm">
          {scenario.tactics.map((tactic, index) => (
            <li key={tactic} className="flex gap-3">
              <span className="font-mono text-muted-foreground">{index + 1}</span>
              <span>{tactic}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="systems-heading" className="flex flex-col gap-3">
        <h2 id="systems-heading" className="text-lg font-bold">登場するシステム</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {scenario.hosts.map((host) => (
            <li key={host.id} className="rounded-md border border-border bg-card px-3 py-2">
              <span className="font-medium">{host.system}</span>
              <span className="block text-xs text-muted-foreground">{host.label}</span>
            </li>
          ))}
        </ul>
      </section>

      {doc && <ScenarioDocSections doc={doc} />}

      {registration && (
        <details className="rounded-lg border border-border bg-card p-4">
          <summary className="cursor-pointer text-sm font-medium">登録フォーマット（SC-01）を表示</summary>
          <pre className="mt-3 overflow-x-auto text-xs">{JSON.stringify(registration, null, 2)}</pre>
        </details>
      )}

      <StorageSetupNotice />
      <form
        action={createExerciseAction}
        className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
      >
        <input type="hidden" name="scenarioId" value={scenario.id} />
        <MotionNotice />
        <p className="text-sm text-muted-foreground">
          演習を作成すると、White（進行役）が開始するまでアラートは表示されません。作成後の画面に、参加者へ共有するURLが表示されます。
        </p>
        <Button type="submit" size="lg" className="self-start px-4">
          このシナリオで演習する
        </Button>
      </form>
    </main>
  )
}
