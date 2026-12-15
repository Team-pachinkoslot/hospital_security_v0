// Builds the log files the participant investigates (/var/log/range/<host>.log).
// Normal background lines are mixed with lines for the scenario events that
// have happened so far, so `grep` and `tail` show the attack as it unfolds.
// Input comes from the browser and is validated here; it is only ever written
// into the participant's own sandbox as file content.

const HOST_ID = /^[a-z0-9-]{1,32}$/
const SEVERITIES = new Set(['low', 'medium', 'high', 'critical'])
const MAX_HOSTS = 12
const MAX_EVENTS = 60

export class PayloadError extends Error {}

const text = (value, max) => {
  if (typeof value !== 'string') throw new PayloadError('text')
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max)
}
const minutes = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 600) {
    throw new PayloadError('time')
  }
  return value
}

// Returns { now, hosts: [{id,label}], events: [{at,hostId,severity,title,detail}] }.
export function validateContext(input) {
  if (!input || typeof input !== 'object') throw new PayloadError('context')
  const hosts = Array.isArray(input.hosts) ? input.hosts.slice(0, MAX_HOSTS) : []
  const events = Array.isArray(input.events) ? input.events.slice(0, MAX_EVENTS) : []
  const cleanHosts = hosts.map((host) => {
    if (!HOST_ID.test(host?.id ?? '')) throw new PayloadError('host id')
    return { id: host.id, label: text(host.label ?? host.id, 40) }
  })
  const known = new Set(cleanHosts.map((host) => host.id))
  const cleanEvents = events.map((event) => {
    if (!known.has(event?.hostId)) throw new PayloadError('event host')
    if (!SEVERITIES.has(event.severity)) throw new PayloadError('severity')
    return {
      at: minutes(event.at),
      hostId: event.hostId,
      severity: event.severity,
      title: text(event.title, 120),
      detail: text(event.detail ?? '', 300),
    }
  })
  return { now: minutes(input.now ?? 0), hosts: cleanHosts, events: cleanEvents }
}

// Small deterministic PRNG so the same exercise always gets the same noise.
function rng(seedText) {
  let seed = 2166136261
  for (const ch of seedText) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619)
  return () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507)
    seed = Math.imul(seed ^ (seed >>> 13), 3266489909)
    return ((seed ^= seed >>> 16) >>> 0) / 4294967296
  }
}

const NOISE = [
  (h) => `CRON[{pid}]: (root) CMD (/usr/local/bin/healthcheck ${h})`,
  () => 'systemd[1]: Started Daily cleanup of temporary directories.',
  () => 'sshd[{pid}]: Accepted publickey for opsadmin from 10.20.0.15 port {port}',
  () => 'sshd[{pid}]: pam_unix(sshd:session): session closed for user opsadmin',
  () => 'auditd[{pid}]: login uid=1001 auid=1001 ses={pid} res=success',
  () => 'backup-agent[{pid}]: incremental backup finished (exit=0)',
  () => 'ntpd[{pid}]: adjusting clock by 0.002s',
]
const LEVEL = { low: 'notice', medium: 'warning', high: 'alert', critical: 'crit' }

function stamp(baseMs, simMinutes) {
  const d = new Date(baseMs + simMinutes * 60_000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// Returns a map of file name -> content.
export function buildLogFiles(exerciseId, context, baseDate = new Date()) {
  const base = new Date(baseDate)
  base.setHours(9, 0, 0, 0)
  const baseMs = base.getTime()
  const files = {}
  for (const host of context.hosts) {
    const random = rng(`${exerciseId}:${host.id}`)
    const lines = []
    // Background noise from 15 minutes before the start up to now.
    for (let t = -15 + random() * 3; t <= context.now; t += 1.5 + random() * 3) {
      const template = NOISE[Math.floor(random() * NOISE.length)](host.id)
      const message = template
        .replace(/\{pid\}/g, String(1000 + Math.floor(random() * 30000)))
        .replace('{port}', String(40000 + Math.floor(random() * 20000)))
      lines.push({ t, line: `${stamp(baseMs, t)} ${host.id} ${message}` })
    }
    for (const event of context.events.filter((item) => item.hostId === host.id)) {
      const pid = 1000 + Math.floor(random() * 30000)
      lines.push({
        t: event.at,
        line: `${stamp(baseMs, event.at)} ${host.id} range-monitor[${pid}]: ${LEVEL[event.severity]}: ${event.title} ${event.detail}`.trimEnd(),
      })
    }
    lines.sort((a, b) => a.t - b.t)
    files[`${host.id}.log`] = lines.map((item) => item.line).join('\n') + '\n'
  }
  files['README.txt'] = [
    `演習用のログです（${context.hosts.map((h) => `${h.id}=${h.label}`).join('、')}）。`,
    'すべて架空のデータで、実在のシステムとは関係ありません。',
    '',
  ].join('\n')
  return files
}
