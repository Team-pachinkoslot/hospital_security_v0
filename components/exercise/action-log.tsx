import { formatSimClock } from '@/lib/exercise/format'
import type { LogView } from '@/lib/exercise/types'

export function ActionLog({ entries }: { entries: LogView[] }) {
  return (
    <section aria-labelledby="log-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <h2 id="log-heading" className="text-lg font-bold">操作ログ</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">まだ操作はありません。</p>
      ) : (
        <ol className="flex max-h-64 flex-col overflow-y-auto">
          {[...entries].reverse().map((entry, index) => (
            <li key={`${entry.at}-${index}`} className="flex gap-3 border-b border-border py-2 text-sm last:border-b-0">
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                T+{formatSimClock(entry.at)}
              </span>
              <span className="text-pretty">{entry.label}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
