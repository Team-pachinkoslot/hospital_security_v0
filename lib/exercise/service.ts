// Shared (server) mode: exercise records live in server storage so that every
// device sees the same exercise. See ./persistence for where they are kept.
import { NOT_FOUND, runBlueAction, runControl, runInject, viewOf, type InjectInput } from './operations'
import { readRecord, saveNewRecord, updateRecord } from './persistence'
import { newRecord } from './store'
import type {
  ActionResult,
  BlueActionInput,
  ControlCommand,
  ExerciseRecord,
  ExerciseView,
  ViewRole,
} from './types'

// Runs `change` against the stored record and saves the result atomically.
async function mutate(
  id: string,
  change: (record: ExerciseRecord) => ActionResult,
): Promise<ActionResult> {
  const outcome = await updateRecord(id, change)
  return outcome.found ? outcome.result : NOT_FOUND
}

export async function createExercise(scenarioId: string): Promise<ExerciseRecord> {
  const record = newRecord(scenarioId)
  await saveNewRecord(record)
  return record
}

export async function loadExerciseView(
  id: string,
  role: ViewRole,
  nowMs: number = Date.now(),
): Promise<ExerciseView | null> {
  const record = await readRecord(id)
  return record ? viewOf(record, role, nowMs) : null
}

export function applyControl(
  id: string,
  command: ControlCommand,
  nowMs: number = Date.now(),
): Promise<ActionResult> {
  return mutate(id, (record) => runControl(record, command, nowMs))
}

export function applyBlueAction(
  id: string,
  input: BlueActionInput,
  nowMs: number = Date.now(),
): Promise<ActionResult> {
  return mutate(id, (record) => runBlueAction(record, input, nowMs))
}

export function applyInject(
  id: string,
  input: InjectInput,
  nowMs: number = Date.now(),
): Promise<ActionResult> {
  return mutate(id, (record) => runInject(record, input, nowMs))
}
