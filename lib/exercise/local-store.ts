// Local mode: the exercise record is kept in this browser's localStorage and the
// rules (./operations) run in the browser. No database is needed. Tabs and
// windows of the same browser stay in sync through the "storage" event.
import { NOT_FOUND } from './operations'
import { newRecord, randomUUID } from './store'
import type { ActionResult, ExerciseRecord } from './types'

const KEY_PREFIX = 'hospital-exercise:'
const LOCAL_ID_PREFIX = 'local-'
const CHANGE_EVENT = 'hospital-exercise-change'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

type Stored = { record: ExerciseRecord; createdAt: number }

const keyOf = (id: string) => `${KEY_PREFIX}${id}`

export function isLocalExerciseId(id: string): boolean {
  return id.startsWith(LOCAL_ID_PREFIX)
}

// Raw JSON of the stored record, or null. A string keeps useSyncExternalStore stable.
export function readLocalRaw(id: string): string | null {
  try {
    return window.localStorage.getItem(keyOf(id))
  } catch {
    return null
  }
}

export function parseLocalRecord(raw: string): ExerciseRecord | null {
  try {
    return (JSON.parse(raw) as Stored).record
  } catch {
    return null
  }
}

function write(id: string, stored: Stored) {
  window.localStorage.setItem(keyOf(id), JSON.stringify(stored))
  // "storage" fires only in other tabs; tell this tab too.
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function subscribeLocal(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

// Removes exercises older than a week so localStorage does not fill up.
function pruneOld(now: number) {
  const storage = window.localStorage
  for (let i = storage.length - 1; i >= 0; i--) {
    const key = storage.key(i)
    if (!key?.startsWith(KEY_PREFIX)) continue
    try {
      const stored = JSON.parse(storage.getItem(key) ?? '') as Stored
      if (now - stored.createdAt > MAX_AGE_MS) storage.removeItem(key)
    } catch {
      storage.removeItem(key)
    }
  }
}

export function createLocalExercise(scenarioId: string): string {
  const now = Date.now()
  pruneOld(now)
  const record = newRecord(scenarioId, `${LOCAL_ID_PREFIX}${randomUUID()}`)
  write(record.id, { record, createdAt: now })
  return record.id
}

// Reads the record, applies `change`, and saves it back.
export function updateLocal(
  id: string,
  change: (record: ExerciseRecord) => ActionResult,
): ActionResult {
  const raw = readLocalRaw(id)
  if (!raw) return NOT_FOUND
  let stored: Stored
  try {
    stored = JSON.parse(raw) as Stored
  } catch {
    return NOT_FOUND
  }
  const result = change(stored.record)
  try {
    write(id, stored)
  } catch {
    return { ok: false, error: 'ブラウザに演習データを保存できませんでした' }
  }
  return result
}
