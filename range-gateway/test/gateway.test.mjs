import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { CommandError, parseCommandLine } from '../src/commands.mjs'
import { buildLogFiles, validateContext } from '../src/logs.mjs'
import { createInviteStore, normalizeCode } from '../src/invites.mjs'
import { createApp, loadConfig } from '../src/server.mjs'
import { signToken, verifyToken } from '../src/token.mjs'
import { fakeDocker } from './fake-docker.mjs'

const SECRET = 'x'.repeat(40)
const ORIGIN = 'https://app.example.com'
const EXERCISE = 'local-4466ec9f-02e0-4b6e-b890-69c3b9f8c7a6'
const now = () => Math.floor(Date.now() / 1000)
let currentInviteId = '0badc0de'
const token = (over = {}) => signToken({ aud: 'hospital-range-session', sub: EXERCISE, scn: 'web-booking', inv: currentInviteId, exp: now() + 600, ...over }, SECRET)

test('token: valid, tampered, expired, wrong audience', () => {
  assert.deepEqual(verifyToken(token(), SECRET), { exerciseId: EXERCISE, scenarioId: 'web-booking', inviteId: currentInviteId })
  assert.throws(() => verifyToken(token({ inv: undefined }), SECRET))
  assert.throws(() => verifyToken(token(), 'y'.repeat(40)))
  assert.throws(() => verifyToken(token({ exp: now() - 1 }), SECRET))
  assert.throws(() => verifyToken(token({ aud: 'other' }), SECRET))
  assert.throws(() => verifyToken(token({ sub: '../../etc' }), SECRET))
  const [h, , s] = token().split('.')
  const forged = Buffer.from(JSON.stringify({ aud: 'hospital-range-session', sub: EXERCISE, scn: 'x', inv: currentInviteId, exp: now() + 9e6 })).toString('base64url')
  assert.throws(() => verifyToken(`${h}.${forged}.${s}`, SECRET))
})

test('commands: allowlist, pipes, quoting', () => {
  assert.deepEqual(parseCommandLine('ls -la /var/log/range'), { pipeline: [['ls', '-la', '/var/log/range']] })
  assert.deepEqual(parseCommandLine('grep "不審 な" /var/log/range/web.log | wc -l'), {
    pipeline: [['grep', '不審 な', '/var/log/range/web.log'], ['wc', '-l']],
  })
  assert.deepEqual(parseCommandLine('help'), { builtin: 'help' })
  for (const bad of [
    'rm -rf /', 'bash', 'sh -c id', 'ls; id', 'ls && id', 'cat a > b', 'echo $(id)', 'echo `id`',
    'find / -exec id ;', 'find / -delete', 'tail -f x', 'tail -nf x', 'ls | | wc', 'a|b|c|d', '', 'cat "x',
    'curl http://example.com', 'wget x', 'nc -l 1', 'python3', 'ls\nid',
  ]) {
    assert.throws(() => parseCommandLine(bad), CommandError, bad)
  }
})

test('logs: events appear only on their host, ordered, sanitized', () => {
  const context = validateContext({
    now: 10,
    hosts: [{ id: 'web', label: 'Web予約サーバー' }, { id: 'ad', label: '認証サーバー' }],
    events: [{ at: 5, hostId: 'web', severity: 'high', title: '不審なプログラム\nが起動', detail: 'd' }],
  })
  const files = buildLogFiles(EXERCISE, context, new Date('2026-12-15T12:00:00'))
  assert.match(files['web.log'], /09:05:00 web range-monitor\[\d+\]: alert: 不審なプログラム が起動 d/)
  assert.doesNotMatch(files['ad.log'], /不審/)
  const times = files['web.log'].trim().split('\n').map((l) => l.slice(0, 19))
  assert.deepEqual(times, [...times].sort())
  assert.deepEqual(buildLogFiles(EXERCISE, context, new Date('2026-12-15T12:00:00')), files, 'deterministic')
  assert.throws(() => validateContext({ hosts: [{ id: '../x' }] }))
  assert.throws(() => validateContext({ hosts: [{ id: 'a' }], events: [{ hostId: 'b', at: 1, severity: 'low', title: 't' }] }))
})

test('invites: code format and normalization', () => {
  const store = createInviteStore(join(mkdtempSync(join(tmpdir(), 'inv-')), 'invites.json'))
  const { code, invite } = store.create({ maxExercises: 1, hours: 1 })
  assert.match(code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
  assert.equal(normalizeCode(code.toLowerCase().replace(/-/g, ' ')), code.replace(/-/g, ''))
  assert.equal(normalizeCode('ABCD-EFGH-IJKL'), null, 'I is not in the alphabet')
  assert.ok(!JSON.stringify(store.list()).includes(code.replace(/-/g, '')), 'code itself is not stored')
  assert.ok(store.redeem(code, EXERCISE).ok)
  assert.ok(store.redeem(code, EXERCISE).ok, 'same exercise again is free')
  assert.match(store.redeem(code, 'local-0000ec9f-02e0-4b6e-b890-69c3b9f8c7a6').error, /上限/)
  assert.ok(store.revoke(invite.id))
  assert.match(store.redeem(code, EXERCISE).error, /無効/)
  assert.equal(store.isActive(invite.id), false)
  const old = store.create({ hours: 1 }, Date.now() - 2 * 3_600_000)
  assert.match(store.redeem(old.code, EXERCISE).error, /期限/)
})

async function withServer(env, fn) {
  const docker = fakeDocker()
  const logs = []
  const invitesFile = join(mkdtempSync(join(tmpdir(), 'inv-')), 'invites.json')
  const invites = createInviteStore(invitesFile)
  const created = invites.create({ maxExercises: 2, hours: 1 })
  currentInviteId = created.invite.id
  const config = loadConfig({ RANGE_SESSION_SECRET: SECRET, ALLOWED_ORIGINS: ORIGIN, INVITES_FILE: invitesFile, ...env })
  const app = createApp(config, { run: docker.run, log: (line) => logs.push(JSON.parse(line)) })
  const server = createServer(app.handler)
  await new Promise((r) => server.listen(0, r))
  const base = `http://127.0.0.1:${server.address().port}`
  const exec = (command, { auth = token(), origin = ORIGIN, context } = {}) =>
    fetch(`${base}/v1/exec`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth}`, Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, context }),
    }).then(async (r) => ({ status: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json()) }))
  const joinWith = (code, exerciseId = EXERCISE, origin = ORIGIN) =>
    fetch(`${base}/v1/join`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, exerciseId, scenarioId: 'web-booking' }),
    }).then(async (r) => ({ status: r.status, ...(await r.json()) }))
  try {
    await fn({ exec, docker, logs, app, base, joinWith, invites, code: created.code, inviteId: created.invite.id })
  } finally {
    server.close()
  }
}

const context = {
  now: 9,
  hosts: [{ id: 'web', label: 'Web予約サーバー' }],
  events: [{ at: 5, hostId: 'web', severity: 'high', title: '不審なプログラムが起動', detail: '' }],
}

test('gateway: runs allowlisted commands in a locked-down container', async () => {
  await withServer({}, async ({ exec, docker, logs }) => {
    const r = await exec('cat /var/log/range/web.log | grep 不審 | wc -l', { context })
    assert.equal(r.status, 200)
    assert.equal(r.stdout.trim(), '1')
    assert.equal(r.cors, ORIGIN)
    const runArgs = docker.calls.find((a) => a[0] === 'run')
    for (const flag of ['--network', 'none', '--cap-drop', 'ALL', '--read-only', 'no-new-privileges', '--pids-limit', '--memory', '--user', '1000:1000', '--pull', 'never']) {
      assert.ok(runArgs.includes(flag), `missing ${flag}`)
    }
    assert.ok(!runArgs.includes('--privileged'))
    assert.ok(!runArgs.some((a) => a.includes('docker.sock')))
    // User argv never goes through a shell.
    const userExecs = docker.calls.filter((a) => a[0] === 'exec' && a.includes('timeout'))
    assert.equal(userExecs.length, 3)
    assert.ok(userExecs.every((a) => !a.includes('sh') && !a.includes('-c')))
    assert.equal(logs.at(-1).command, 'cat /var/log/range/web.log | grep 不審 | wc -l')
    // Second command reuses the container and does not rewrite unchanged logs.
    const before = docker.calls.length
    await exec('ls /var/log/range', { context })
    const newCalls = docker.calls.slice(before)
    assert.ok(!newCalls.some((a) => a[0] === 'run'))
    assert.ok(!newCalls.some((a) => a[0] === 'exec' && a.includes('sh')))
  })
})

test('gateway: expands wildcards without a shell', async () => {
  await withServer({}, async ({ exec, docker }) => {
    await exec('ls', { context })
    const before = docker.calls.length
    await exec('cat /var/log/range/*.log', { context })
    const userExec = docker.calls.slice(before).filter((a) => a[0] === 'exec' && a.includes('timeout')).at(-1)
    assert.ok(userExec.includes('/var/log/range/web.log'))
    assert.ok(!userExec.includes('/var/log/range/*.log'))
    assert.ok(!userExec.includes('/var/log/range/README.txt'))
  })
})

test('gateway: rejects bad tokens, other origins, disallowed commands', async () => {
  await withServer({}, async ({ exec, docker }) => {
    assert.equal((await exec('ls', { auth: 'nope' })).status, 401)
    assert.equal((await exec('ls', { auth: token({ exp: now() - 5 }) })).status, 401)
    assert.equal((await exec('ls', { origin: 'https://evil.example' })).status, 403)
    const bad = await exec('bash -i')
    assert.equal(bad.status, 400)
    assert.match(bad.error, /使えません/)
    assert.equal(docker.calls.length, 0, 'nothing reached docker')
  })
})

test('gateway: limits containers, rate, and the kill switch', async () => {
  await withServer({ MAX_CONTAINERS: '1' }, async ({ exec }) => {
    assert.equal((await exec('ls', { context })).status, 200)
    const other = token({ sub: 'local-0000ec9f-02e0-4b6e-b890-69c3b9f8c7a6' })
    const full = await exec('ls', { auth: other, context })
    assert.equal(full.status, 503)
    assert.match(full.error, /混み合って/)
  })
  await withServer({ EXEC_PER_MINUTE: '2' }, async ({ exec }) => {
    await exec('help'); await exec('help')
    assert.equal((await exec('help')).status, 429)
  })
  await withServer({ CREATION_DISABLED: '1' }, async ({ exec }) => {
    assert.equal((await exec('ls', { context })).status, 503)
  })
})

test('gateway: reaper removes expired and idle containers', async () => {
  await withServer({ IDLE_MINUTES: '1' }, async ({ exec, docker, app }) => {
    await exec('ls', { context })
    assert.equal(docker.containers.size, 1)
    const realNow = Date.now
    Date.now = () => realNow() + 2 * 60_000
    try { await app.reap() } finally { Date.now = realNow }
    assert.equal(docker.containers.size, 0)
  })
})

test('gateway: invite code → session → commands; revoke stops it', async () => {
  await withServer({}, async ({ exec, joinWith, invites, code, inviteId }) => {
    assert.equal((await joinWith('AAAA-BBBB-CCCC')).status, 403)
    assert.equal((await joinWith('not a code')).status, 403)
    const joined = await joinWith(code.toLowerCase())
    assert.equal(joined.status, 200)
    assert.ok(joined.session)
    assert.equal((await exec('whoami', { auth: joined.session, context })).status, 200)
    // The session is bound to its exercise; a different exercise needs its own join.
    assert.equal((await joinWith(code, 'local-1111ec9f-02e0-4b6e-b890-69c3b9f8c7a6')).status, 200)
    assert.match((await joinWith(code, 'local-2222ec9f-02e0-4b6e-b890-69c3b9f8c7a6')).error, /上限/)
    invites.revoke(inviteId)
    const after = await exec('whoami', { auth: joined.session, context })
    assert.equal(after.status, 401)
    assert.equal(after.reason, 'session')
  })
})

test('gateway: join is rate limited and origin-checked', async () => {
  await withServer({ JOINS_PER_10_MINUTES: '3' }, async ({ joinWith }) => {
    assert.equal((await joinWith('AAAA-BBBB-CCCC', EXERCISE, 'https://evil.example')).status, 403)
    for (let i = 0; i < 3; i++) await joinWith('AAAA-BBBB-CCCC')
    assert.equal((await joinWith('AAAA-BBBB-CCCC')).status, 429)
  })
})
