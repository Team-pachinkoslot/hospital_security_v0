// Range gateway: the only thing on the exercise server that the internet can reach.
// A participant enters an invite code (POST /v1/join) and gets a session token;
// with it, allowlisted commands run inside a per-exercise sandbox container
// (POST /v1/exec). See ../README.md.
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { CommandError, helpText, parseCommandLine } from './commands.mjs'
import { LimitError, containerName, createDocker, dockerRunner } from './docker.mjs'
import { PayloadError, buildLogFiles, validateContext } from './logs.mjs'
import { createInviteStore } from './invites.mjs'
import { isExerciseId, isScenarioId, signToken, verifyToken, AUDIENCE } from './token.mjs'

export function loadConfig(env = process.env) {
  const secret = env.RANGE_SESSION_SECRET ?? ''
  if (secret.length < 32) throw new Error('RANGE_SESSION_SECRET must be at least 32 characters')
  const origins = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  if (origins.length === 0) throw new Error('ALLOWED_ORIGINS is required (e.g. https://your-app.vercel.app)')
  const int = (name, fallback) => {
    const value = Number.parseInt(env[name] ?? '', 10)
    return Number.isFinite(value) && value > 0 ? value : fallback
  }
  return {
    port: int('PORT', 8080),
    secret,
    origins: new Set(origins),
    invitesFile: env.INVITES_FILE || '/data/invites.json',
    sessionHours: int('SESSION_HOURS', 4),
    joinsPer10Minutes: int('JOINS_PER_10_MINUTES', 10),
    image: env.RANGE_IMAGE || 'hospital-range-shell:1',
    runtime: env.RANGE_RUNTIME || '',
    maxContainers: int('MAX_CONTAINERS', 20),
    containerTtlMinutes: int('CONTAINER_TTL_MINUTES', 90),
    idleMinutes: int('IDLE_MINUTES', 20),
    execTimeoutMs: int('EXEC_TIMEOUT_MS', 5000),
    maxOutputBytes: int('MAX_OUTPUT_BYTES', 65536),
    execPerMinute: int('EXEC_PER_MINUTE', 40),
    createsPer10Minutes: int('CREATES_PER_10_MINUTES', 5),
    creationDisabled: env.CREATION_DISABLED === '1',
    trustProxy: env.TRUST_PROXY === '1',
    dockerBin: env.DOCKER_BIN || 'docker',
  }
}

// Sliding-window counter per key, in memory (one gateway process).
export function rateLimiter(limit, windowMs) {
  const hits = new Map()
  return (key, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
    if (recent.length >= limit) {
      hits.set(key, recent)
      return false
    }
    recent.push(now)
    hits.set(key, recent)
    return true
  }
}

const MAX_BODY = 32 * 1024

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY) {
        reject(new PayloadError('too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(new PayloadError('json'))
      }
    })
    req.on('error', reject)
  })
}

export function createApp(config, { run = dockerRunner(config.dockerBin), log = console.log } = {}) {
  const docker = createDocker(config, run)
  const allowExec = rateLimiter(config.execPerMinute, 60_000)
  const allowCreate = rateLimiter(config.createsPer10Minutes, 10 * 60_000)
  const allowJoin = rateLimiter(config.joinsPer10Minutes, 10 * 60_000)
  const invites = createInviteStore(config.invitesFile)
  const lastUsed = new Map() // container name -> ms
  const syncedHash = new Map() // container name -> hash of written logs

  // Behind Caddy or a Cloudflare Tunnel the real client address is in a header.
  const clientIp = (req) =>
    (config.trustProxy &&
      (String(req.headers['cf-connecting-ip'] ?? '').trim() ||
        String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim())) ||
    req.socket.remoteAddress ||
    'unknown'

  function send(res, status, body, origin) {
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    }
    if (origin && config.origins.has(origin)) {
      headers['Access-Control-Allow-Origin'] = origin
      headers.Vary = 'Origin'
    }
    res.writeHead(status, headers)
    res.end(JSON.stringify(body))
  }

  // Exchanges an invite code for a session token bound to one exercise.
  async function handleJoin(req, res, origin) {
    const ip = clientIp(req)
    if (!allowJoin(ip)) {
      return send(res, 429, { ok: false, error: '招待コードの入力回数が多すぎます。10分ほど待ってから再入力してください' }, origin)
    }
    const body = await readJson(req)
    if (!isExerciseId(body.exerciseId) || !isScenarioId(body.scenarioId)) throw new PayloadError('ids')
    const result = invites.redeem(body.code, body.exerciseId)
    log(JSON.stringify({ t: new Date().toISOString(), ip, join: result.ok ? result.invite.id : 'rejected', exercise: body.exerciseId }))
    if (!result.ok) return send(res, 403, { ok: false, error: result.error }, origin)
    const expiresAt = Math.min(Date.now() + config.sessionHours * 3_600_000, result.invite.expiresAt)
    const session = signToken(
      { aud: AUDIENCE, sub: body.exerciseId, scn: body.scenarioId, inv: result.invite.id, exp: Math.floor(expiresAt / 1000) },
      config.secret,
    )
    return send(res, 200, { ok: true, session, expiresAt }, origin)
  }

  async function handleExec(req, res, origin) {
    const ip = clientIp(req)
    const auth = String(req.headers.authorization ?? '')
    let claims
    try {
      claims = verifyToken(auth.replace(/^Bearer\s+/i, ''), config.secret)
      if (!invites.isActive(claims.inviteId)) throw new Error('invite')
    } catch {
      return send(res, 401, { ok: false, reason: 'session', error: '招待コードの確認が必要です。もう一度入力してください' }, origin)
    }
    if (!allowExec(ip)) {
      return send(res, 429, { ok: false, error: 'コマンドの実行回数が多すぎます。少し待ってから再実行してください' }, origin)
    }

    const body = await readJson(req)
    const parsed = parseCommandLine(body.command)
    if (parsed.builtin === 'help') return send(res, 200, { ok: true, stdout: helpText(), stderr: '', exitCode: 0 }, origin)
    const context = validateContext(body.context ?? {})

    const name = containerName(claims.exerciseId)
    const known = lastUsed.has(name)
    if (!known && !allowCreate(ip)) {
      // Counts container (re)connections per IP, which bounds creation abuse.
      return send(res, 429, { ok: false, error: '演習環境の作成回数が多すぎます。しばらくしてからお試しください' }, origin)
    }
    const { created } = await docker.ensure(claims.exerciseId, claims.scenarioId)
    if (created) syncedHash.delete(name)
    lastUsed.set(name, Date.now())

    const files = buildLogFiles(claims.exerciseId, context)
    const hash = createHash('sha256').update(JSON.stringify(files)).digest('hex')
    if (syncedHash.get(name) !== hash) {
      for (const [fileName, content] of Object.entries(files)) await docker.writeFile(name, fileName, content)
      syncedHash.set(name, hash)
    }

    const result = await docker.exec(name, parsed.pipeline)
    log(JSON.stringify({
      t: new Date().toISOString(), ip, exercise: claims.exerciseId, scenario: claims.scenarioId,
      command: body.command, exit: result.code,
    }))
    return send(res, 200, {
      ok: true,
      stdout: result.stdout,
      stderr: result.code === 137 ? `${result.stderr}（時間切れのため停止しました）` : result.stderr,
      exitCode: result.code,
      truncated: result.truncated,
    }, origin)
  }

  async function handler(req, res) {
    const origin = req.headers.origin
    const url = new URL(req.url ?? '/', 'http://gateway')
    try {
      if (req.method === 'GET' && url.pathname === '/healthz') return send(res, 200, { ok: true })
      if (!url.pathname.startsWith('/v1/')) return send(res, 404, { ok: false, error: 'not found' })
      // Browsers only: the token is the real check, this stops other sites' pages.
      if (!origin || !config.origins.has(origin)) return send(res, 403, { ok: false, error: 'origin' })
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '600',
          Vary: 'Origin',
        })
        return res.end()
      }
      if (req.method === 'POST' && url.pathname === '/v1/join') return await handleJoin(req, res, origin)
      if (req.method === 'POST' && url.pathname === '/v1/exec') return await handleExec(req, res, origin)
      return send(res, 404, { ok: false, error: 'not found' }, origin)
    } catch (error) {
      if (error instanceof CommandError || error instanceof LimitError) {
        return send(res, error instanceof LimitError ? 503 : 400, { ok: false, error: error.message }, origin)
      }
      if (error instanceof PayloadError) return send(res, 400, { ok: false, error: '送信内容が正しくありません' }, origin)
      log(JSON.stringify({ t: new Date().toISOString(), level: 'error', message: String(error?.message ?? error) }))
      return send(res, 500, { ok: false, error: '演習用サーバーでエラーが発生しました' }, origin)
    }
  }

  async function reap() {
    const idleBefore = Date.now() - config.idleMinutes * 60_000
    const idle = [...lastUsed].filter(([, at]) => at < idleBefore).map(([name]) => name)
    const removed = await docker.reap(idle)
    for (const name of removed) {
      lastUsed.delete(name)
      syncedHash.delete(name)
    }
    if (removed.length) log(JSON.stringify({ t: new Date().toISOString(), removed }))
  }

  return { handler, reap }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const config = loadConfig()
  const app = createApp(config)
  const server = createServer(app.handler)
  server.requestTimeout = 20_000
  server.headersTimeout = 10_000
  server.listen(config.port, () => console.log(`range gateway listening on :${config.port}`))
  const timer = setInterval(() => app.reap().catch((error) => console.error(error)), 60_000)
  const stop = () => {
    clearInterval(timer)
    server.close(() => process.exit(0))
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
}
