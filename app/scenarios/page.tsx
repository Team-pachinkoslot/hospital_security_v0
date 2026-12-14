import { StorageSetupNotice } from '@/components/scenarios/storage-setup-notice'
import { ScenarioCard } from '@/components/scenarios/scenario-card'
import { CommonScenarioInfo } from '@/components/scenarios/scenario-doc-sections'
import { newExerciseMode } from '@/lib/exercise/persistence'
import { listScenarios } from '@/lib/scenarios'

// Rendered per request so the storage check reflects the current environment.
export const dynamic = 'force-dynamic'

export default function ScenariosPage() {
  const scenarios = listScenarios()
  const mode = newExerciseMode()

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 md:px-6">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="text-sm font-medium text-success">防御訓練モード</p>
        <h1 className="text-3xl font-bold tracking-tight text-balance">シナリオを選んで演習を開始</h1>
        <p className="text-pretty text-muted-foreground">
          攻撃の進行は演習用のシナリオが自動で再現します。参加者は、アラートの確認、端末の隔離、アカウントの無効化、復旧を通して、診療への影響を抑える初動を訓練します。
        </p>
        <p className="rounded-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
          演習環境は隔離された模擬環境です。実在のシステム・実在の患者データは使用しません。
        </p>
      </header>
      <StorageSetupNotice />
      <ul className="grid gap-4 md:grid-cols-2">
        {scenarios.map((scenario) => (
          <li key={scenario.id}>
            <ScenarioCard scenario={scenario} mode={mode} />
          </li>
        ))}
      </ul>
      <CommonScenarioInfo />
    </main>
  )
}
