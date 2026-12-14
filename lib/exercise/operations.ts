// Exercise rules that work on a record in memory. No storage and no server-only
// imports, so the same code runs on the server (shared mode) and in the browser
// (local mode, when no database is configured).
import { getScenario } from '@/lib/scenarios'
import { checkAction, computeExerciseView } from './engine'
import { randomUUID, settleRecord, simulatedMinutesAt, transitionRecord } from './store'
import type {
  ActionResult,
  BlueActionInput,
  ControlCommand,
  ExerciseRecord,
  ExerciseView,
  ScenarioDef,
  ViewRole,
} from './types'

export const NOT_FOUND: ActionResult = { ok: false, error: '演習が見つかりません' }

export type InjectInput = { title: string; detail: string }

type Settled = { scenario: ScenarioDef; nowMinutes: number }

function roundToTenth(minutes: number): number {
  return Math.round(minutes * 10) / 10
}

// Applies the automatic end of the exercise and returns the current sim time.
function settle(record: ExerciseRecord, nowMs: number): Settled | null {
  const scenario = getScenario(record.scenarioId)
  if (!scenario) return null
  settleRecord(record, scenario.durationMinutes, nowMs)
  const nowMinutes = roundToTenth(
    Math.min(simulatedMinutesAt(record, nowMs), scenario.durationMinutes),
  )
  return { scenario, nowMinutes }
}

export function viewOf(record: ExerciseRecord, role: ViewRole, nowMs: number): ExerciseView | null {
  const settled = settle(record, nowMs)
  if (!settled) return null
  return computeExerciseView(settled.scenario, record, settled.nowMinutes, role === 'white')
}

export function runControl(
  record: ExerciseRecord,
  command: ControlCommand,
  nowMs: number,
): ActionResult {
  if (!settle(record, nowMs)) return NOT_FOUND
  const error = transitionRecord(record, command, nowMs)
  return error ? { ok: false, error } : { ok: true }
}

export function runBlueAction(
  record: ExerciseRecord,
  input: BlueActionInput,
  nowMs: number,
): ActionResult {
  const settled = settle(record, nowMs)
  if (!settled) return NOT_FOUND
  const view = computeExerciseView(settled.scenario, record, settled.nowMinutes, false)
  const error = checkAction(view, input)
  if (error) return { ok: false, error }
  record.actions.push({ ...input, at: settled.nowMinutes })
  return { ok: true }
}

export function runInject(record: ExerciseRecord, input: InjectInput, nowMs: number): ActionResult {
  const settled = settle(record, nowMs)
  if (!settled) return NOT_FOUND
  if (record.status === 'finished') {
    return { ok: false, error: '終了した演習にはインジェクトを投入できません' }
  }
  record.injects.push({
    id: randomUUID(),
    at: settled.nowMinutes,
    title: input.title,
    detail: input.detail,
  })
  return { ok: true }
}
