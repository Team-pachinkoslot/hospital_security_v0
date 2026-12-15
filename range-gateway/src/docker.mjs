// Everything that touches Docker. Exercise containers are created with no
// network, no capabilities, a read-only root filesystem, a non-root user and
// tight CPU / memory / process limits, and are removed after their TTL.
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'

export const LABEL = 'hospital-range'

// Runs the docker CLI. Returns { code, stdout, stderr, truncated }.
export function dockerRunner(bin = 'docker') {
  return (args, { input, timeoutMs = 15_000, maxBytes = 1_000_000 } = {}) =>
    new Promise((resolve) => {
      const child = spawn(bin, args, { stdio: ['pipe', 'pipe', 'pipe'] })
      const out = []
      const err = []
      let size = 0
      let truncated = false
      const collect = (sink) => (chunk) => {
        if (size >= maxBytes) {
          truncated = true
          return
        }
        const room = maxBytes - size
        sink.push(chunk.subarray(0, room))
        size += Math.min(chunk.length, room)
        if (chunk.length > room) truncated = true
      }
      child.stdout.on('data', collect(out))
      child.stderr.on('data', collect(err))
      const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs)
      child.on('error', (error) => {
        clearTimeout(timer)
        resolve({ code: 127, stdout: '', stderr: String(error.message), truncated })
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        resolve({
          code: code ?? 137,
          stdout: Buffer.concat(out).toString('utf8'),
          stderr: Buffer.concat(err).toString('utf8'),
          truncated,
        })
      })
      child.stdin.on('error', () => {})
      child.stdin.end(input ?? '')
    })
}

export function containerName(exerciseId) {
  return `range-${createHash('sha256').update(exerciseId).digest('hex').slice(0, 20)}`
}

export function createDocker(config, run) {
  const runAsUser = ['-u', '1000:1000']

  async function exists(name) {
    const result = await run(['inspect', '-f', '{{.State.Running}}', name])
    return result.code === 0 ? result.stdout.trim() === 'true' : null
  }

  async function count() {
    const result = await run(['ps', '-aq', '--filter', `label=${LABEL}=1`])
    return result.stdout.split('\n').filter(Boolean).length
  }

  async function create(name, exerciseId, scenarioId) {
    const expires = Math.floor(Date.now() / 1000) + config.containerTtlMinutes * 60
    const args = [
      'run', '-d', '--name', name,
      '--label', `${LABEL}=1`,
      '--label', `${LABEL}.expires=${expires}`,
      '--label', `${LABEL}.exercise=${exerciseId}`,
      '--hostname', `range-${scenarioId}`.slice(0, 63),
      '--network', 'none',
      '--user', '1000:1000',
      '--cap-drop', 'ALL',
      '--security-opt', 'no-new-privileges',
      '--read-only',
      '--tmpfs', '/tmp:rw,noexec,nosuid,size=16m',
      '--tmpfs', '/var/log/range:rw,noexec,nosuid,size=8m,uid=1000,gid=1000,mode=0755',
      '--memory', '128m', '--memory-swap', '128m',
      '--cpus', '0.25',
      '--pids-limit', '64',
      '--restart', 'no',
      '--pull', 'never',
    ]
    if (config.runtime) args.push('--runtime', config.runtime)
    args.push(config.image, 'sleep', 'infinity')
    const result = await run(args, { timeoutMs: 30_000 })
    if (result.code !== 0) throw new Error(`docker run failed: ${result.stderr.trim()}`)
  }

  // There is no shell, so expand wildcards like /var/log/range/*.log here.
  // Only the last path component may contain * ? [ ]; the match is done by
  // `find -name` inside the sandbox. No match keeps the word as-is, like bash.
  async function expandGlobs(name, argv) {
    const [command, ...args] = argv
    const out = [command]
    for (const arg of args) {
      const slash = arg.lastIndexOf('/')
      const dir = slash === -1 ? '.' : arg.slice(0, slash) || '/'
      const base = arg.slice(slash + 1)
      if (arg.startsWith('-') || !/[*?[]/.test(base) || /[*?[]/.test(dir)) {
        out.push(arg)
        continue
      }
      const result = await run(
        ['exec', ...runAsUser, '-w', '/home/analyst', name, 'timeout', '-s', 'KILL', '3',
          'find', dir, '-mindepth', '1', '-maxdepth', '1', '-name', base],
        { timeoutMs: 6000, maxBytes: 64_000 },
      )
      const matches = result.stdout.split('\n').filter(Boolean).sort().slice(0, 200)
        .map((path) => (slash === -1 ? path.replace(/^\.\//, '') : path))
      if (matches.length === 0) out.push(arg)
      else out.push(...matches)
    }
    return out
  }

  return {
    // Makes sure the exercise has a running container. Returns its name.
    async ensure(exerciseId, scenarioId) {
      const name = containerName(exerciseId)
      const running = await exists(name)
      if (running === true) return { name, created: false }
      if (running === false) await run(['rm', '-f', name])
      if (config.creationDisabled) throw new LimitError('現在、新しい演習環境の作成を停止しています')
      if ((await count()) >= config.maxContainers) {
        throw new LimitError('演習環境が混み合っています。しばらくしてからお試しください')
      }
      await create(name, exerciseId, scenarioId)
      return { name, created: true }
    },

    // Writes generated files into the container's /var/log/range (tmpfs).
    async writeFile(name, fileName, content) {
      if (!/^[A-Za-z0-9._-]{1,64}$/.test(fileName)) throw new Error('bad file name')
      // The script is fixed; the path is a separate argument and the content goes via stdin.
      const result = await run(
        ['exec', '-i', ...runAsUser, name, 'sh', '-c', 'cat > "$1"', 'sh', `/var/log/range/${fileName}`],
        { input: content },
      )
      if (result.code !== 0) throw new Error(`write failed: ${result.stderr.trim()}`)
    },

    // Runs a validated pipeline: each argv runs on its own, stdout feeds the next stdin.
    async exec(name, pipeline) {
      let input = ''
      let last = { code: 0, stdout: '', stderr: '', truncated: false }
      for (const original of pipeline) {
        const argv = await expandGlobs(name, original)
        const seconds = String(Math.ceil(config.execTimeoutMs / 1000))
        last = await run(
          ['exec', '-i', ...runAsUser, '-w', '/home/analyst', name, 'timeout', '-s', 'KILL', seconds, ...argv],
          { input, timeoutMs: config.execTimeoutMs + 3000, maxBytes: config.maxOutputBytes },
        )
        if (last.truncated) break
        input = last.stdout
      }
      return last
    },

    async remove(exerciseId) {
      await run(['rm', '-f', containerName(exerciseId)])
    },

    // Removes containers past their TTL, and idle ones the caller names.
    async reap(idleNames = []) {
      const result = await run([
        'ps', '-a', '--filter', `label=${LABEL}=1`,
        '--format', `{{.Names}} {{.Label "${LABEL}.expires"}}`,
      ])
      const now = Math.floor(Date.now() / 1000)
      const doomed = new Set(idleNames)
      for (const row of result.stdout.split('\n').filter(Boolean)) {
        const [name, expires] = row.trim().split(/\s+/)
        if (!Number(expires) || Number(expires) < now) doomed.add(name)
      }
      for (const name of doomed) await run(['rm', '-f', name])
      return [...doomed]
    },
  }
}

export class LimitError extends Error {}
