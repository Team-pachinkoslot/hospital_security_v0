'use client'

import { useState } from 'react'
import {
  ConnectionError,
  EncryptedLockScreen,
  NormalScreen,
  PaperSlip,
  RenamedFileList,
} from '@/components/hospital/business-screens'
import { StateLamp } from '@/components/hospital/state-lamp'
import { useExerciseView } from '@/components/exercise/exercise-source'
import type { ExerciseView, HostView, ScreenKind } from '@/lib/exercise/types'
import { themeOf, visualInfo, visualStateOf, type VisualState } from '@/lib/exercise/visual'
import { cn } from '@/lib/utils'

type Tab = { key: string; screen: ScreenKind; label: string; host: HostView | undefined }

const baseTabs: { screen: ScreenKind; label: string }[] = [
  { screen: 'ehr', label: '電子カルテ' },
  { screen: 'billing', label: '医事会計' },
  { screen: 'reservation', label: '予約' },
  { screen: 'pacs', label: 'PACS' },
]
const extraScreens: ScreenKind[] = ['files', 'meal', 'reception']

function buildTabs(hosts: HostView[]): Tab[] {
  const tabs: Tab[] = baseTabs.map((tab) => ({
    key: tab.screen,
    ...tab,
    host: hosts.find((host) => host.screen === tab.screen),
  }))
  for (const host of hosts) {
    if (extraScreens.includes(host.screen)) {
      tabs.push({ key: host.id, screen: host.screen, label: host.system, host })
    }
  }
  return tabs
}

type Resolved = { state: VisualState; kind: 'normal' | 'encrypted' | 'isolated' | 'restoring' | 'auth' }

function resolveTab(tab: Tab, authHost: HostView | undefined): Resolved {
  const host = tab.host
  if (host?.restoring) return { state: 'recovering', kind: 'restoring' }
  if (host?.isolated) return { state: 'isolated', kind: 'isolated' }
  if (host?.status === 'encrypted') return { state: 'down', kind: 'encrypted' }
  if (authHost?.unavailable) return { state: 'down', kind: 'auth' }
  return { state: host ? visualStateOf(host.status) : 'ok', kind: 'normal' }
}

export function HospitalBoard({ initialView }: { initialView?: ExerciseView }) {
  const { view } = useExerciseView('public', initialView)
  return view ? <HospitalBoardBody view={view} /> : null
}

function HospitalBoardBody({ view }: { view: ExerciseView }) {
  const tabs = buildTabs(view.hosts)
  const [activeKey, setActiveKey] = useState(tabs[0].key)
  const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0]
  const authHost = view.hosts.find((host) => host.screen === 'auth')
  const resolved = resolveTab(active, authHost)
  const bcp = themeOf(view) === 'bcp'
  const availableCount = view.hosts.filter((host) => !host.unavailable).length

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex flex-col gap-4">
        {bcp && (
          <section aria-labelledby="bcp-heading" className="hp-drop flex flex-col gap-3 rounded-lg border-2 border-dashed border-paper-ink/40 bg-paper p-4 text-paper-ink">
            <h2 id="bcp-heading" className="text-base font-bold">
              BCP発動：電子カルテが使えないため、紙の伝票で運用しています
            </h2>
            <p className="text-sm text-pretty">
              電子での入力はできません。受付・オーダー・記録は紙の様式に記入し、復旧後に電子カルテへ転記します。
            </p>
            <PaperSlip />
          </section>
        )}

        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-hp-primary px-4 py-2 text-white">
            <p className="text-sm font-bold">院内業務システム（演習用）</p>
            <p className="text-xs opacity-90">利用者：外来看護師（架空）</p>
          </div>
          <p className="bg-hp-warn/15 px-4 py-1 text-xs font-bold text-hp-warn-ink">
            演習用ダミーデータ：実在の患者・実在のシステムではありません
          </p>
          <div role="tablist" aria-label="業務システムの切り替え" className="flex gap-1 overflow-x-auto border-b border-border px-2">
            {tabs.map((tab) => {
              const state = resolveTab(tab, authHost).state
              const selected = tab.key === active.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  id={`tab-${tab.key}`}
                  aria-selected={selected}
                  aria-controls="business-panel"
                  onClick={() => setActiveKey(tab.key)}
                  className={cn(
                    'flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
                    selected ? 'border-hp-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  <StateLamp state={state} size={10} />
                  {tab.label}
                  {state !== 'ok' && state !== 'recovered' && (
                    <span className="text-xs" style={{ color: visualInfo[state].ink }}>
                      {visualInfo[state].label}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <div id="business-panel" role="tabpanel" aria-labelledby={`tab-${active.key}`} className="p-4">
            {!active.host && resolved.kind === 'normal' && (
              <p className="mb-3 text-xs text-muted-foreground">このシナリオでは攻撃の対象外のシステムです。</p>
            )}
            {resolved.kind === 'normal' && <NormalScreen screen={active.screen} inputDisabled={bcp} />}
            {resolved.kind === 'auth' && <ConnectionError reason="auth" />}
            {resolved.kind === 'isolated' && <ConnectionError reason="isolated" />}
            {resolved.kind === 'restoring' && (
              <ConnectionError reason="restoring" progress={active.host?.restoreProgress} />
            )}
            {resolved.kind === 'encrypted' &&
              (active.screen === 'files' ? <RenamedFileList key={active.key} /> : <EncryptedLockScreen key={active.key} />)}
          </div>
        </div>
      </div>

      <aside aria-labelledby="systems-heading" className="flex flex-col gap-3 self-start rounded-lg border border-border bg-card p-4">
        <div>
          <h2 id="systems-heading" className="text-base font-bold">システム稼働状況</h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            稼働中 <span className="font-mono font-medium text-foreground">{availableCount}</span> / {view.hosts.length}
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {view.hosts.map((host) => {
            const state = visualStateOf(host.status)
            return (
              <li key={host.id} className="flex items-center gap-2 text-sm">
                <StateLamp state={state} size={12} />
                <span className="flex-1">{host.system}</span>
                <span className="text-xs" style={{ color: visualInfo[state].ink }}>
                  {host.unavailable ? '利用不可' : '稼働中'}
                </span>
              </li>
            )
          })}
        </ul>
      </aside>
    </div>
  )
}
