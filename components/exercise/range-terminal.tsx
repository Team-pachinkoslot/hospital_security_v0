'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { ExerciseView } from '@/lib/exercise/types'

type Entry = { id: number; kind: 'input' | 'stdout' | 'stderr' | 'info'; text: string }
type Session = { session: string; expiresAt: number }

// The session from an invite code is kept per exercise in this browser, so
// reloading or opening another tab does not ask for the code again.
const sessionKey = (exerciseId: string) => `hospital-range-session:${exerciseId}`

function loadSession(exerciseId: string): Session | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(sessionKey(exerciseId)) ?? 'null') as Session | null
    return saved && saved.expiresAt > Date.now() + 30_000 ? saved : null
  } catch {
    return null
  }
}

function saveSession(exerciseId: string, session: Session | null) {
  try {
    if (session) window.localStorage.setItem(sessionKey(exerciseId), JSON.stringify(session))
    else window.localStorage.removeItem(sessionKey(exerciseId))
  } catch {
    // Storage unavailable: the code will be asked again next time.
  }
}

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
// Unlocked with an invite code; commands run in an isolated Linux container and
// only allowlisted commands are accepted.
export function RangeTerminal({ view, gatewayUrl }: { view: ExerciseView; gatewayUrl: string }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => setSession(loadSession(view.id)), [view.id])

  const end = () => {
    saveSession(view.id, null)
    setSession(null)
  }

  return (
    <section aria-labelledby="terminal-heading" className="flex flex-col gap-3 rounded-xl bg-monitor p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="terminal-heading" className="text-lg font-bold text-monitor-fg">調査用ターミナル</h2>
        <p className="text-xs text-monitor-muted">
          隔離された演習用のLinux環境です。入力したコマンドは記録されます。
        </p>
      </div>
      {session === undefined ? null : session ? (
        <TerminalBody view={view} gatewayUrl={gatewayUrl} session={session.session} onSessionEnded={end} />
      ) : (
        <InviteForm
          view={view}
          gatewayUrl={gatewayUrl}
          onJoined={(joined) => {
            saveSession(view.id, joined)
            setSession(joined)
          }}
        />
      )}
    </section>
  )
}

function InviteForm({
  view,
  gatewayUrl,
  onJoined,
}: {
  view: ExerciseView
  gatewayUrl: string
  onJoined: (session: Session) => void
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy || !code.trim()) return
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`${gatewayUrl}/v1/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, exerciseId: view.id, scenarioId: view.scenarioId }),
      })
      const body = (await response.json()) as { ok: boolean; error?: string; session?: string; expiresAt?: number }
      if (body.ok && body.session && body.expiresAt) onJoined({ session: body.session, expiresAt: body.expiresAt })
      else setError(body.error ?? '招待コードを確認できませんでした')
    } catch {
      setError('演習用サーバーに接続できません。講師に演習用サーバーが起動しているか確認してください')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-md bg-black/30 p-4 text-sm text-monitor-fg">
      <p className="text-pretty">
        ターミナルを使うには、講師から配られた<span className="font-bold">招待コード</span>を入力してください。
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="invite-code" className="sr-only">
          招待コード
        </label>
        <input
          id="invite-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          placeholder="ABCD-EFGH-JKLM"
          className="w-56 rounded-md border border-white/15 bg-black/30 px-2 py-1.5 font-mono tracking-widest uppercase text-monitor-fg outline-none placeholder:text-monitor-muted focus-visible:border-emerald-300"
        />
        <Button type="submit" disabled={busy || !code.trim()}>
          {busy ? '確認中…' : 'ターミナルを使う'}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
    </form>
  )
}

function TerminalBody({
  view,
  gatewayUrl,
  session,
  onSessionEnded,
}: {
  view: ExerciseView
  gatewayUrl: string
  session: string
  onSessionEnded: () => void
}) {
  const [entries, setEntries] = useState<Entry[]>([
    { id: 0, kind: 'info', text: '調査用ターミナル（演習用の隔離環境）。help で使えるコマンドを表示します。' },
  ])
  const [line, setLine] = useState('')
  const [busy, setBusy] = useState(false)
  const history = useRef<string[]>([])
  const historyIndex = useRef(-1)
  const nextId = useRef(1)
  const outputRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight })
  }, [entries])

  const append = (...items: Omit<Entry, 'id'>[]) =>
    setEntries((current) =>
      [...current, ...items.map((item) => ({ ...item, id: nextId.current++ }))].slice(-MAX_ENTRIES),
    )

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
        headers: { Authorization: `Bearer ${session}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, context: contextOf(view) }),
      })
      const body = (await response.json()) as {
        ok: boolean
        reason?: string
        error?: string
        stdout?: string
        stderr?: string
        truncated?: boolean
      }
      if (body.reason === 'session') {
        // Expired or revoked invite: ask for a code again.
        onSessionEnded()
        return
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
    <>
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
    </>
  )
}
