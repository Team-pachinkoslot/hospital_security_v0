'use client'

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import useSWR from 'swr'
import { controlExercise, injectExercise, performBlueAction } from '@/app/actions'
import { parseLocalRecord, readLocalRaw, subscribeLocal, updateLocal } from '@/lib/exercise/local-store'
import { runBlueAction, runControl, runInject, viewOf, type InjectInput } from '@/lib/exercise/operations'
import type {
  ActionResult,
  BlueActionInput,
  ControlCommand,
  ExerciseView,
  ViewRole,
} from '@/lib/exercise/types'

// Where an exercise lives:
// - server: on the server (Redis or process memory); shared between devices.
// - local:  in this browser's localStorage; shared between tabs of this browser.
export type ExerciseMode = 'server' | 'local'

type Source = { id: string; mode: ExerciseMode }

const SourceContext = createContext<Source | null>(null)

export function ExerciseSourceProvider({
  id,
  mode,
  children,
}: Source & { children: React.ReactNode }) {
  const value = useMemo(() => ({ id, mode }), [id, mode])
  return <SourceContext.Provider value={value}>{children}</SourceContext.Provider>
}

export function useExerciseSource(): Source {
  const source = useContext(SourceContext)
  if (!source) throw new Error('ExerciseSourceProvider is missing')
  return source
}

async function fetchExercise(url: string): Promise<ExerciseView> {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('演習の状態を取得できませんでした')
  return response.json()
}

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [active])
  return now
}

const noSubscribe = () => () => {}

// The current view of the exercise, refreshed every second.
// undefined: still loading (local mode before hydration); null: not found.
export function useExerciseView(
  role: ViewRole,
  initialView?: ExerciseView,
): { view: ExerciseView | null | undefined; refresh: () => Promise<unknown> } {
  const { id, mode } = useExerciseSource()
  const isLocal = mode === 'local'

  const swr = useSWR(isLocal ? null : `/api/exercises/${id}?role=${role}`, fetchExercise, {
    fallbackData: initialView,
    refreshInterval: 1000,
  })

  const raw = useSyncExternalStore(
    isLocal ? subscribeLocal : noSubscribe,
    () => (isLocal ? readLocalRaw(id) : null),
    () => undefined,
  )
  const now = useNow(isLocal)
  const localView = useMemo(() => {
    if (raw === undefined || raw === null) return raw
    const record = parseLocalRecord(raw)
    // Date.now() rather than `now` so an action just taken is already visible.
    return record ? viewOf(record, role, Math.max(now, Date.now())) : null
  }, [raw, now, role])

  if (isLocal) return { view: localView, refresh: async () => undefined }
  return { view: swr.data ?? initialView ?? null, refresh: () => swr.mutate() }
}

export type ExerciseCommands = {
  control: (command: ControlCommand) => Promise<ActionResult>
  blueAction: (input: BlueActionInput) => Promise<ActionResult>
  inject: (input: InjectInput) => Promise<ActionResult>
}

export function useExerciseCommands(): ExerciseCommands {
  const { id, mode } = useExerciseSource()
  return useMemo<ExerciseCommands>(() => {
    if (mode === 'server') {
      return {
        control: (command) => controlExercise(id, command),
        blueAction: (input) => performBlueAction(id, input),
        inject: (input) => injectExercise(id, input),
      }
    }
    return {
      control: async (command) => updateLocal(id, (record) => runControl(record, command, Date.now())),
      blueAction: async (input) => updateLocal(id, (record) => runBlueAction(record, input, Date.now())),
      inject: async (input) => updateLocal(id, (record) => runInject(record, input, Date.now())),
    }
  }, [id, mode])
}
