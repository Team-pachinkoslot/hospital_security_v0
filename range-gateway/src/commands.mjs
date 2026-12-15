// Parses a command line WITHOUT a shell and checks it against the allowlist.
// Only plain commands joined by "|" are accepted; each part becomes an argv
// array that is run with `docker exec` directly (no sh -c), so ; && $( ) > <
// and backticks have no special meaning and are rejected up front.

export const ALLOWED = {
  ls: 'ファイルの一覧',
  cat: 'ファイルの中身を表示',
  head: '先頭を表示（例: head -n 20 ファイル）',
  tail: '末尾を表示（例: tail -n 20 ファイル）',
  grep: '文字列で絞り込み（例: grep 失敗 /var/log/range/*.log）',
  wc: '行数などを数える（例: wc -l ファイル）',
  sort: '並べ替え',
  uniq: '重複をまとめる（例: sort | uniq -c）',
  find: 'ファイルを探す（例: find /var/log/range -name "*.log"）',
  whoami: '自分のユーザー名',
  hostname: 'ホスト名',
  date: '現在の時刻',
  pwd: '現在のディレクトリ',
  id: 'ユーザーID',
  echo: '文字を表示',
}

const MAX_LINE = 300
const MAX_SEGMENTS = 3
const MAX_ARGS = 16
const MAX_ARG_LENGTH = 200
const FORBIDDEN_FIND = new Set(['-exec', '-execdir', '-ok', '-okdir', '-delete', '-fprint', '-fprint0', '-fprintf', '-fls'])

export class CommandError extends Error {}

// Splits into words honoring '…', "…" and backslash escapes. Returns segments split on unquoted |.
export function tokenize(line) {
  const segments = [[]]
  let word = null
  let quote = null
  const push = () => {
    if (word !== null) segments[segments.length - 1].push(word)
    word = null
  }
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === quote) quote = null
      else if (ch === '\\' && quote === '"' && i + 1 < line.length) word += line[++i]
      else word += ch
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      word ??= ''
    } else if (ch === '\\' && i + 1 < line.length) {
      word = (word ?? '') + line[++i]
    } else if (ch === ' ' || ch === '\t') {
      push()
    } else if (ch === '|') {
      push()
      segments.push([])
    } else if (';&<>`'.includes(ch) || (ch === '$' && line[i + 1] === '(')) {
      throw new CommandError(`「${ch}」は使えません。コマンドは | でのみつなげられます`)
    } else {
      word = (word ?? '') + ch
    }
  }
  if (quote) throw new CommandError('引用符が閉じられていません')
  push()
  return segments
}

// Returns a list of argv arrays, or { builtin: 'help' }.
export function parseCommandLine(line) {
  if (typeof line !== 'string') throw new CommandError('コマンドが空です')
  const trimmed = line.trim()
  if (!trimmed) throw new CommandError('コマンドが空です')
  if (trimmed.length > MAX_LINE) throw new CommandError(`コマンドが長すぎます（${MAX_LINE}文字まで）`)
  if (/[\u0000-\u0008\u000a-\u001f\u007f]/.test(trimmed)) throw new CommandError('制御文字は使えません')
  if (trimmed === 'help') return { builtin: 'help' }

  const segments = tokenize(trimmed)
  if (segments.length > MAX_SEGMENTS) throw new CommandError(`| でつなげられるのは${MAX_SEGMENTS}個までです`)
  for (const argv of segments) {
    if (argv.length === 0) throw new CommandError('| の前後にコマンドがありません')
    const [name, ...args] = argv
    if (!Object.hasOwn(ALLOWED, name)) {
      throw new CommandError(`「${name}」は使えません。help で使えるコマンドを確認してください`)
    }
    if (args.length > MAX_ARGS) throw new CommandError('引数が多すぎます')
    for (const arg of args) {
      if (arg.length > MAX_ARG_LENGTH) throw new CommandError('引数が長すぎます')
    }
    if (name === 'find' && args.some((arg) => FORBIDDEN_FIND.has(arg))) {
      throw new CommandError('find の -exec や -delete などは使えません')
    }
    if (name === 'tail' && args.some((arg) => /^-[a-zA-Z]*[fF]/.test(arg))) {
      throw new CommandError('tail -f は使えません（応答が返らないため）')
    }
  }
  return { pipeline: segments }
}

export function helpText() {
  const rows = Object.entries(ALLOWED).map(([name, note]) => `  ${name.padEnd(9)}${note}`)
  return [
    '使えるコマンド（演習用の隔離された環境で実行されます）:',
    ...rows,
    '',
    'ログは /var/log/range/ にあります。ホストごとに <ホストID>.log です。',
    '例: ls /var/log/range',
    '    grep -i fail /var/log/range/*.log',
    '    cat /var/log/range/web.log | grep 不審 | wc -l',
    '',
    '使えないもの: シェルの機能（; && > < $( )）、cd、tail -f、ネットワーク接続',
  ].join('\n')
}
