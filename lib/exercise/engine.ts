import {
  DOWNTIME_POINTS_PER_SYSTEM_MINUTE,
  RESTORE_MINUTES,
  SIM_SPEED,
  TIMELY_ACK_MINUTES,
} from './config'
import type {
  AccountView,
  AlertView,
  BlueAction,
  BlueActionInput,
  DisplayStatus,
  ExerciseRecord,
  ExerciseView,
  HostStatus,
  HostView,
  LogView,
  ScenarioDef,
  ScenarioEvent,
  ScoreItem,
  TruthEventView,
  TruthView,
} from './types'

type HostRuntime = {
  actual: HostStatus
  revealed: boolean
  isolated: boolean
  restoring: boolean
  recovered: boolean
  restoreStartedAt: number | null
  downtimeMinutes: number
}

type Step =
  | { kind: 'event'; at: number; order: number; event: ScenarioEvent }
  | { kind: 'action'; at: number; order: number; action: BlueAction }
  | { kind: 'restoreDone'; at: number; order: number; hostId: string }

const EVENT_ORDER = 0
const ACTION_ORDER = 1
const RESTORE_DONE_ORDER = 2

function createRuntime(): HostRuntime {
  return {
    actual: 'normal',
    revealed: false,
    isolated: false,
    restoring: false,
    recovered: false,
    restoreStartedAt: null,
    downtimeMinutes: 0,
  }
}

function isUnavailable(runtime: HostRuntime): boolean {
  return runtime.restoring || runtime.isolated || runtime.actual === 'encrypted'
}

function displayStatusOf(runtime: HostRuntime): DisplayStatus {
  if (runtime.restoring) return 'restoring'
  if (runtime.isolated) return 'isolated'
  if (runtime.recovered) return 'recovered'
  if (!runtime.revealed) return 'unknown'
  return runtime.actual
}

// A key identifies a containment action so scripted events can be gated by it.
export function actionKey(input: BlueActionInput): string | null {
  switch (input.type) {
    case 'isolate':
      return `isolate:${input.hostId}`
    case 'restore':
      return `restore:${input.hostId}`
    case 'disableAccount':
      return `disableAccount:${input.accountId}`
    case 'blockRemoteAccess':
      return 'blockRemoteAccess'
    case 'ack':
      return null
  }
}

export function checkAction(view: ExerciseView, input: BlueActionInput): string | null {
  if (view.status !== 'running') return '演習が実施中ではありません'

  switch (input.type) {
    case 'ack': {
      const alert = view.alerts.find((item) => item.id === input.alertId)
      if (!alert) return '対象のアラートが見つかりません'
      return alert.canAcknowledge ? null : 'このアラートは確認済みです'
    }
    case 'isolate': {
      const host = view.hosts.find((item) => item.id === input.hostId)
      if (!host) return '対象の端末が見つかりません'
      if (host.isolated) return 'この端末は既に隔離されています'
      return host.canIsolate ? null : '現在は隔離できません'
    }
    case 'restore': {
      const host = view.hosts.find((item) => item.id === input.hostId)
      if (!host) return '対象の端末が見つかりません'
      if (!host.isolated) return '復旧の前に端末を隔離してください'
      if (host.restoring) return '復旧作業中です'
      if (host.backup === 'none') return 'この端末にはバックアップがありません'
      return host.canRestore ? null : '現在は復旧できません'
    }
    case 'disableAccount': {
      const account = view.accounts.find((item) => item.id === input.accountId)
      if (!account) return '対象のアカウントが見つかりません'
      return account.canDisable ? null : '既に無効化されています'
    }
    case 'blockRemoteAccess':
      return view.remoteAccessBlocked ? 'リモート接続は既に遮断されています' : null
  }
}

function buildSteps(
  events: ScenarioEvent[],
  actions: BlueAction[],
  nowMinutes: number,
): Step[] {
  const steps: Step[] = []

  for (const event of events) {
    if (event.at <= nowMinutes) {
      steps.push({ kind: 'event', at: event.at, order: EVENT_ORDER, event })
    }
  }

  for (const action of actions) {
    if (action.at > nowMinutes) continue
    steps.push({ kind: 'action', at: action.at, order: ACTION_ORDER, action })
    const restoreDoneAt = action.at + RESTORE_MINUTES
    if (action.type === 'restore' && restoreDoneAt <= nowMinutes) {
      steps.push({
        kind: 'restoreDone',
        at: restoreDoneAt,
        order: RESTORE_DONE_ORDER,
        hostId: action.hostId,
      })
    }
  }

  return steps.sort((a, b) => a.at - b.at || a.order - b.order)
}

// Replays the scenario and Blue's actions up to `nowMinutes`. The result is a
// pure function of its inputs, so every poll sees the same state for the same time.
export function computeExerciseView(
  scenario: ScenarioDef,
  record: ExerciseRecord,
  nowMinutes: number,
  includeTruth: boolean,
): ExerciseView {
  const isRunning = record.status === 'running'
  const hostDefs = new Map(scenario.hosts.map((host) => [host.id, host] as const))
  const runtimes = new Map<string, HostRuntime>(
    scenario.hosts.map((host) => [host.id, createRuntime()] as const),
  )
  const runtimeOf = (hostId: string): HostRuntime => runtimes.get(hostId) ?? createRuntime()
  const labelOf = (hostId: string): string => hostDefs.get(hostId)?.label ?? hostId

  const eventsById = new Map(scenario.events.map((event) => [event.id, event] as const))
  const injects = [...scenario.injects, ...record.injects]
  const injectsById = new Map(injects.map((inject) => [inject.id, inject] as const))

  const disabledAccounts = new Set<string>()
  const firedEvents = new Set<string>()
  const suppressedEvents = new Set<string>()
  const acknowledged = new Set<string>()
  const log: LogView[] = []
  const scoreBook = new Map<string, { count: number; points: number }>()
  let remoteAccessBlocked = false
  let cursor = 0

  const addScore = (label: string, points: number) => {
    const entry = scoreBook.get(label) ?? { count: 0, points: 0 }
    scoreBook.set(label, { count: entry.count + 1, points: entry.points + points })
  }

  const advanceTo = (time: number) => {
    const delta = time - cursor
    if (delta <= 0) return
    for (const runtime of runtimes.values()) {
      if (isUnavailable(runtime)) runtime.downtimeMinutes += delta
    }
    cursor = time
  }

  const isBlocked = (event: ScenarioEvent): boolean => {
    const blockers = event.blockedBy ?? []
    if (blockers.length === 0) return false
    return record.actions.some((action) => {
      const key = actionKey(action)
      return key !== null && action.at <= event.at && blockers.includes(key)
    })
  }

  const applyEvent = (event: ScenarioEvent) => {
    if (isBlocked(event)) {
      suppressedEvents.add(event.id)
      addScore('攻撃段階の阻止', 5)
      return
    }
    firedEvents.add(event.id)
    if (event.damagePoints) addScore('情報流出などの被害', -event.damagePoints)
    if (!event.hostId) return

    const runtime = runtimeOf(event.hostId)
    runtime.revealed = true
    if (event.setStatus && !runtime.isolated && !runtime.restoring) {
      runtime.actual = event.setStatus
      runtime.recovered = false
    }
  }

  const applyAction = (action: BlueAction) => {
    switch (action.type) {
      case 'ack': {
        if (acknowledged.has(action.alertId)) return
        const event = eventsById.get(action.alertId)
        if (event && firedEvents.has(event.id)) {
          acknowledged.add(event.id)
          log.push({ at: action.at, label: `アラート確認: ${event.title}` })
          if (event.severity === 'high' || event.severity === 'critical') {
            addScore('アラートの確認', event.severity === 'critical' ? 10 : 5)
            if (action.at - event.at <= TIMELY_ACK_MINUTES) {
              addScore('初動の早さ（迅速な確認）', 5)
            }
          }
          return
        }
        const inject = injectsById.get(action.alertId)
        if (inject && inject.at <= action.at) {
          acknowledged.add(inject.id)
          log.push({ at: action.at, label: `連絡確認: ${inject.title}` })
        }
        return
      }
      case 'isolate': {
        const runtime = runtimeOf(action.hostId)
        if (runtime.isolated) return
        const unnecessary = runtime.actual === 'normal'
        runtime.isolated = true
        log.push({ at: action.at, label: `隔離: ${labelOf(action.hostId)}` })
        addScore(unnecessary ? '正常端末の誤隔離' : '侵害端末の隔離', unnecessary ? -10 : 15)
        return
      }
      case 'restore': {
        const runtime = runtimeOf(action.hostId)
        if (!runtime.isolated || runtime.restoring) return
        runtime.restoring = true
        runtime.restoreStartedAt = action.at
        log.push({
          at: action.at,
          label: `復旧開始: ${labelOf(action.hostId)}（${RESTORE_MINUTES}分）`,
        })
        return
      }
      case 'disableAccount': {
        if (disabledAccounts.has(action.accountId)) return
        const account = scenario.accounts.find((item) => item.id === action.accountId)
        if (!account) return
        disabledAccounts.add(account.id)
        addScore(
          account.compromised ? '侵害アカウントの無効化' : '正常アカウントの無効化',
          account.compromised ? 10 : -5,
        )
        log.push({ at: action.at, label: `アカウント無効化: ${account.label}` })
        return
      }
      case 'blockRemoteAccess': {
        if (remoteAccessBlocked) return
        remoteAccessBlocked = true
        log.push({ at: action.at, label: 'リモート接続（保守・委託先）を遮断' })
        return
      }
    }
  }

  const completeRestore = (hostId: string, at: number) => {
    const runtime = runtimeOf(hostId)
    if (!runtime.restoring) return
    runtime.restoring = false
    runtime.restoreStartedAt = null

    const host = hostDefs.get(hostId)
    if (host?.backupTainted) {
      log.push({
        at,
        label: `復旧失敗: ${labelOf(hostId)}（バックアップが汚染されていました）`,
      })
      return
    }

    const wasAffected = runtime.actual !== 'normal'
    runtime.actual = 'normal'
    runtime.isolated = false
    runtime.recovered = true
    if (wasAffected) addScore('システムの復旧', 15)
    log.push({ at, label: `復旧完了: ${labelOf(hostId)}` })
  }

  for (const step of buildSteps(scenario.events, record.actions, nowMinutes)) {
    advanceTo(step.at)
    if (step.kind === 'event') {
      applyEvent(step.event)
    } else if (step.kind === 'action') {
      applyAction(step.action)
    } else {
      completeRestore(step.hostId, step.at)
    }
  }
  advanceTo(nowMinutes)

  const downtimeTotal = [...runtimes.values()].reduce(
    (sum, runtime) => sum + runtime.downtimeMinutes,
    0,
  )
  if (downtimeTotal > 0) {
    scoreBook.set('業務停止ペナルティ（系統×分）', {
      count: Math.round(downtimeTotal),
      points: -Math.round(downtimeTotal * DOWNTIME_POINTS_PER_SYSTEM_MINUTE),
    })
  }

  const hosts: HostView[] = scenario.hosts.map((host) => {
    const runtime = runtimeOf(host.id)
    return {
      id: host.id,
      label: host.label,
      system: host.system,
      clinicalImpact: host.clinicalImpact,
      backup: host.backup,
      screenRows: host.screenRows,
      placement: host.placement,
      screen: host.screen,
      impacts: host.impacts,
      status: displayStatusOf(runtime),
      unavailable: isUnavailable(runtime),
      isolated: runtime.isolated,
      restoring: runtime.restoring,
      restoreProgress:
        runtime.restoring && runtime.restoreStartedAt !== null
          ? Math.min(1, Math.max(0, (nowMinutes - runtime.restoreStartedAt) / RESTORE_MINUTES))
          : null,
      canIsolate: isRunning && !runtime.isolated,
      canRestore:
        isRunning && runtime.isolated && !runtime.restoring && host.backup !== 'none',
    }
  })

  const accounts: AccountView[] = scenario.accounts.map((account) => {
    const disabled = disabledAccounts.has(account.id)
    return {
      id: account.id,
      label: account.label,
      disabled,
      canDisable: isRunning && !disabled,
    }
  })

  const scenarioAlerts = scenario.events
    .filter((event) => firedEvents.has(event.id))
    .map((event): AlertView => ({
      id: event.id,
      at: event.at,
      severity: event.severity,
      title: event.title,
      detail: event.detail,
      source: 'scenario',
      hostId: event.hostId ?? null,
      hostLabel: event.hostId ? labelOf(event.hostId) : null,
      acknowledged: acknowledged.has(event.id),
      canAcknowledge: isRunning && !acknowledged.has(event.id),
    }))

  const injectAlerts = injects
    .filter((inject) => inject.at <= nowMinutes)
    .map((inject): AlertView => ({
      id: inject.id,
      at: inject.at,
      severity: null,
      title: inject.title,
      detail: inject.detail,
      source: 'inject',
      hostId: null,
      hostLabel: null,
      acknowledged: acknowledged.has(inject.id),
      canAcknowledge: isRunning && !acknowledged.has(inject.id),
    }))

  const alerts = [...scenarioAlerts, ...injectAlerts].sort((a, b) => b.at - a.at)

  const scoreItems: ScoreItem[] = [...scoreBook.entries()].map(([label, entry]) => ({
    label,
    count: entry.count,
    points: entry.points,
  }))

  const truth: TruthView | null = includeTruth
    ? {
        hosts: scenario.hosts.map((host) => ({
          id: host.id,
          label: host.label,
          actual: runtimeOf(host.id).actual,
        })),
        accounts: scenario.accounts.map((account) => ({
          id: account.id,
          compromised: account.compromised,
        })),
        events: scenario.events.map((event): TruthEventView => ({
          id: event.id,
          at: event.at,
          title: event.title,
          state: firedEvents.has(event.id)
            ? 'fired'
            : suppressedEvents.has(event.id)
              ? 'suppressed'
              : 'pending',
        })),
      }
    : null

  return {
    id: record.id,
    scenarioId: scenario.id,
    scenarioName: scenario.name,
    scenarioSummary: scenario.summary,
    difficulty: scenario.difficulty,
    tactics: scenario.tactics,
    entry: scenario.entry,
    status: record.status,
    elapsedMinutes: nowMinutes,
    durationMinutes: scenario.durationMinutes,
    speed: SIM_SPEED,
    remoteAccessBlocked,
    hosts,
    accounts,
    alerts,
    log,
    score: {
      total: scoreItems.reduce((sum, item) => sum + item.points, 0),
      items: scoreItems,
    },
    injects: record.injects,
    truth,
  }
}
