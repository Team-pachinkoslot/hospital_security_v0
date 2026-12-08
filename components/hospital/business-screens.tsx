// Mock business screens for the hospital page. Every name, ID and image here is
// fictitious and generated for the exercise (visual requirements 2.4, 6.4).

import type { ScreenKind } from '@/lib/exercise/types'

function DummyNote() {
  return <p className="text-xs text-muted-foreground">表示中の患者・数値はすべて演習用のダミーデータです。</p>
}

// ---------- Electronic health record (VX-05) ----------
export function EhrScreen({ inputDisabled }: { inputDisabled: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-6 gap-y-1 rounded-md border-l-[6px] border-hp-ward bg-hp-ward/5 px-4 py-3 text-sm sm:grid-cols-[auto_1fr_auto]">
        <div>
          <p className="text-xs text-muted-foreground">患者ID</p>
          <p className="font-mono font-bold">EX-0123-456</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">氏名（架空）</p>
          <p className="text-lg font-bold">
            演習 太郎<span className="ml-2 text-sm font-normal text-muted-foreground">エンシュウ タロウ</span>
          </p>
          <p className="text-xs text-muted-foreground">72歳・男性・血液型 A+・4F 東病棟 412号</p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span className="rounded border border-hp-down-ink px-1.5 py-0.5 text-xs font-bold text-hp-down-ink">
            アレルギー：ペニシリン系
          </span>
          <span className="rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground">転倒リスク：中</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="オーダー一覧">
          <h3 className="mb-1.5 text-sm font-semibold">オーダー一覧</h3>
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-2 py-1.5 font-medium">時刻</th>
                <th scope="col" className="px-2 py-1.5 font-medium">内容</th>
                <th scope="col" className="px-2 py-1.5 font-medium">状態</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['09:10', '血液検査（CBC・生化学）', '結果確認済'],
                ['09:40', '胸部X線', '撮影済'],
                ['10:05', '点滴（生理食塩液 500mL）', '実施中'],
                ['11:00', '心電図', '予定'],
              ].map(([time, order, state]) => (
                <tr key={order} className="border-t border-border">
                  <td className="px-2 py-1.5 font-mono text-xs">{time}</td>
                  <td className="px-2 py-1.5">{order}</td>
                  <td className="px-2 py-1.5 text-xs">{state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-label="経過記録">
          <h3 className="mb-1.5 text-sm font-semibold">経過記録</h3>
          <ol className="flex flex-col gap-2 text-sm">
            <li className="rounded-md bg-muted px-3 py-2">
              <p className="text-xs text-muted-foreground">本日 08:30・看護師（架空）</p>
              <p>体温 36.8℃、血圧 128/76。夜間の睡眠は良好。</p>
            </li>
            <li className="rounded-md bg-muted px-3 py-2">
              <p className="text-xs text-muted-foreground">本日 09:55・医師（架空）</p>
              <p>検査結果を確認。点滴を継続し、午後に再評価する。</p>
            </li>
          </ol>
          <label className="mt-2 block text-xs text-muted-foreground" htmlFor="ehr-note">
            経過記録を入力
          </label>
          <textarea
            id="ehr-note"
            rows={2}
            disabled={inputDisabled}
            placeholder={inputDisabled ? '電子入力は停止中です（紙の記録用紙を使用）' : '演習用の入力欄です（保存されません）'}
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          />
        </section>
      </div>
      <DummyNote />
    </div>
  )
}

// ---------- Billing (VX-06) ----------
export function BillingScreen() {
  const rows = [
    ['0412', '演習 花子', '内科', '¥1,820', '計算済'],
    ['0415', '試験 次郎', '整形外科', '¥3,440', '計算中'],
    ['0418', '模擬 三郎', '眼科', '¥990', '待ち'],
    ['0421', '仮名 四季', '小児科', '¥0', '待ち'],
    ['0423', '架空 五月', '皮膚科', '¥1,210', '待ち'],
  ]
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-6 text-sm">
        <p>
          会計待ち <span className="font-mono text-2xl font-bold">5</span> 人
        </p>
        <p>
          平均待ち時間 <span className="font-mono text-2xl font-bold">12</span> 分
        </p>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-muted text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-2 py-1.5 font-medium">受付番号</th>
            <th scope="col" className="px-2 py-1.5 font-medium">氏名（架空）</th>
            <th scope="col" className="px-2 py-1.5 font-medium">診療科</th>
            <th scope="col" className="px-2 py-1.5 text-right font-medium">請求額</th>
            <th scope="col" className="px-2 py-1.5 font-medium">状態</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([no, name, dept, amount, state]) => (
            <tr key={no} className="border-t border-border">
              <td className="px-2 py-1.5 font-mono">{no}</td>
              <td className="px-2 py-1.5">{name}</td>
              <td className="px-2 py-1.5">{dept}</td>
              <td className="px-2 py-1.5 text-right font-mono">{amount}</td>
              <td className="px-2 py-1.5 text-xs">{state}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <DummyNote />
    </div>
  )
}

// ---------- Outpatient reservations (VX-06) ----------
export function ReservationScreen() {
  const slots = [
    ['09:00', '内科', 3, 4],
    ['09:30', '内科', 4, 4],
    ['10:00', '整形外科', 2, 3],
    ['10:30', '眼科', 1, 3],
    ['11:00', '小児科', 3, 3],
    ['11:30', '皮膚科', 0, 2],
  ] as const
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        本日の予約 <span className="font-mono text-2xl font-bold">40</span> 件（架空）
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {slots.map(([time, dept, booked, capacity]) => (
          <li key={time} className="rounded-md border border-border border-l-4 border-l-hp-outpatient px-3 py-2">
            <p className="font-mono text-sm font-bold">{time}</p>
            <p className="text-sm">{dept}</p>
            <p className="text-xs text-muted-foreground">
              予約 {booked} / 枠 {capacity}
            </p>
          </li>
        ))}
      </ul>
      <DummyNote />
    </div>
  )
}

// ---------- PACS with a synthetic image (VX-06) ----------
export function PacsScreen() {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 rounded-md bg-[#05090c] p-3 text-[#cfe3ea] md:grid-cols-[10rem_1fr]">
        <ul className="flex flex-col gap-1.5 text-xs">
          {['シリーズ1 正面', 'シリーズ2 側面', 'シリーズ3 参考'].map((series, index) => (
            <li
              key={series}
              className={`rounded px-2 py-1.5 ${index === 0 ? 'bg-white/15 font-medium' : 'bg-white/5'}`}
            >
              {series}
            </li>
          ))}
        </ul>
        <figure className="flex flex-col gap-1">
          <svg viewBox="0 0 320 220" className="h-auto w-full rounded bg-black" role="img" aria-label="図形から生成した合成のダミー画像">
            <defs>
              <radialGradient id="pacs-a" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#d9d9d9" />
                <stop offset="100%" stopColor="#111" />
              </radialGradient>
              <radialGradient id="pacs-b" cx="50%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#777" />
                <stop offset="100%" stopColor="#000" />
              </radialGradient>
            </defs>
            <rect width="320" height="220" fill="url(#pacs-b)" />
            <ellipse cx="115" cy="115" rx="52" ry="78" fill="url(#pacs-a)" opacity="0.55" />
            <ellipse cx="205" cy="115" rx="52" ry="78" fill="url(#pacs-a)" opacity="0.55" />
            <circle cx="160" cy="70" r="14" fill="#bbb" opacity="0.4" />
            <g stroke="#9ab" strokeWidth="1" opacity="0.35" fill="none">
              {[0, 1, 2, 3, 4].map((i) => (
                <path key={i} d={`M70 ${70 + i * 22} Q160 ${60 + i * 22} 250 ${70 + i * 22}`} />
              ))}
            </g>
            <text x="8" y="16" fontSize="10" fill="#8fb">EX-0123-456 / 演習用</text>
            <text x="8" y="212" fontSize="10" fill="#8fb">合成画像（実在の画像ではありません）</text>
          </svg>
          <figcaption className="text-xs text-[#9fb6c1]">図形から生成した合成画像です。実在患者の画像は使用していません。</figcaption>
        </figure>
      </div>
      <DummyNote />
    </div>
  )
}

export const sampleFiles = [
  '紹介状_テンプレート.docx',
  '検査依頼書_様式2.xlsx',
  '勤務表_12月.xlsx',
  '院内マニュアル_感染対策.pdf',
  '会議資料_医療安全.pptx',
]

export function FilesScreen() {
  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-border rounded-md border border-border text-sm">
        {sampleFiles.map((name, index) => (
          <li key={name} className="flex items-center gap-2 px-3 py-2">
            <FileIcon />
            <span className="flex-1">{name}</span>
            <span className="font-mono text-xs text-muted-foreground">12/0{index + 1} 08:1{index}</span>
          </li>
        ))}
      </ul>
      <DummyNote />
    </div>
  )
}

export function MealScreen() {
  return (
    <div className="flex flex-col gap-3">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-2 py-1.5 font-medium">病棟</th>
            <th scope="col" className="px-2 py-1.5 text-right font-medium">常食</th>
            <th scope="col" className="px-2 py-1.5 text-right font-medium">治療食</th>
            <th scope="col" className="px-2 py-1.5 font-medium">発注</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['4F 東', 38, 12],
            ['4F 西', 41, 9],
            ['3F', 22, 6],
          ].map(([ward, normal, special]) => (
            <tr key={ward} className="border-t border-border">
              <td className="px-2 py-1.5">{ward}</td>
              <td className="px-2 py-1.5 text-right font-mono">{normal}</td>
              <td className="px-2 py-1.5 text-right font-mono">{special}</td>
              <td className="px-2 py-1.5 text-xs">送信済（架空）</td>
            </tr>
          ))}
        </tbody>
      </table>
      <DummyNote />
    </div>
  )
}

export function ReceptionScreen() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {['1031', '1032', '1033'].map((no, index) => (
          <div key={no} className="rounded-md bg-[#0b1419] px-4 py-2 text-center">
            <p className="text-[11px] text-[#9fb6c1]">{index === 0 ? '呼出中' : '次'}</p>
            <p className="font-mono text-2xl font-bold tracking-widest text-[#fbbf24]">{no}</p>
          </div>
        ))}
      </div>
      <p className="text-sm">
        受付待ち <span className="font-mono text-2xl font-bold">8</span> 人・待ち時間 約15分（架空）
      </p>
      <DummyNote />
    </div>
  )
}

export function NormalScreen({ screen, inputDisabled }: { screen: ScreenKind; inputDisabled: boolean }) {
  switch (screen) {
    case 'ehr':
      return <EhrScreen inputDisabled={inputDisabled} />
    case 'billing':
      return <BillingScreen />
    case 'reservation':
      return <ReservationScreen />
    case 'pacs':
      return <PacsScreen />
    case 'files':
      return <FilesScreen />
    case 'meal':
      return <MealScreen />
    default:
      return <ReceptionScreen />
  }
}

function FileIcon({ locked = false }: { locked?: boolean }) {
  return (
    <svg viewBox="0 0 14 16" className="size-4 shrink-0" aria-hidden="true">
      <path d="M2 1h7l3 3v11H2Z" fill="none" stroke="var(--muted-foreground)" strokeWidth="1.2" />
      {locked && (
        <g>
          <rect x="4" y="8" width="6" height="5" rx="1" fill="var(--hp-status-down)" />
          <path d="M5.3 8V6.8a1.7 1.7 0 0 1 3.4 0V8" fill="none" stroke="var(--hp-status-down)" strokeWidth="1.1" />
        </g>
      )}
    </svg>
  )
}

// ---------- Damage displays (VX-07) ----------

// 1) Connection error
export function ConnectionError({
  reason,
  progress,
}: {
  reason: 'isolated' | 'restoring' | 'auth'
  progress?: number | null
}) {
  const percent = Math.round((progress ?? 0) * 100)
  const message = {
    isolated: 'このサーバーは情報システム担当によりネットワークから切り離されています。復旧までお待ちください。',
    restoring: 'バックアップからの復元作業中です。完了するまで利用できません。',
    auth: '認証サーバーに接続できないため、ログオンできません。',
  }[reason]
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-md border border-dashed border-border bg-background p-8 text-center">
      <svg viewBox="0 0 40 40" className="size-12" aria-hidden="true">
        <path d="M8 20h8M24 20h8" stroke="var(--muted-foreground)" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="14" y="13" width="4" height="14" rx="1" fill="var(--muted-foreground)" />
        <rect x="22" y="13" width="4" height="14" rx="1" fill="var(--muted-foreground)" />
        <path d="M17 8 23 32" stroke="var(--hp-status-down)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <p className="text-lg font-bold">サーバーに接続できません</p>
      <p className="max-w-md text-sm text-pretty text-muted-foreground">{message}</p>
      <p className="font-mono text-xs text-muted-foreground">
        エラーコード：EX-{reason === 'auth' ? 'AUTH' : 'CONN'}-503（演習用）
      </p>
      {reason === 'restoring' && (
        <div className="w-64">
          <div
            role="progressbar"
            aria-label="復元の進捗"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="hp-flow h-full bg-hp-recovering transition-[width] duration-700" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1 font-mono text-xs text-hp-recovering-ink">{percent}%</p>
        </div>
      )}
    </div>
  )
}

// 3) Ransom note created for the exercise. Calm wording, no threats (2.5).
export function ExerciseRansomNote({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-md bg-[#1b252b] p-6 text-[#e6f1f5] ${className}`}>
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 24 24" className="size-9 shrink-0" aria-hidden="true">
          <rect x="4" y="10" width="16" height="12" rx="2" fill="var(--hp-status-down-glow)" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="var(--hp-status-down-glow)" strokeWidth="2" />
        </svg>
        <div>
          <p className="text-xs tracking-widest text-[#fbbf24]">演習用の模擬表示</p>
          <p className="text-lg font-bold">このシステムのファイルは使えない状態になりました</p>
        </div>
      </div>
      <div className="mt-4 space-y-2 text-sm leading-relaxed text-pretty text-[#cfe3ea]">
        <p>
          演習シナリオにより、このシステムのファイルが目印付きの名前に置き換えられました。実際の暗号化は行われていません。
        </p>
        <p>
          実際の被害では、画面に「復号のための連絡」を求める文面が表示されます。表示された連絡先には連絡せず、端末の電源は切らずにネットワークから外し、院内の連絡体制に従って情報システム担当へ報告してください。
        </p>
      </div>
      <p className="mt-4 font-mono text-xs text-[#9fb6c1]">README_演習用.txt</p>
    </div>
  )
}

// AN-03: static noise, then the lock screen.
export function EncryptedLockScreen() {
  return (
    <div className="relative min-h-72 overflow-hidden rounded-md">
      <ExerciseRansomNote className="hp-fade-in-late min-h-72" />
      <div className="hp-noise absolute inset-0" aria-hidden="true" />
    </div>
  )
}

// 2) Renamed file list, changing from the top one by one (AN-03).
export function RenamedFileList() {
  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-border rounded-md border border-border text-sm">
        {sampleFiles.map((name, index) => {
          const delay = `${index * 320}ms`
          return (
            <li key={name} className="flex items-center gap-2 px-3 py-2">
              <span className="grid">
                <span className="hp-rename-out [grid-area:1/1]" style={{ animationDelay: delay }}>
                  <FileIcon />
                </span>
                <span className="hp-rename-in [grid-area:1/1]" style={{ animationDelay: delay }}>
                  <FileIcon locked />
                </span>
              </span>
              <span className="grid flex-1">
                <span className="hp-rename-out [grid-area:1/1]" style={{ animationDelay: delay }}>
                  {name}
                </span>
                <span
                  className="hp-rename-in font-mono text-hp-down-ink [grid-area:1/1]"
                  style={{ animationDelay: delay }}
                >
                  {name}.locked-ex
                </span>
              </span>
            </li>
          )
        })}
        <li
          className="hp-rename-in flex items-center gap-2 bg-hp-down/5 px-3 py-2 font-medium"
          style={{ animationDelay: `${sampleFiles.length * 320}ms` }}
        >
          <FileIcon />
          README_演習用.txt
          <span className="ml-auto text-xs text-hp-down-ink">新しく作成されたファイル</span>
        </li>
      </ul>
      <ExerciseRansomNote />
    </div>
  )
}

// ---------- Paper operation (BCP) (VX-13) ----------
export function PaperSlip() {
  return (
    <div className="hp-paper rounded-md border border-paper-line p-5 shadow-sm">
      <div className="flex items-baseline justify-between border-b-2 border-paper-ink/60 pb-1">
        <p className="text-base font-bold tracking-widest">外来受付票（紙運用）</p>
        <p className="text-xs">BCP 様式1・演習用</p>
      </div>
      <dl className="mt-3 grid grid-cols-[6rem_1fr] gap-y-[7px] font-hand text-[15px] leading-[21px]">
        <dt className="font-sans text-xs leading-[21px]">受付番号</dt>
        <dd>1034</dd>
        <dt className="font-sans text-xs leading-[21px]">氏名（架空）</dt>
        <dd>演習 太郎</dd>
        <dt className="font-sans text-xs leading-[21px]">診療科</dt>
        <dd>内科（再診）</dd>
        <dt className="font-sans text-xs leading-[21px]">来院時刻</dt>
        <dd>10:42</dd>
        <dt className="font-sans text-xs leading-[21px]">記入者</dt>
        <dd>受付 A（架空）</dd>
      </dl>
    </div>
  )
}
