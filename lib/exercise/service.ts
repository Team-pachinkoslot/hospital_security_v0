import { randomUUID } from 'node:crypto'
import { getScenario } from '@/lib/scenarios'
import { checkAction, computeExerciseView } from './engine'
import {
  findRecord,
  settleRecord,
  simulatedMinutesAt,
  transitionRecord,
} from './store'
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

type LoadedExercise = {
  record: ExerciseRecord
  scenario: ScenarioDef
  nowMinutes: number
}

function loadExercise(id: string, nowMs: number): LoadedExercise | null {
  const record = findRecord(id)
  if (!record) return null
  const scenario = getScenario(record.scenarioId)
  if (!scenario) return null
  settleRecord(record, scenario.durationMinutes, nowMs)
  const nowMinutes = roundToTenth(
    Math.min(simulatedMinutesAt(record, nowMs), scenario.durationMinutes),
  )
  return { record, scenario, nowMinutes }
}

export function loadExerciseView(
  id: string,
  role: ViewRole,
  nowMs: number = Date.now(),
): ExerciseView | null {
  const loaded = loadExercise(id, nowMs)
  if (!loaded) return null
  return computeExerciseView(
    loaded.scenario,
    loaded.record,
    loaded.nowMinutes,
    role === 'white',
  )
}

export function applyControl(
  id: string,
  command: ControlCommand,
  nowMs: number = Date.now(),
): ActionResult {
  const loaded = loadExercise(id, nowMs)
  if (!loaded) return NOT_FOUND
  const error = transitionRecord(loaded.record, command, nowMs)
  return error ? { ok: false, error } : { ok: true }
}

export function applyBlueAction(
  id: string,
  input: BlueActionInput,
  nowMs: number = Date.now(),
): ActionResult {
  const loaded = loadExercise(id, nowMs)
  if (!loaded) return NOT_FOUND

  const view = computeExerciseView(loaded.scenario, loaded.record, loaded.nowMinutes, false)
  const error = checkAction(view, input)
  if (error) return { ok: false, error }

  loaded.record.actions.push({ ...input, at: loaded.nowMinutes })
  return { ok: true }
}

export function applyInject(
  id: string,
  input: { title: string; detail: string },
  nowMs: number = Date.now(),
): ActionResult {
  const loaded = loadExercise(id, nowMs)
  if (!loaded) return NOT_FOUND
  if (loaded.record.status === 'finished') {
    return { ok: false, error: '終了した演習にはインジェクトを投入できません' }
  }
  loaded.record.injects.push({
    id: randomUUID(),
    at: loaded.nowMinutes,
    title: input.title,
    detail: input.detail,
  })
  return { ok: true }
}
