'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useExerciseSource } from '@/components/exercise/exercise-source'
import { buttonVariants } from '@/components/ui/button'

const roles = [
  {
    segment: 'blue',
    name: 'Blue（防御チーム）',
    who: '参加者',
    does: 'アラートを確認し、端末の隔離・アカウントの無効化・復旧を行います。',
  },
  {
    segment: 'control',
    name: 'White（進行役）',
    who: '講師・ファシリテーター',
    does: '演習の開始・一時停止・終了と、電話や報告要求などのインジェクト投入を行います。',
  },
  {
    segment: 'hospital',
    name: '病院の業務画面',
    who: '大型モニタ・見学者',
    does: '電子カルテ等の業務が止まっていく様子を表示します。操作はできません。',
  },
  {
    segment: 'scoreboard',
    name: '採点',
    who: '全員（振り返り）',
    does: 'Blueの検知・封じ込め・復旧の得点を表示します。',
  },
] as const

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      disabled={!text}
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      className={buttonVariants({ variant: 'outline', size: 'sm' })}
    >
      {copied ? 'コピーしました' : 'URLをコピー'}
    </button>
  )
}

export function WaitingPanel({ exerciseId }: { exerciseId: string }) {
  const { mode } = useExerciseSource()
  const local = mode === 'local'
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const urlOf = (segment: string) => `${origin}/exercises/${exerciseId}/${segment}`

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-card p-6">
        <h2 className="text-lg font-bold">演習の開始を待っています</h2>
        <p className="text-sm text-pretty text-muted-foreground">
          White（進行役）が「演習を開始」を押すと、この画面にアラートと端末の状態が表示されます。画面は自動で更新されるので、このまま開いておいてください。
        </p>
        <p className="text-sm text-pretty text-muted-foreground">
          {local
            ? '進行役も自分で務める場合は、White進行画面を別のタブで開いて開始してください。'
            : '進行役も自分で務める場合は、White進行画面を別のタブ・端末で開いて開始してください。'}
        </p>
        <Link
          href={`/exercises/${exerciseId}/control`}
          className={buttonVariants({ size: 'lg', className: 'self-start px-4' })}
        >
          White進行画面を開く
        </Link>
      </section>

      <section aria-labelledby="share-heading" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="share-heading" className="text-lg font-bold">{local ? '役割ごとの画面' : '役割と参加用URL'}</h2>
          <p className="text-sm text-pretty text-muted-foreground">
            {local
              ? 'この演習はこのブラウザに保存されています。役割ごとの画面は、このブラウザの別タブ・別ウィンドウで開いてください。画面同士は自動で同期します（別の端末では開けません）。'
              : '役割ごとに別の端末で開けます。URLを参加者に共有してください。'}
          </p>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          {roles.map((role) => (
            <li key={role.segment} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold">{role.name}</span>
                <span className="text-xs text-muted-foreground">{role.who}</span>
              </div>
              <p className="text-sm text-pretty text-muted-foreground">{role.does}</p>
              {local ? (
                <a
                  href={`/exercises/${exerciseId}/${role.segment}`}
                  target="_blank"
                  rel="noopener"
                  className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-auto self-start' })}
                >
                  別タブで開く
                </a>
              ) : (
              <div className="mt-auto flex items-center gap-2">
                <input
                  readOnly
                  value={urlOf(role.segment)}
                  aria-label={`${role.name}のURL`}
                  onFocus={(event) => event.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1 font-mono text-xs"
                />
                <CopyButton text={origin ? urlOf(role.segment) : ''} />
              </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
