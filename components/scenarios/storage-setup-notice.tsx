import { storageMissing } from '@/lib/exercise/persistence'

// Shown on Vercel when no shared storage (Redis) is configured. Without it the
// exercise cannot be run, so explain the cause and how to fix it.
export function StorageSetupNotice() {
  if (!storageMissing()) return null
  return (
    <section
      role="alert"
      aria-labelledby="storage-setup-heading"
      className="flex flex-col gap-3 rounded-lg border-2 border-destructive/50 bg-destructive/5 p-5 text-sm"
    >
      <h2 id="storage-setup-heading" className="text-base font-bold text-destructive">
        演習を始めるには、保存先（Redis）の設定が必要です
      </h2>
      <p className="text-pretty">
        Vercelではリクエストごとに別のサーバーが応答するため、演習データをサーバーのメモリに置くと、作成した直後でも「演習が見つかりません」になります。共有の保存先としてRedisを接続してください（無料プランで足ります）。
      </p>
      <ol className="flex list-decimal flex-col gap-1 pl-5">
        <li>Vercelのプロジェクト画面で「Storage」タブを開く</li>
        <li>「Create Database」から「Upstash for Redis」を選んで作成し、このプロジェクトに接続する</li>
        <li>
          環境変数 <code className="font-mono">KV_REST_API_URL</code> と{' '}
          <code className="font-mono">KV_REST_API_TOKEN</code> が追加されたことを「Settings → Environment Variables」で確認する
        </li>
        <li>「Deployments」から最新のデプロイを「Redeploy」する（環境変数は再デプロイ後に反映されます）</li>
      </ol>
      <p className="text-muted-foreground">
        Upstashを直接使う場合は、<code className="font-mono">UPSTASH_REDIS_REST_URL</code> と{' '}
        <code className="font-mono">UPSTASH_REDIS_REST_TOKEN</code> でも動きます。ローカル（pnpm dev）では設定は不要です。
      </p>
    </section>
  )
}
