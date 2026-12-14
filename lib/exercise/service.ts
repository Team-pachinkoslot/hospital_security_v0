import { randomUUID } from 'node:crypto'
import { getScenario } from '@/lib/scenarios'
import { checkAction, computeExerciseView } from './engine'
import { readRecord, saveNewRecord, updateRecord } from './persistence'
import { newRecord, settleRecord, simulatedMinutesAt, transitionRecord } from './store'
import type {
  ActionResult,
  BlueActionInput,
  ControlCommand,
  ExerciseRecord,
  ExerciseView,
  ScenarioDef,
  ViewRole,
} from './types'

const NOT_FOUND: ActionResult = { ok: false, error: '演習が見つかりません' }

function roundToTenth(minutes: number): number {
  return Math.round(minutes * 10) / 10
}

type Settled = {
  scenario: ScenarioDef
  nowMinutes: number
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

// Runs `change` against the stored record and saves the result atomically.
async function mutate(
  id: string,
  nowMs: number,
  change: (record: ExerciseRecord, settled: Settled) => ActionResult,
): Promise<ActionResult> {
  const outcome = await updateRecord(id, (record) => {
    const settled = settle(record, nowMs)
    return settled ? change(record, settled) : NOT_FOUND
  })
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
  if (!record) return null
  const settled = settle(record, nowMs)
  if (!settled) return null
  return computeExerciseView(settled.scenario, record, settled.nowMinutes, role === 'white')
}

export function applyControl(
  id: string,
  command: ControlCommand,
  nowMs: number = Date.now(),
): Promise<ActionResult> {
  return mutate(id, nowMs, (record) => {
    const error = transitionRecord(record, command, nowMs)
    return error ? { ok: false, error } : { ok: true }
  })
}

export function applyBlueAction(
  id: string,
  input: BlueActionInput,
  nowMs: number = Date.now(),
): Promise<ActionResult> {
  return mutate(id, nowMs, (record, { scenario, nowMinutes }) => {
    const view = computeExerciseView(scenario, record, nowMinutes, false)
    const error = checkAction(view, input)
    if (error) return { ok: false, error }
    record.actions.push({ ...input, at: nowMinutes })
    return { ok: true }
  })
}

export function applyInject(
  id: string,
  input: { title: string; detail: string },
  nowMs: number = Date.now(),
): Promise<ActionResult> {
  return mutate(id, nowMs, (record, { nowMinutes }) => {
    if (record.status === 'finished') {
      return { ok: false, error: '終了した演習にはインジェクトを投入できません' }
    }
    record.injects.push({
      id: randomUUID(),
      at: nowMinutes,
      title: input.title,
      detail: input.detail,
    })
    return { ok: true }
  })
}
