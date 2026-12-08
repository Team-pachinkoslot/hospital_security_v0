import type { Department, ExternalLink, Floor, ImpactKey } from '@/lib/exercise/types'

// The hospital is fictitious. Do not replace it with a real hospital name (visual req. 2.4).
export const HOSPITAL = {
  name: 'ひかり台総合病院',
  tag: '架空の病院',
  beds: 320,
} as const

export const departmentInfo: Record<Department, { label: string; color: string }> = {
  outpatient: { label: '外来・受付', color: 'var(--hp-dept-outpatient)' },
  emergency: { label: '救急', color: 'var(--hp-dept-emergency)' },
  ward: { label: '病棟', color: 'var(--hp-dept-ward)' },
  lab: { label: '検査・放射線', color: 'var(--hp-dept-lab)' },
  admin: { label: '医事・管理・医療情報部', color: 'var(--hp-dept-admin)' },
}

export const SLOT_COUNT = 5

// Departments per floor, as slot ranges [from, to).
export const floorPlan: { floor: Floor; departments: { dept: Department; from: number; to: number }[] }[] = [
  { floor: 4, departments: [{ dept: 'ward', from: 0, to: 5 }] },
  { floor: 3, departments: [{ dept: 'lab', from: 0, to: 5 }] },
  { floor: 2, departments: [{ dept: 'admin', from: 0, to: 5 }] },
  {
    floor: 1,
    departments: [
      { dept: 'outpatient', from: 0, to: 3 },
      { dept: 'emergency', from: 3, to: 5 },
    ],
  },
]

// Systems drawn on the map for context even when a scenario does not use them.
export const ambientSystems: { id: string; system: string; floor: Floor; slot: number }[] = [
  { id: 'ambient-pacs', system: 'PACS', floor: 3, slot: 1 },
  { id: 'ambient-modality', system: '検査装置', floor: 3, slot: 3 },
  { id: 'ambient-er', system: '救急受付', floor: 1, slot: 3 },
]

export const externalLinkInfo: Record<ExternalLink, { label: string; sub: string; floor: Floor }> = {
  vpn: { label: '保守VPN', sub: '保守事業者', floor: 3 },
  vendor: { label: '委託事業者', sub: '給食・保守', floor: 2 },
  internet: { label: 'インターネット', sub: 'メール・Web', floor: 1 },
}

// Links that the "block remote access" action cuts.
export const remoteLinks: ExternalLink[] = ['vpn', 'vendor']

export const impactInfo: Record<ImpactKey, { label: string; ok: string; stopped: string }> = {
  reception: { label: '外来受付', ok: '受付中', stopped: '紙の受付票で対応' },
  emergency: { label: '救急受入', ok: '受入可', stopped: '受入制限中' },
  results: { label: '検査結果参照', ok: '参照可', stopped: '参照不可' },
  records: { label: '診療記録', ok: '入力可', stopped: '参照・入力不可' },
  billing: { label: '会計', ok: '通常', stopped: '手作業で対応' },
  documents: { label: '文書・共有資料', ok: '参照可', stopped: '参照不可' },
  meal: { label: '給食手配', ok: '通常', stopped: '手作業で対応' },
  remote: { label: '保守・委託先接続', ok: '接続可', stopped: '停止' },
}

// The four items the hospital operations board always shows (VX-12).
export const boardImpacts: ImpactKey[] = ['reception', 'emergency', 'results', 'billing']

// A stable, receipt-number style exercise number derived from the exercise id.
export function exerciseNumber(id: string): string {
  const hex = id.replace(/[^0-9a-f]/gi, '').slice(0, 6) || '0'
  return String(parseInt(hex, 16) % 10000).padStart(4, '0')
}
