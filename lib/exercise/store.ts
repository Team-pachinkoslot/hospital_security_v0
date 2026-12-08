import { randomUUID } from 'node:crypto'
import { SIM_SPEED } from './config'
import type { ControlCommand, ExerciseRecord } from './types'

// Records live on globalThis so they survive dev-server module reloads.
// This is process memory only: see the README-level note in the final summary
// about moving this to PostgreSQL before real use.
const globalForExercises = globalThis as typeof globalThis & {
  exerciseRecords?: Map<string, ExerciseRecord>
}
const records = (globalForExercises.exerciseRecords ??= new Map<string, ExerciseRecord>())

export function createRecord(scenarioId: string): ExerciseRecord {
  const record: ExerciseRecord = {
    id: randomUUID(),
    scenarioId,
    status: 'ready',
    elapsedRealMs: 0,
    runStartedAt: null,
    actions: [],
    injects: [],
  }
  records.set(record.id, record)
  return record
}

export function findRecord(id: string): ExerciseRecord | undefined {
  return records.get(id)
}

export function simulatedMinutesAt(record: ExerciseRecord, nowMs: number): number {
  const runningMs =
    record.status === 'running' && record.runStartedAt !== null
      ? nowMs - record.runStartedAt
      : 0
  return ((record.elapsedRealMs + runningMs) / 60_000) * SIM_SPEED
}

function freezeClock(record: ExerciseRecord, nowMs: number) {
  if (record.runStartedAt !== null) {
    record.elapsedRealMs += nowMs - record.runStartedAt
  }
  record.runStartedAt = null
}

// Ends the exercise automatically once the scenario duration has elapsed.
export function settleRecord(record: ExerciseRecord, durationMinutes: number, nowMs: number) {
  if (record.status !== 'running') return
  if (simulatedMinutesAt(record, nowMs) < durationMinutes) return
  freezeClock(record, nowMs)
  record.elapsedRealMs = (durationMinutes / SIM_SPEED) * 60_000
  record.status = 'finished'
}

// Returns an error message when the command is not allowed in the current state.
export function transitionRecord(
  record: ExerciseRecord,
  command: ControlCommand,
  nowMs: number,
): string | null {
  switch (command) {
    case 'start':
      if (record.status !== 'ready') return '演習は既に開始されています'
      record.status = 'running'
      record.runStartedAt = nowMs
      return null
    case 'pause':
      if (record.status !== 'running') return '実施中の演習のみ一時停止できます'
      freezeClock(record, nowMs)
      record.status = 'paused'
      return null
    case 'resume':
      if (record.status !== 'paused') return '一時停止中の演習のみ再開できます'
      record.status = 'running'
      record.runStartedAt = nowMs
      return null
    case 'finish':
      if (record.status !== 'running' && record.status !== 'paused') {
        return '演習は既に終了しています'
      }
      freezeClock(record, nowMs)
      record.status = 'finished'
      return null
    case 'reset':
      record.status = 'ready'
      record.elapsedRealMs = 0
      record.runStartedAt = null
      record.actions = []
      record.injects = []
      return null
  }
}
