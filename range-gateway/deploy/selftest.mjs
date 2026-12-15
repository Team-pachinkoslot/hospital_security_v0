// Self-test run inside the gateway container after deployment:
//   docker compose exec -T gateway node --input-type=module < deploy/selftest.mjs
// Creates a temporary invite code, joins with it like a participant would, and
// checks the sandbox behaves. The invite is revoked at the end.
import { createInviteStore } from '/app/src/invites.mjs'

const origin = (process.env.ALLOWED_ORIGINS ?? '').split(',')[0].trim()
const exerciseId = `local-${crypto.randomUUID()}`
const invites = createInviteStore(process.env.INVITES_FILE || '/data/invites.json')
const { code, invite } = invites.create({ maxExercises: 1, hours: 1, note: 'selftest（自動で無効化）' })
const post = (path, body, headers = {}) =>
  fetch(`http://127.0.0.1:8080${path}`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
const badJoin = await post('/v1/join', { code: 'AAAA-BBBB-CCCC', exerciseId, scenarioId: 'selftest' })
const joined = await (await post('/v1/join', { code, exerciseId, scenarioId: 'selftest' })).json()
const token = joined.session ?? 'none'
const context = {
  now: 6,
  hosts: [{ id: 'web', label: 'Web予約サーバー' }],
  events: [{ at: 5, hostId: 'web', severity: 'high', title: 'selftest-marker', detail: '' }],
}
async function run(command, headers = {}) {
  const response = await fetch('http://127.0.0.1:8080/v1/exec', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ command, context }),
  })
  const body = await response.json()
  return { status: response.status, out: `${body.stdout ?? ''}${body.stderr ?? ''}${body.error ?? ''}`, exit: body.exitCode }
}

const checks = [
  ['間違った招待コードを拒否', async () => badJoin.status === 403],
  ['正しい招待コードで参加できる', async () => Boolean(joined.ok && joined.session)],
  ['コマンドが動く (whoami)', async () => (await run('whoami')).out.trim() === 'analyst'],
  ['ログが見える (grep *.log)', async () => (await run('grep -h selftest-marker /var/log/range/*.log')).out.includes('selftest-marker')],
  ['許可外のコマンドを拒否 (rm)', async () => (await run('rm -rf /')).status === 400],
  ['シェル記号を拒否 (;)', async () => (await run('ls; id')).status === 400],
  ['/etc/shadow を読めない', async () => /Permission denied/.test((await run('cat /etc/shadow')).out)],
  ['docker.sock が見えない', async () => /No such file/.test((await run('ls /var/run/docker.sock')).out)],
  ['特権がすべて0', async () => !/Cap(Prm|Eff|Bnd):\s*0*[1-9a-f]/.test((await run('grep Cap /proc/self/status')).out)],
  ['終わらないコマンドを停止', async () => (await run('sort /dev/zero')).exit === 137],
  ['偽の入場券を拒否', async () => (await run('whoami', { Authorization: 'Bearer x.y.z' })).status === 401],
  ['他サイトからの要求を拒否', async () => (await run('whoami', { Origin: 'https://evil.example' })).status === 403],
]

let failed = 0
for (const [name, check] of checks) {
  let ok = false
  try { ok = await check() } catch { ok = false }
  if (!ok) failed++
  console.log(`${ok ? 'OK  ' : 'NG  '} ${name}`)
}
invites.revoke(invite.id)
console.log(`SELFTEST_EXERCISE=${exerciseId}`)
process.exit(failed ? 1 : 0)
