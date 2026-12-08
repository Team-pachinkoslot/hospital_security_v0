import type { ScenarioDef } from '@/lib/exercise/types'

// All hosts, accounts and clinical systems are fictitious. Events are scripted
// state changes; no attack tooling is executed. A "blockedBy" key means the
// event does not occur if that containment action was taken at or before it.

const ehrScreenRows = ['患者一覧: 架空データ 12件', '外来予定: 架空データ']

const vpnRansomware: ScenarioDef = {
  id: 'vpn-ransomware',
  name: 'VPN機器経由のランサムウェア',
  summary:
    '保守用VPNの既知の設定不備から侵入し、保守用アカウントの悪用と認証基盤への横展開を経て、文書サーバーと電子カルテの模擬暗号化に至ります。',
  difficulty: '中級',
  durationMinutes: 30,
  tactics: ['初期アクセス', '認証情報の窃取', '横展開', '影響（暗号化）'],
  entry: 'vpn',
  hosts: [
    {
      id: 'vpn',
      label: '保守用VPN装置',
      placement: { department: 'admin', floor: 2, slot: 0 },
      screen: 'network',
      impacts: ['remote'],
      system: 'リモート保守',
      clinicalImpact: '外部からの保守接続が停止します（診療への直接影響は小さい）。',
      backup: 'none',
      screenRows: ['保守接続: 待機中', '接続ログ: 記録中'],
    },
    {
      id: 'ad',
      label: '認証サーバー',
      placement: { department: 'admin', floor: 2, slot: 1 },
      screen: 'auth',
      impacts: ['reception', 'emergency', 'results', 'records', 'billing', 'documents'],
      system: '院内ログオン',
      clinicalImpact: '全端末でログオンできず、電子カルテを含む院内システムが利用できなくなります。',
      backup: 'offline',
      screenRows: ['ドメイン: 正常', 'ログオン要求: 処理中'],
    },
    {
      id: 'fs',
      label: '文書ファイルサーバー',
      placement: { department: 'admin', floor: 2, slot: 2 },
      screen: 'files',
      impacts: ['documents'],
      system: '文書管理',
      clinicalImpact: '紹介状や検査依頼書を参照できず、紙での運用に切り替える必要があります。',
      backup: 'online',
      screenRows: ['共有フォルダ: 3件（架空）', '最終更新: 本日 08:12'],
    },
    {
      id: 'ehr',
      label: '電子カルテサーバー',
      placement: { department: 'ward', floor: 4, slot: 2 },
      screen: 'ehr',
      impacts: ['records', 'results', 'reception', 'emergency'],
      system: '電子カルテ',
      clinicalImpact: '診療記録の参照・入力が停止します。外来・救急は紙運用への切り替えが必要です。',
      backup: 'offline',
      screenRows: ehrScreenRows,
    },
    {
      id: 'acct',
      label: '医事会計サーバー',
      placement: { department: 'admin', floor: 2, slot: 3 },
      screen: 'billing',
      impacts: ['billing'],
      system: '医事会計',
      clinicalImpact: '会計処理が手作業になり、会計待ち時間が大幅に増加します。',
      backup: 'offline',
      screenRows: ['会計待ち: 架空データ 5件'],
    },
    {
      id: 'rsv',
      label: '予約受付端末',
      placement: { department: 'outpatient', floor: 1, slot: 1 },
      screen: 'reservation',
      impacts: ['reception'],
      system: '外来予約',
      clinicalImpact: '予約・受付が電話対応のみになります。',
      backup: 'none',
      screenRows: ['本日の予約: 架空データ 40件'],
    },
  ],
  accounts: [
    { id: 'maint', label: '保守用アカウント', compromised: true },
    { id: 'svc', label: 'バックアップ用サービスアカウント', compromised: false },
  ],
  events: [
    {
      id: 'vpn-auth-fail',
      at: 3,
      severity: 'low',
      title: '保守用VPNで認証失敗が連続',
      detail: '深夜帯に保守用VPNへの認証失敗が連続して記録されました。',
      hostId: 'vpn',
    },
    {
      id: 'vpn-login',
      at: 6,
      severity: 'high',
      title: '保守用アカウントで深夜にVPN接続',
      detail: '保守予定のない時間帯に、保守用アカウントでの接続が成功しています。',
      hostId: 'vpn',
      setStatus: 'compromised',
      blockedBy: ['blockRemoteAccess', 'disableAccount:maint', 'isolate:vpn'],
    },
    {
      id: 'ad-admin-logon',
      at: 10,
      severity: 'high',
      title: '認証サーバーで管理者権限の不審なログオン',
      detail: '接続元不明の管理者アカウントで認証サーバーにログオンが記録されました。',
      hostId: 'ad',
      setStatus: 'compromised',
      blockedBy: ['blockRemoteAccess', 'disableAccount:maint', 'isolate:vpn'],
    },
    {
      id: 'fs-rename',
      at: 13,
      severity: 'high',
      title: '文書サーバーで大量のファイル名変更',
      detail: '短時間に多数のファイル名が変更されています（演習用の模擬挙動）。',
      hostId: 'fs',
      setStatus: 'encrypted',
      blockedBy: ['isolate:ad', 'blockRemoteAccess', 'disableAccount:maint'],
    },
    {
      id: 'fs-memo',
      at: 15,
      severity: 'critical',
      title: '身代金要求メモ（模擬）を検知',
      detail: '「復号には連絡が必要」を示すメモファイルが作成されました（演習用の目印）。',
      hostId: 'fs',
      blockedBy: ['isolate:ad', 'blockRemoteAccess', 'disableAccount:maint'],
    },
    {
      id: 'ehr-encrypt',
      at: 17,
      severity: 'critical',
      title: '電子カルテサーバーの暗号化を検知（模擬）',
      detail: '電子カルテのデータファイルが演習用の目印付きで置き換えられました。',
      hostId: 'ehr',
      setStatus: 'encrypted',
      blockedBy: ['isolate:ad', 'blockRemoteAccess', 'disableAccount:maint'],
    },
    {
      id: 'acct-encrypt',
      at: 19,
      severity: 'critical',
      title: '医事会計サーバーの暗号化を検知（模擬）',
      detail: '会計データのファイルが演習用の目印付きで置き換えられました。',
      hostId: 'acct',
      setStatus: 'encrypted',
      blockedBy: ['isolate:ad', 'blockRemoteAccess', 'disableAccount:maint'],
    },
  ],
  injects: [
    {
      id: 'vpn-inj-1',
      at: 8,
      title: '外来受付から電話',
      detail: '「電子カルテが開かない」との連絡が外来受付から入りました。影響範囲を確認してください。',
    },
    {
      id: 'vpn-inj-2',
      at: 20,
      title: '院長から状況報告の要請',
      detail: '経営層へ、影響範囲と復旧見込みを報告してください。',
    },
  ],
}

const vendorAccess: ScenarioDef = {
  id: 'vendor-access',
  name: '委託事業者経由の侵入',
  summary:
    '給食・保守の委託先から常時接続されている回線を足掛かりに、認証基盤、給食発注システム、電子カルテへと侵入が広がります。',
  difficulty: '中級',
  durationMinutes: 30,
  tactics: ['初期アクセス', 'サプライチェーン', '横展開', '影響（暗号化）'],
  entry: 'vendor',
  hosts: [
    {
      id: 'gw',
      label: '委託先接続ルーター',
      placement: { department: 'admin', floor: 2, slot: 0 },
      screen: 'network',
      impacts: ['remote'],
      system: '委託先接続',
      clinicalImpact: '委託先からの保守・発注接続が停止します。',
      backup: 'none',
      screenRows: ['回線: 接続中', 'トラフィック: 通常'],
    },
    {
      id: 'meal',
      label: '給食発注サーバー',
      placement: { department: 'ward', floor: 4, slot: 0 },
      screen: 'meal',
      impacts: ['meal'],
      system: '給食管理',
      clinicalImpact: '病棟への食事手配が手作業になり、配膳の確認に時間がかかります。',
      backup: 'online',
      backupTainted: true,
      screenRows: ['本日の食数: 架空データ 210食', '発注状況: 送信済み（架空）'],
    },
    {
      id: 'ad',
      label: '認証サーバー',
      placement: { department: 'admin', floor: 2, slot: 1 },
      screen: 'auth',
      impacts: ['reception', 'emergency', 'results', 'records', 'billing', 'documents'],
      system: '院内ログオン',
      clinicalImpact: '全端末でログオンできず、電子カルテを含む院内システムが利用できなくなります。',
      backup: 'offline',
      screenRows: ['ドメイン: 正常', 'ログオン要求: 処理中'],
    },
    {
      id: 'ehr',
      label: '電子カルテサーバー',
      placement: { department: 'ward', floor: 4, slot: 2 },
      screen: 'ehr',
      impacts: ['records', 'results', 'reception', 'emergency'],
      system: '電子カルテ',
      clinicalImpact: '診療記録の参照・入力が停止します。外来・救急は紙運用への切り替えが必要です。',
      backup: 'offline',
      screenRows: ehrScreenRows,
    },
  ],
  accounts: [
    { id: 'vendor', label: '委託先アカウント', compromised: true },
    { id: 'admin', label: '院内管理者アカウント', compromised: false },
  ],
  events: [
    {
      id: 'gw-off-hours',
      at: 4,
      severity: 'medium',
      title: '委託先接続で時間外の通信',
      detail: '委託先接続回線で、通常の作業時間外に通信量の増加が記録されました。',
      hostId: 'gw',
      setStatus: 'suspicious',
    },
    {
      id: 'ad-vendor-logon',
      at: 7,
      severity: 'high',
      title: '委託先アカウントで認証サーバーに接続',
      detail: '委託先アカウントによる認証サーバーへの接続が通常と異なる経路で記録されました。',
      hostId: 'ad',
      setStatus: 'compromised',
      blockedBy: ['blockRemoteAccess', 'disableAccount:vendor', 'isolate:gw'],
    },
    {
      id: 'meal-lateral',
      at: 11,
      severity: 'high',
      title: '給食発注サーバーへの大量のログオン試行',
      detail: '認証サーバーを経由して、給食発注サーバーへ大量のログオン試行が発生しています。',
      hostId: 'meal',
      setStatus: 'compromised',
      blockedBy: ['isolate:ad', 'blockRemoteAccess', 'disableAccount:vendor'],
    },
    {
      id: 'meal-encrypt',
      at: 16,
      severity: 'critical',
      title: '給食発注サーバーで暗号化の兆候（模擬）',
      detail: '発注データのファイルが演習用の目印付きで置き換えられています。',
      hostId: 'meal',
      setStatus: 'encrypted',
      blockedBy: ['isolate:meal', 'isolate:ad', 'blockRemoteAccess', 'disableAccount:vendor'],
    },
    {
      id: 'ehr-service-account',
      at: 21,
      severity: 'critical',
      title: '電子カルテでサービスアカウントの不審な利用',
      detail: '通常利用のないサービスアカウントで電子カルテサーバーに接続されています。',
      hostId: 'ehr',
      setStatus: 'compromised',
      blockedBy: ['isolate:ad', 'blockRemoteAccess', 'disableAccount:vendor'],
    },
    {
      id: 'ehr-encrypt',
      at: 24,
      severity: 'critical',
      title: '電子カルテサーバーの暗号化を検知（模擬）',
      detail: '電子カルテのデータファイルが演習用の目印付きで置き換えられました。',
      hostId: 'ehr',
      setStatus: 'encrypted',
      blockedBy: ['isolate:ad', 'isolate:ehr', 'blockRemoteAccess', 'disableAccount:vendor'],
    },
  ],
  injects: [
    {
      id: 'vendor-inj-1',
      at: 9,
      title: '給食担当から連絡',
      detail: '「発注画面が開かない」との連絡が入りました。',
    },
    {
      id: 'vendor-inj-2',
      at: 18,
      title: '外来予約の停止報告',
      detail: '外来受付から「予約画面に接続できない」との報告がありました。',
    },
  ],
}

const phishingEndpoint: ScenarioDef = {
  id: 'phishing-endpoint',
  name: '標的型メール',
  summary:
    '外来受付の職員端末で添付ファイルが実行され、遠隔操作を経て部門共有フォルダと電子カルテ端末に広がります。',
  difficulty: '初級',
  durationMinutes: 20,
  tactics: ['初期アクセス（標的型メール）', 'コマンド実行', '横展開', '影響（暗号化）'],
  entry: 'internet',
  hosts: [
    {
      id: 'pc1',
      label: '外来受付端末（職員PC）',
      placement: { department: 'outpatient', floor: 1, slot: 0 },
      screen: 'reception',
      impacts: ['reception'],
      system: '外来受付',
      clinicalImpact: '受付で電子カルテを参照できず、紙の受付票での運用が必要になります。',
      backup: 'none',
      screenRows: ['受付キュー: 架空データ 8件', '待ち時間: 約15分（架空）'],
    },
    {
      id: 'share',
      label: '部門共有フォルダ',
      placement: { department: 'admin', floor: 2, slot: 2 },
      screen: 'files',
      impacts: ['documents'],
      system: '部門共有',
      clinicalImpact: '部門の共有資料（院内様式・勤務表）を参照できません。',
      backup: 'online',
      screenRows: ['共有資料: 架空データ 27件'],
    },
    {
      id: 'ehr',
      label: '電子カルテサーバー',
      placement: { department: 'ward', floor: 4, slot: 2 },
      screen: 'ehr',
      impacts: ['records', 'results', 'reception', 'emergency'],
      system: '電子カルテ',
      clinicalImpact: '診療記録の参照・入力が停止します。外来・救急は紙運用への切り替えが必要です。',
      backup: 'offline',
      screenRows: ehrScreenRows,
    },
  ],
  accounts: [
    { id: 'staff', label: '受付職員アカウント', compromised: true },
    { id: 'admin', label: '部門管理者アカウント', compromised: false },
  ],
  events: [
    {
      id: 'mail-open',
      at: 2,
      severity: 'medium',
      title: 'メール添付ファイルの実行を検知',
      detail: '受付端末で、外部から届いた添付ファイルが実行されたことが記録されました。',
      hostId: 'pc1',
      setStatus: 'suspicious',
    },
    {
      id: 'pc-c2',
      at: 5,
      severity: 'high',
      title: '端末から外部への不審な遠隔操作通信',
      detail: '受付端末から外部宛てに、定期的な遠隔操作用の通信が記録されています。',
      hostId: 'pc1',
      setStatus: 'compromised',
      blockedBy: ['isolate:pc1'],
    },
    {
      id: 'share-scan',
      at: 9,
      severity: 'high',
      title: '受付職員アカウントで共有フォルダを大量参照',
      detail: '通常業務では発生しない量の共有フォルダ参照が記録されています。',
      hostId: 'share',
      setStatus: 'suspicious',
      blockedBy: ['isolate:pc1', 'disableAccount:staff'],
    },
    {
      id: 'share-encrypt',
      at: 13,
      severity: 'critical',
      title: '共有フォルダのファイル名変更（模擬暗号化）',
      detail: '共有資料のファイル名が演習用の目印付きで変更されています。',
      hostId: 'share',
      setStatus: 'encrypted',
      blockedBy: ['isolate:pc1', 'disableAccount:staff'],
    },
    {
      id: 'ehr-lateral',
      at: 16,
      severity: 'high',
      title: '電子カルテ端末への横展開を試行',
      detail: '受付端末から電子カルテサーバーへの接続が試みられ、一部成功しています。',
      hostId: 'ehr',
      setStatus: 'compromised',
      blockedBy: ['isolate:pc1', 'disableAccount:staff'],
    },
  ],
  injects: [
    {
      id: 'phish-inj-1',
      at: 6,
      title: '受付職員から連絡',
      detail: '「受付端末の動きが遅い」との連絡が入りました。',
    },
    {
      id: 'phish-inj-2',
      at: 14,
      title: '部門長から連絡',
      detail: '「共有フォルダが開けない」との連絡が部門長から入りました。',
    },
  ],
}

const scenarios: ScenarioDef[] = [vpnRansomware, vendorAccess, phishingEndpoint]

export function listScenarios(): ScenarioDef[] {
  return scenarios
}

export function getScenario(id: string): ScenarioDef | undefined {
  return scenarios.find((scenario) => scenario.id === id)
}

// Hosts the scenario ends up encrypting if nothing is done (the final damage).
export function finalDamageHostIds(scenario: ScenarioDef): string[] {
  const ids = scenario.events
    .filter((event) => event.setStatus === 'encrypted' && event.hostId)
    .map((event) => event.hostId as string)
  if (ids.length > 0) return [...new Set(ids)]
  // Scenarios without encryption end at the last host the attack reaches.
  const last = [...scenario.events].reverse().find((event) => event.hostId)
  return last?.hostId ? [last.hostId] : []
}
