import type { ExerciseRecord } from './types'

// Where exercise records are kept.
//
// On Vercel each request can hit a different serverless instance, so records
// held only in process memory disappear between requests (the exercise then
// shows as "not found"). When Redis (Upstash / Vercel KV) credentials are set,
// records are stored there and shared by every instance and every device.
// Without them we fall back to process memory, which is fine for `next dev`.

const RECORD_TTL_SECONDS = 60 * 60 * 24 * 7
const MAX_UPDATE_ATTEMPTS = 8

type Stored = { record: ExerciseRecord; version: number }

interface RecordBackend {
  get(id: string): Promise<Stored | null>
  create(record: ExerciseRecord): Promise<void>
  // Writes only when the stored version still equals `version`.
  compareAndSet(id: string, version: number, record: ExerciseRecord): Promise<boolean>
}

// ---- Process memory (local development) ----

const globalForExercises = globalThis as typeof globalThis & {
  exerciseStore?: Map<string, Stored>
}

function memoryBackend(): RecordBackend {
  const records = (globalForExercises.exerciseStore ??= new Map<string, Stored>())
  const clone = (stored: Stored): Stored => structuredClone(stored)
  return {
    async get(id) {
      const stored = records.get(id)
      return stored ? clone(stored) : null
    },
    async create(record) {
      records.set(record.id, { record: structuredClone(record), version: 0 })
    },
    async compareAndSet(id, version, record) {
      const stored = records.get(id)
      if (!stored || stored.version !== version) return false
      records.set(id, { record: structuredClone(record), version: version + 1 })
      return true
    },
  }
}

// ---- Redis over the Upstash REST API ----

// KEYS[1] = record key, ARGV[1] = expected version, ARGV[2] = JSON, ARGV[3] = TTL
const CAS_SCRIPT = `
local current = redis.call('HGET', KEYS[1], 'version')
if current == false then return -1 end
if current ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'data', ARGV[2], 'version', tostring(tonumber(ARGV[1]) + 1))
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3]))
return 1
`

function redisBackend(url: string, token: string): RecordBackend {
  const key = (id: string) => `exercise:${id}`

  async function command<T>(args: (string | number)[]): Promise<T> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      cache: 'no-store',
    })
    const body = (await response.json()) as { result?: T; error?: string }
    if (!response.ok || body.error) {
      throw new Error(`Redis command failed: ${body.error ?? response.status}`)
    }
    return body.result as T
  }

  return {
    async get(id) {
      const fields = await command<string[] | null>(['HMGET', key(id), 'data', 'version'])
      if (!fields || fields[0] == null || fields[1] == null) return null
      return { record: JSON.parse(fields[0]) as ExerciseRecord, version: Number(fields[1]) }
    },
    async create(record) {
      await command(['HSET', key(record.id), 'data', JSON.stringify(record), 'version', '0'])
      await command(['EXPIRE', key(record.id), RECORD_TTL_SECONDS])
    },
    async compareAndSet(id, version, record) {
      const result = await command<number>([
        'EVAL',
        CAS_SCRIPT,
        1,
        key(id),
        String(version),
        JSON.stringify(record),
        RECORD_TTL_SECONDS,
      ])
      return result === 1
    },
  }
}

function redisCredentials(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? { url, token } : null
}

// True when records cannot be shared between requests: on Vercel (serverless)
// without Redis every request may land on a different instance, so a freshly
// created exercise is "not found" right away.
export function storageMissing(): boolean {
  return Boolean(process.env.VERCEL) && redisCredentials() === null
}

function selectBackend(): RecordBackend {
  const credentials = redisCredentials()
  if (credentials) return redisBackend(credentials.url, credentials.token)
  if (process.env.VERCEL) {
    console.warn(
      '[exercise] Redis is not configured: exercise records are kept in process memory and may be lost between requests. Set KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).',
    )
  }
  return memoryBackend()
}

let backend: RecordBackend | null = null
const getBackend = () => (backend ??= selectBackend())

export async function saveNewRecord(record: ExerciseRecord): Promise<void> {
  await getBackend().create(record)
}

export async function readRecord(id: string): Promise<ExerciseRecord | null> {
  const stored = await getBackend().get(id)
  return stored?.record ?? null
}

// Reads the record, lets `change` modify it, and writes it back. If another
// request wrote in between, the change is re-applied to the newer record.
export async function updateRecord<T>(
  id: string,
  change: (record: ExerciseRecord) => T,
): Promise<{ found: false } | { found: true; result: T }> {
  const store = getBackend()
  for (let attempt = 0; attempt < MAX_UPDATE_ATTEMPTS; attempt++) {
    const stored = await store.get(id)
    if (!stored) return { found: false }
    const result = change(stored.record)
    if (await store.compareAndSet(id, stored.version, stored.record)) {
      return { found: true, result }
    }
  }
  throw new Error('演習の更新が混み合っています。もう一度お試しください')
}

// Where new exercises are created: on the server when records can be shared
// between requests, otherwise in the browser (local mode, no database needed).
export function newExerciseMode(): 'server' | 'local' {
  return storageMissing() ? 'local' : 'server'
}
