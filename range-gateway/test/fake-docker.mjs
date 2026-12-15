// Fake docker CLI: records calls and emulates a sandbox with in-memory files.
export function fakeDocker() {
  const calls = []
  const containers = new Map()
  const run = async (args, { input = '' } = {}) => {
    calls.push(args)
    const [cmd] = args
    if (cmd === 'inspect') return containers.has(args.at(-1)) ? { code: 0, stdout: 'true\n', stderr: '' } : { code: 1, stdout: '', stderr: 'no such' }
    if (cmd === 'ps') return { code: 0, stdout: [...containers.keys()].map((n) => `${n} ${containers.get(n).expires}`).join('\n'), stderr: '' }
    if (cmd === 'run') {
      const name = args[args.indexOf('--name') + 1]
      const expires = args.find((a) => a.startsWith('hospital-range.expires=')).split('=')[1]
      containers.set(name, { files: {}, expires })
      return { code: 0, stdout: 'id\n', stderr: '' }
    }
    if (cmd === 'rm') { containers.delete(args.at(-1)); return { code: 0, stdout: '', stderr: '' } }
    if (cmd === 'exec') {
      const name = args.find((a) => a.startsWith('range-'))
      const rest = args.slice(args.indexOf(name) + 1)
      if (rest[0] === 'sh') { containers.get(name).files[rest.at(-1)] = input; return { code: 0, stdout: '', stderr: '' } }
      const argv = rest.slice(4) // timeout -s KILL N
      const files = containers.get(name).files
      if (argv[0] === 'find') {
        const re = new RegExp('^' + argv.at(-1).replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$')
        const found = Object.keys(files).filter((p) => p.startsWith(argv[1] + '/') && re.test(p.split('/').pop()))
        return { code: 0, stdout: found.join('\n') + '\n', stderr: '' }
      }
      if (argv[0] === 'ls') return { code: 0, stdout: Object.keys(files).map((f) => f.split('/').pop()).join('\n') + '\n', stderr: '' }
      if (argv[0] === 'cat') return { code: 0, stdout: files[argv[1]] ?? '', stderr: '' }
      if (argv[0] === 'grep') return { code: 0, stdout: (argv[2] ? files[argv[2]] ?? '' : input).split('\n').filter((l) => l.includes(argv[1])).join('\n') + '\n', stderr: '' }
      if (argv[0] === 'wc') return { code: 0, stdout: `${input.split('\n').filter(Boolean).length}\n`, stderr: '' }
      return { code: 0, stdout: '', stderr: '' }
    }
    return { code: 0, stdout: '', stderr: '' }
  }
  return { run, calls, containers }
}
