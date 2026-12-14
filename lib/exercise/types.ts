export type Severity = 'low' | 'medium' | 'high' | 'critical'
export type HostStatus = 'normal' | 'suspicious' | 'compromised' | 'encrypted'
export type DisplayStatus =
  | 'unknown'
  | 'normal'
  | 'suspicious'
  | 'compromised'
  | 'encrypted'
  | 'isolated'
  | 'restoring'
  | 'recovered'
export type BackupKind = 'offline' | 'online' | 'none'
export type ExerciseStatus = 'ready' | 'running' | 'paused' | 'finished'
export type ControlCommand = 'start' | 'pause' | 'resume' | 'finish' | 'reset'
export type ViewRole = 'public' | 'white'
export type ActionResult = { ok: true } | { ok: false; error: string }

// Hospital map placement (visual requirements 6.3). Departments decide the
// department colour; floor and slot decide where the host is drawn.
export type Department = 'outpatient' | 'emergency' | 'ward' | 'lab' | 'admin'
export type Floor = 1 | 2 | 3 | 4
export type ExternalLink = 'vpn' | 'vendor' | 'internet'
export type HostPlacement = {
  department: Department
  floor: Floor
  slot: number
}

// Which mock business screen represents this host on the hospital page.
export type ScreenKind =
  | 'ehr'
  | 'billing'
  | 'reservation'
  | 'pacs'
  | 'files'
  | 'auth'
  | 'network'
  | 'meal'
  | 'reception'

// Hospital operations affected while the host is unavailable.
export type ImpactKey =
  | 'reception'
  | 'emergency'
  | 'results'
  | 'records'
  | 'billing'
  | 'documents'
  | 'meal'
  | 'remote'

export type HostDef = {
  id: string
  label: string
  system: string
  clinicalImpact: string
  backup: BackupKind
  backupTainted?: boolean
  screenRows: string[]
  placement: HostPlacement
  screen: ScreenKind
  impacts: ImpactKey[]
}

export type AccountDef = {
  id: string
  label: string
  compromised: boolean
}

export type ScenarioEvent = {
  id: string
  at: number
  severity: Severity
  title: string
  detail: string
  hostId?: string
  setStatus?: HostStatus
  blockedBy?: string[]
  // Points deducted when the event happens, for damage that stops no system
  // (e.g. a data leak), so ignoring it is not free.
  damagePoints?: number
}

export type Inject = {
  id: string
  at: number
  title: string
  detail: string
}

export type ScenarioDef = {
  id: string
  name: string
  summary: string
  difficulty: '初級' | '中級' | '上級'
  durationMinutes: number
  tactics: string[]
  entry: ExternalLink
  hosts: HostDef[]
  accounts: AccountDef[]
  events: ScenarioEvent[]
  injects: Inject[]
}

export type BlueActionInput =
  | { type: 'ack'; alertId: string }
  | { type: 'isolate'; hostId: string }
  | { type: 'restore'; hostId: string }
  | { type: 'disableAccount'; accountId: string }
  | { type: 'blockRemoteAccess' }

export type BlueAction = BlueActionInput & { at: number }

export type ExerciseRecord = {
  id: string
  scenarioId: string
  status: ExerciseStatus
  elapsedRealMs: number
  runStartedAt: number | null
  actions: BlueAction[]
  injects: Inject[]
}

export type HostView = {
  id: string
  label: string
  system: string
  clinicalImpact: string
  backup: BackupKind
  screenRows: string[]
  placement: HostPlacement
  screen: ScreenKind
  impacts: ImpactKey[]
  status: DisplayStatus
  unavailable: boolean
  isolated: boolean
  restoring: boolean
  // 0..1 while restoring, otherwise null.
  restoreProgress: number | null
  canIsolate: boolean
  canRestore: boolean
}

export type AccountView = {
  id: string
  label: string
  disabled: boolean
  canDisable: boolean
}

export type AlertView = {
  id: string
  at: number
  severity: Severity | null
  title: string
  detail: string
  source: 'scenario' | 'inject'
  hostId: string | null
  hostLabel: string | null
  acknowledged: boolean
  canAcknowledge: boolean
}

export type LogView = {
  at: number
  label: string
}

export type ScoreItem = {
  label: string
  count: number
  points: number
}

export type TruthHostView = {
  id: string
  label: string
  actual: HostStatus
}

export type TruthEventView = {
  id: string
  at: number
  title: string
  state: 'pending' | 'fired' | 'suppressed'
}

export type TruthView = {
  hosts: TruthHostView[]
  accounts: { id: string; compromised: boolean }[]
  events: TruthEventView[]
}

export type ExerciseView = {
  id: string
  scenarioId: string
  scenarioName: string
  scenarioSummary: string
  difficulty: ScenarioDef['difficulty']
  tactics: string[]
  entry: ExternalLink
  status: ExerciseStatus
  elapsedMinutes: number
  durationMinutes: number
  speed: number
  remoteAccessBlocked: boolean
  hosts: HostView[]
  accounts: AccountView[]
  alerts: AlertView[]
  log: LogView[]
  score: { total: number; items: ScoreItem[] }
  injects: Inject[]
  truth: TruthView | null
}
