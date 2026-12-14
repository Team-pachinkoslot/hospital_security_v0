import { storageMissing } from '@/lib/exercise/persistence'

// Shown when no shared storage (Redis) is configured on Vercel. Exercises then
// run in the browser: they work, but only within one browser.
export function StorageSetupNotice() {
  if (!storageMissing()) return null
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/50 px-4 py-3 text-sm">
      <p className="text-pretty">
        <span className="font-medium">演習データはこのブラウザに保存されます。</span>
        Blue・White・病院の業務画面などの役割ごとの画面は、同じブラウザの別タブ・別ウィンドウで開いてください（大型モニタに映す場合も、同じパソコンのブラウザから表示します）。
      </p>
      <details className="text-muted-foreground">
        <summary className="cursor-pointer hover:text-foreground">役割ごとに別の端末で参加したい場合（管理者向け）</summary>
        <p className="mt-2 text-pretty">
          複数の端末で同じ演習を共有するには、サーバー側の保存先としてRedisが必要です。Vercelの「Storage」から「Upstash for Redis」を作成してこのプロジェクトに接続し（環境変数{' '}
          <code className="font-mono">KV_REST_API_URL</code> と <code className="font-mono">KV_REST_API_TOKEN</code>{' '}
          が追加されます）、再デプロイすると自動で切り替わります。設定しなくても演習は行えます。
        </p>
      </details>
    </div>
  )
}
