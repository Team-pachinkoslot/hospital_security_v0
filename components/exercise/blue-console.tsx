'use client'

import { useState, useTransition } from 'react'
import { AccessControls } from '@/components/exercise/access-controls'
import { ActionLog } from '@/components/exercise/action-log'
import { AlertFeed } from '@/components/exercise/alert-feed'
import { ConfirmDialog, type ConfirmRequest } from '@/components/exercise/confirm-dialog'
import { ImpactPanel } from '@/components/exercise/impact-panel'
import { MonitorTile } from '@/components/exercise/monitor-tile'
import { RangeTerminal } from '@/components/exercise/range-terminal'
import { WaitingPanel } from '@/components/exercise/waiting-panel'
import { MotionNotice } from '@/components/hospital/motion-notice'
import { HospitalMap, MapLegend, MapTable, toMapHosts } from '@/components/hospital/hospital-map'
import { RESTORE_MINUTES } from '@/lib/exercise/config'
import { useExerciseCommands, useExerciseView } from '@/components/exercise/exercise-source'
import type { BlueActionInput, ExerciseView } from '@/lib/exercise/types'

export function BlueConsole({
  initialView,
  rangeUrl,
}: {
  initialView?: ExerciseView
  // Range gateway URL; the investigation terminal is shown only when set.
  rangeUrl?: string
}) {
  const { view, refresh } = useExerciseView('public', initialView)
  return view ? <BlueConsoleBody view={view} refresh={refresh} rangeUrl={rangeUrl} /> : null
}

function BlueConsoleBody({
  view,
  refresh,
  rangeUrl,
}: {
  view: ExerciseView
  refresh: () => Promise<unknown>
  rangeUrl?: string
}) {
  const commands = useExerciseCommands()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [selectedHostId, setSelectedHostId] = useState<string | null>(null)
  const [hoverHostId, setHoverHostId] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null)
  const highlightId = hoverHostId ?? selectedHostId

  const runAction = (input: BlueActionInput) => {
    startTransition(async () => {
      setError(null)
      const result = await commands.blueAction(input)
      if (!result.ok) setError(result.error)
      setConfirm(null)
      await refresh()
    })
  }

  const hostById = (hostId: string) => view.hosts.find((host) => host.id === hostId)

  const askIsolate = (hostId: string) => {
    const host = hostById(hostId)
    if (!host) return
    setSelectedHostId(hostId)
    setConfirm({
      input: { type: 'isolate', hostId },
      title: `${host.label}をネットワークから隔離しますか`,
      message: '隔離すると攻撃の広がりを止められますが、この端末を使う業務は復旧まで止まります。',
      confirmLabel: '隔離する',
      targetHostIds: [hostId],
      impacts: host.unavailable ? [] : host.impacts,
      note: host.unavailable ? 'この端末は既に利用できない状態です。' : undefined,
    })
  }

  const askRestore = (hostId: string) => {
    const host = hostById(hostId)
    if (!host) return
    setSelectedHostId(hostId)
    setConfirm({
      input: { type: 'restore', hostId },
      title: `${host.label}をバックアップから復旧しますか`,
      message: `復元には約${RESTORE_MINUTES}分（シミュレーション時間）かかります。その間、次の業務は引き続き利用できません。`,
      confirmLabel: '復旧を開始する',
      targetHostIds: [hostId],
      impacts: host.impacts,
      note:
        host.backup === 'online'
          ? 'オンラインバックアップは、攻撃の影響を受けている可能性があります。'
          : 'オフラインバックアップから復元します。',
    })
  }

  const askDisableAccount = (accountId: string) => {
    const account = view.accounts.find((item) => item.id === accountId)
    if (!account) return
    setConfirm({
      input: { type: 'disableAccount', accountId },
      title: `${account.label}を無効化しますか`,
      message: 'このアカウントでのログオンができなくなります。正しく使っている職員や保守作業にも影響します。',
      confirmLabel: '無効化する',
      targetHostIds: [],
      impacts: [],
    })
  }

  const askBlockRemote = () => {
    const remoteHosts = view.hosts.filter((host) => host.impacts.includes('remote'))
    setConfirm({
      input: { type: 'blockRemoteAccess' },
      title: '保守VPN・委託先からのリモート接続を遮断しますか',
      message: '院外からの接続口を閉じます。保守事業者・委託事業者の作業は再開まで行えません。',
      confirmLabel: '遮断する',
      targetHostIds: remoteHosts.map((host) => host.id),
      impacts: ['remote'],
    })
  }

  if (view.status === 'ready') {
    return (
      <div className="flex flex-col gap-4">
        <MotionNotice />
        <WaitingPanel exerciseId={view.id} />
      </div>
    )
  }

  const mapHosts = toMapHosts(view.hosts)

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="map-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="map-heading" className="text-lg font-bold">院内マップ</h2>
            <p className="text-xs text-muted-foreground">検知できた情報だけを表示しています</p>
          </div>
          <HospitalMap
            hosts={mapHosts}
            highlightId={highlightId}
            remoteBlocked={view.remoteAccessBlocked}
            onSelectHost={(id) => setSelectedHostId((current) => (current === id ? null : id))}
            label="院内マップ。各フロアのシステムと状態"
          />
          <MapLegend />
          <MapTable hosts={mapHosts} caption="院内マップの各システムの状態" />
        </section>

        <section aria-labelledby="alerts-heading" className="flex min-h-0 flex-col gap-3">
          <h2 id="alerts-heading" className="text-lg font-bold">アラート</h2>
          <div className="max-h-[38rem] overflow-y-auto pr-1">
            <AlertFeed
              alerts={view.alerts}
              disabled={isPending}
              highlightedHostId={highlightId}
              onAcknowledge={(alertId) => runAction({ type: 'ack', alertId })}
              onHighlight={setHoverHostId}
            />
          </div>
        </section>
      </div>

      <section aria-labelledby="monitor-heading" className="flex flex-col gap-3 rounded-xl bg-monitor p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="monitor-heading" className="text-lg font-bold text-monitor-fg">セントラルモニタ（端末の状態と隔離・復旧）</h2>
          <p className="text-xs text-monitor-muted">推移グラフは演習用の模擬値です</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {view.hosts.map((host) => (
            <MonitorTile
              key={host.id}
              host={host}
              elapsedMinutes={view.elapsedMinutes}
              highlighted={highlightId === host.id}
              disabled={isPending || view.status !== 'running'}
              onSelect={(id) => setSelectedHostId((current) => (current === id ? null : id))}
              onIsolate={askIsolate}
              onRestore={askRestore}
            />
          ))}
        </ul>
      </section>

      {rangeUrl && <RangeTerminal view={view} gatewayUrl={rangeUrl} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <AccessControls
          accounts={view.accounts}
          remoteAccessBlocked={view.remoteAccessBlocked}
          disabled={isPending || view.status !== 'running'}
          onDisableAccount={askDisableAccount}
          onBlockRemoteAccess={askBlockRemote}
        />
        <ImpactPanel hosts={view.hosts} />
        <ActionLog entries={view.log} />
      </div>

      <ConfirmDialog
        request={confirm}
        hosts={view.hosts}
        remoteBlocked={view.remoteAccessBlocked}
        pending={isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={runAction}
      />
    </div>
  )
}
