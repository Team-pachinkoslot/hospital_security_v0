// Invite codes: a facilitator creates one on the gateway host and shares it;
// participants enter it in the terminal to start using the sandbox.
// Only a SHA-256 hash of each code is stored, so the file does not reveal codes.
//
// CLI (inside the gateway container):
//   node src/invites.mjs create --max-exercises 10 --hours 48 --note "1年A組"
//   node src/invites.mjs list
//   node src/invites.mjs revoke <id>
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'

// No I, O, 0, 1 so codes are easy to read aloud and type.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 12

export function generateCode() {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)]
  return code.match(/.{4}/g).join('-')
}

// Accepts lower case, spaces and hyphens. Returns null if it cannot be a code.
export function normalizeCode(input) {
  if (typeof input !== 'string') return null
  const code = input.toUpperCase().replace(/[\s-]/g, '')
  if (code.length !== CODE_LENGTH) return null
  for (const ch of code) if (!ALPHABET.includes(ch)) return null
  return code
}

const hashCode = (normalized) => createHash('sha256').update(`hospital-range-invite:${normalized}`).digest('hex')

export function createInviteStore(file) {
  function load() {
    try {
      const data = JSON.parse(readFileSync(file, 'utf8'))
      return Array.isArray(data.invites) ? data : { invites: [] }
    } catch {
      return { invites: [] }
    }
  }
  function save(data) {
    mkdirSync(dirname(file), { recursive: true })
    const tmp = `${file}.${process.pid}.tmp`
    writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 })
    renameSync(tmp, file) // atomic replace
  }
  const isUsable = (invite, nowMs) => !invite.revoked && invite.expiresAt > nowMs

  return {
    create({ maxExercises = 10, hours = 48, note = '' } = {}, nowMs = Date.now()) {
      const code = generateCode()
      const invite = {
        id: randomBytes(4).toString('hex'),
        hash: hashCode(normalizeCode(code)),
        hint: code.slice(0, 4),
        note: String(note).slice(0, 80),
        createdAt: nowMs,
        expiresAt: nowMs + hours * 3_600_000,
        maxExercises,
        exercises: [],
        revoked: false,
      }
      const data = load()
      data.invites.push(invite)
      save(data)
      return { code, invite }
    },

    list() {
      return load().invites
    },

    revoke(id) {
      const data = load()
      const invite = data.invites.find((item) => item.id === id)
      if (!invite) return false
      invite.revoked = true
      save(data)
      return true
    },

    // Lets the exercise use the sandbox under this code. Joining again from the
    // same exercise is free; each new exercise counts toward maxExercises.
    redeem(input, exerciseId, nowMs = Date.now()) {
      const normalized = normalizeCode(input)
      if (!normalized) return { ok: false, error: '招待コードの形式が正しくありません（例: ABCD-EFGH-JKLM）' }
      const data = load()
      const invite = data.invites.find((item) => item.hash === hashCode(normalized))
      if (!invite) return { ok: false, error: '招待コードが見つかりません' }
      if (invite.revoked) return { ok: false, error: 'この招待コードは無効になっています' }
      if (invite.expiresAt <= nowMs) return { ok: false, error: 'この招待コードは有効期限が切れています' }
      if (!invite.exercises.includes(exerciseId)) {
        if (invite.exercises.length >= invite.maxExercises) {
          return { ok: false, error: 'この招待コードで使える演習の数が上限に達しています' }
        }
        invite.exercises.push(exerciseId)
        save(data)
      }
      return { ok: true, invite }
    },

    // Sessions stay valid only while their invite is.
    isActive(id, nowMs = Date.now()) {
      const invite = load().invites.find((item) => item.id === id)
      return Boolean(invite && isUsable(invite, nowMs))
    },
  }
}

// ---- CLI ----

// Japan time, formatted by hand (the container's Node may lack full locale data).
function formatTime(ms) {
  const d = new Date(ms + 9 * 3_600_000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

function parseArgs(args) {
  const options = {}
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) options[args[i].slice(2)] = args[i + 1]?.startsWith('--') ? true : args[++i]
    else (options._ ??= []).push(args[i])
  }
  return options
}

function cli(argv) {
  const store = createInviteStore(process.env.INVITES_FILE || '/data/invites.json')
  const [command, ...rest] = argv
  const options = parseArgs(rest)
  const positiveInt = (value, fallback, max) => {
    if (value === undefined) return fallback
    const n = Number.parseInt(value, 10)
    if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`1〜${max} の整数で指定してください: ${value}`)
    return n
  }

  if (command === 'create') {
    const { code, invite } = store.create({
      maxExercises: positiveInt(options['max-exercises'], 10, 500),
      hours: positiveInt(options.hours, 48, 24 * 90),
      note: options.note ?? '',
    })
    console.log(`招待コード: ${code}`)
    console.log(`  ID: ${invite.id} / 使える演習の数: ${invite.maxExercises} / 有効期限: ${formatTime(invite.expiresAt)}${invite.note ? ` / メモ: ${invite.note}` : ''}`)
    console.log('  このコードは再表示できません。参加者に伝えてください。')
    return 0
  }
  if (command === 'list') {
    const now = Date.now()
    const rows = store.list()
    if (rows.length === 0) console.log('招待コードはまだありません')
    for (const item of rows) {
      const state = item.revoked ? '無効化済み' : item.expiresAt <= now ? '期限切れ' : '有効'
      console.log(`${item.id}  ${item.hint}-****-****  ${state}  演習 ${item.exercises.length}/${item.maxExercises}  期限 ${formatTime(item.expiresAt)}  ${item.note}`)
    }
    return 0
  }
  if (command === 'revoke') {
    const id = options._?.[0]
    if (!id) throw new Error('revoke <ID> の形で指定してください（ID は list で確認）')
    if (!store.revoke(id)) throw new Error(`ID ${id} の招待コードが見つかりません`)
    console.log(`無効化しました: ${id}（このコードで使っていた参加者も、次のコマンドから使えなくなります）`)
    return 0
  }
  console.log(`使い方:
  node src/invites.mjs create [--max-exercises 10] [--hours 48] [--note "メモ"]
  node src/invites.mjs list
  node src/invites.mjs revoke <ID>`)
  return command ? 1 : 0
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    process.exitCode = cli(process.argv.slice(2))
  } catch (error) {
    console.error(`エラー: ${error.message}`)
    process.exitCode = 1
  }
}
