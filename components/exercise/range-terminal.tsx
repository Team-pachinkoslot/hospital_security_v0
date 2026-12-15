'use client'

import { useEffect, useRef, useState } from 'react'
import { issueRangeToken } from '@/app/actions'
import type { ExerciseView } from '@/lib/exercise/types'

type Entry = { id: number; kind: 'input' | 'stdout' | 'stderr' | 'info'; text: string }

const MAX_ENTRIES = 300

// Scenario state sent along with each command so the sandbox's logs match
// what has happened in the exercise so far.
function contextOf(view: ExerciseView) {
  return {
    now: view.elapsedMinutes,
    hosts: view.hosts.map((host) => ({ id: host.id, label: host.label })),
    events: view.alerts
      .filter((alert) => alert.source === 'scenario' && alert.hostId && alert.severity)
      .map((alert) => ({
        at: alert.at,
        hostId: alert.hostId,
        severity: alert.severity,
        title: alert.title,
        detail: alert.detail,
      })),
  }
}

// Investigation terminal backed by the range gateway (range-gateway/).
// Commands run in an isolated container; only allowlisted commands are accepted.
export function RangeTerminal({ view, gatewayUrl }: { view: ExerciseView; gatewayUrl: string }) {
  const [entries, setEntries] = useState<Entry[]>([
    { id: 0, kind: 'info', text: '調査用ターミナル（演習用の隔離環境）。help で使えるコマンドを表示します。' },
  ])
  const [line, setLine] = useState('')
  const [busy, setBusy] = useState(false)
  const history = useRef<string[]>([])
  const historyIndex = useRef(-1)
  const nextId = useRef(1)
  const token = useRef<{ value: string; expiresAt: number } | null>(null)
  const outputRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight })
  }, [entries])

  const append = (...items: Omit<Entry, 'id'>[]) =>
    setEntries((current) =>
      [...current, ...items.map((item) => ({ ...item, id: nextId.current++ }))].slice(-MAX_ENTRIES),
    )

  async function getToken(): Promise<string> {
    if (token.current && token.current.expiresAt - Date.now() > 60_000) return token.current.value
    const result = await issueRangeToken(view.id, view.scenarioId)
    if (!result.ok) throw new Error(result.error)
    token.current = { value: result.token, expiresAt: result.expiresAt }
    return result.token
  }

  async function run(command: string) {
    append({ kind: 'input', text: command })
    if (command === 'clear') {
      setEntries([])
      return
    }
    setBusy(true)
    try {
      const response = await fetch(`${gatewayUrl}/v1/exec`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, context: contextOf(view) }),
      })
      if (response.status === 401) token.current = null
      const body = (await response.json()) as {
        ok: boolean
        error?: string
        stdout?: string
        stderr?: string
        truncated?: boolean
      }
      if (!body.ok) {
        append({ kind: 'stderr', text: body.error ?? 'コマンドを実行できませんでした' })
        return
      }
      if (body.stdout) append({ kind: 'stdout', text: body.stdout.replace(/\n$/, '') })
      if (body.stderr) append({ kind: 'stderr', text: body.stderr.replace(/\n$/, '') })
      if (body.truncated) append({ kind: 'info', text: '（出力が長いため途中で省略しました。head や grep で絞り込んでください）' })
    } catch (error) {
      append({
        kind: 'stderr',
        text: error instanceof TypeError ? '演習用サーバーに接続できません' : (error as Error).message,
      })
    } finally {
      setBusy(false)
    }
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const command = line.trim()
    if (!command || busy) return
    history.current = [command, ...history.current.filter((item) => item !== command)].slice(0, 50)
    historyIndex.current = -1
    setLine('')
    void run(command)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    const next = historyIndex.current + (event.key === 'ArrowUp' ? 1 : -1)
    if (next < -1 || next >= history.current.length) return
    historyIndex.current = next
    setLine(next === -1 ? '' : history.current[next])
  }

  return (
    <section aria-labelledby="terminal-heading" className="flex flex-col gap-3 rounded-xl bg-monitor p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="terminal-heading" className="text-lg font-bold text-monitor-fg">調査用ターミナル</h2>
        <p className="text-xs text-monitor-muted">
          隔離された演習用の環境です。入力したコマンドは記録されます。
        </p>
      </div>
      <div
        ref={outputRef}
        role="log"
        aria-live="polite"
        className="h-72 overflow-y-auto rounded-md bg-black/40 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-monitor-fg"
      >
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={
              entry.kind === 'input'
                ? 'text-emerald-300'
                : entry.kind === 'stderr'
                  ? 'text-red-300'
                  : entry.kind === 'info'
                    ? 'text-monitor-muted'
                    : undefined
            }
          >
            {entry.kind === 'input' ? `analyst$ ${entry.text}` : entry.text}
          </div>
        ))}
        {busy && <div className="text-monitor-muted">実行中…</div>}
      </div>
      <form onSubmit={submit} className="flex items-center gap-2 font-mono text-sm">
        <label htmlFor="terminal-input" className="text-emerald-300">
          analyst$
        </label>
        <input
          id="terminal-input"
          value={line}
          onChange={(event) => setLine(event.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
          maxLength={300}
          placeholder="例: grep -i fail /var/log/range/*.log"
          className="min-w-0 flex-1 rounded-md border border-white/15 bg-black/30 px-2 py-1.5 text-monitor-fg outline-none placeholder:text-monitor-muted focus-visible:border-emerald-300"
        />
      </form>
    </section>
  )
}
