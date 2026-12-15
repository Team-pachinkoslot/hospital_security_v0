'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { storageMissing } from '@/lib/exercise/persistence'
import { applyBlueAction, applyControl, applyInject, createExercise } from '@/lib/exercise/service'
import type { ActionResult, BlueActionInput, ControlCommand } from '@/lib/exercise/types'
import { rangeConfig, signRangeToken } from '@/lib/range/token'
import { getScenario } from '@/lib/scenarios'

const exerciseIdSchema = z.uuid()
const identifierSchema = z.string().min(1).max(64)

const controlCommandSchema = z.enum(['start', 'pause', 'resume', 'finish', 'reset'])

const blueActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ack'), alertId: identifierSchema }),
  z.object({ type: z.literal('isolate'), hostId: identifierSchema }),
  z.object({ type: z.literal('restore'), hostId: identifierSchema }),
  z.object({ type: z.literal('disableAccount'), accountId: identifierSchema }),
  z.object({ type: z.literal('blockRemoteAccess') }),
])

const injectSchema = z.object({
  title: z.string().trim().min(1).max(80),
  detail: z.string().trim().min(1).max(400),
})

const invalidInput: ActionResult = { ok: false, error: '入力内容が正しくありません' }

export async function createExerciseAction(formData: FormData): Promise<void> {
  const scenarioId = identifierSchema.parse(formData.get('scenarioId'))
  if (!getScenario(scenarioId)) {
    throw new Error('シナリオが見つかりません')
  }
  if (storageMissing()) {
    // Without shared storage exercises are created in the browser instead
    // (local mode); a server-side record would be lost. Send back to the list.
    redirect('/scenarios')
  }
  const record = await createExercise(scenarioId)
  redirect(`/exercises/${record.id}/blue`)
}

export async function controlExercise(
  exerciseId: string,
  command: ControlCommand,
): Promise<ActionResult> {
  const id = exerciseIdSchema.safeParse(exerciseId)
  const parsedCommand = controlCommandSchema.safeParse(command)
  if (!id.success || !parsedCommand.success) return invalidInput
  return applyControl(id.data, parsedCommand.data)
}

export async function performBlueAction(
  exerciseId: string,
  input: BlueActionInput,
): Promise<ActionResult> {
  const id = exerciseIdSchema.safeParse(exerciseId)
  const action = blueActionSchema.safeParse(input)
  if (!id.success || !action.success) return invalidInput
  return applyBlueAction(id.data, action.data)
}

export async function injectExercise(
  exerciseId: string,
  input: { title: string; detail: string },
): Promise<ActionResult> {
  const id = exerciseIdSchema.safeParse(exerciseId)
  const parsed = injectSchema.safeParse(input)
  if (!id.success || !parsed.success) return invalidInput
  return applyInject(id.data, parsed.data)
}

const rangeExerciseIdSchema = z
  .string()
  .regex(/^(local-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)

export type RangeTokenResult =
  | { ok: true; token: string; expiresAt: number }
  | { ok: false; error: string }

// Issues a short-lived token for the investigation terminal (range gateway).
export async function issueRangeToken(
  exerciseId: string,
  scenarioId: string,
): Promise<RangeTokenResult> {
  const config = rangeConfig()
  if (!config) return { ok: false, error: '調査用ターミナルは設定されていません' }
  const id = rangeExerciseIdSchema.safeParse(exerciseId)
  if (!id.success || !getScenario(scenarioId)) return { ok: false, error: '入力内容が正しくありません' }
  const { token, expiresAt } = signRangeToken(config.secret, id.data, scenarioId)
  return { ok: true, token, expiresAt }
}
