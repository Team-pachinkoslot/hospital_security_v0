import { HostStatusBadge } from '@/components/exercise/status-badge'
import { formatSimClock } from '@/lib/exercise/format'
import type { ExerciseView, HostStatus, TruthEventView } from '@/lib/exercise/types'

const actualLabel: Record<HostStatus, string> = {
  normal: '正常',
  suspicious: '不審な動き',
  compromised: '侵害',
  encrypted: '暗号化（模擬）',
}

const eventStateLabel: Record<TruthEventView['state'], string> = {
  pending: '未発生',
  fired: '発生',
  suppressed: '阻止により発生せず',
}

export function GroundTruthPanel({ view }: { view: ExerciseView }) {
  const truth = view.truth
  if (!truth) return null

  return (
    <section aria-labelledby="truth-heading" className="flex flex-col gap-4 rounded-lg border border-warning/40 bg-card p-5">
      <div>
        <h2 id="truth-heading" className="text-lg font-bold">真の状態（White のみ）</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Blue の画面には表示されない実際の状態です。採点と進行の判断に使用してください。
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">端末の真の状態と Blue に見えている状態</caption>
            <thead className="bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">端末</th>
                <th scope="col" className="px-3 py-2 font-medium">真の状態</th>
                <th scope="col" className="px-3 py-2 font-medium">Blue の表示</th>
              </tr>
            </thead>
            <tbody>
              {truth.hosts.map((host) => {
                const current = view.hosts.find((item) => item.id === host.id)
                return (
                  <tr key={host.id} className="border-t border-border">
                    <th scope="row" className="px-3 py-2 text-left font-medium">{host.label}</th>
                    <td className="px-3 py-2">{actualLabel[host.actual]}</td>
                    <td className="px-3 py-2">
                      {current ? <HostStatusBadge status={current.status} /> : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">アカウントの侵害状況と無効化状況</caption>
              <thead className="bg-muted text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">アカウント</th>
                  <th scope="col" className="px-3 py-2 font-medium">侵害</th>
                  <th scope="col" className="px-3 py-2 font-medium">無効化</th>
                </tr>
              </thead>
              <tbody>
                {view.accounts.map((account) => {
                  const truthAccount = truth.accounts.find((item) => item.id === account.id)
                  return (
                    <tr key={account.id} className="border-t border-border">
                      <th scope="row" className="px-3 py-2 text-left font-medium">{account.label}</th>
                      <td className="px-3 py-2">{truthAccount?.compromised ? 'あり' : 'なし'}</td>
                      <td className="px-3 py-2">{account.disabled ? '済' : '未'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="text-sm font-semibold">シナリオの事象</h3>
            <ol className="mt-2 flex flex-col gap-1.5 text-sm">
              {truth.events.map((event) => (
                <li key={event.id} className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    T+{formatSimClock(event.at)}
                  </span>
                  <span className="text-pretty">{event.title}</span>
                  <span className="text-xs text-muted-foreground">（{eventStateLabel[event.state]}）</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
