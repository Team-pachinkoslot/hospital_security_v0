import { NotFoundPanel } from '@/components/common/not-found-panel'
import { StorageSetupNotice } from '@/components/scenarios/storage-setup-notice'

export default function ExerciseNotFound() {
  return (
    <NotFoundPanel title="演習が見つかりません">
      <StorageSetupNotice />
      <p>次のような理由が考えられます。</p>
      <ul className="list-disc pl-5">
        <li>URLが途中で切れている、または間違っている</li>
        <li>演習の保存期間（作成から7日間）を過ぎた</li>
        <li>サーバーの再起動などで演習データが失われた</li>
      </ul>
      <p>お手数ですが、シナリオ一覧から新しい演習を作成してください。</p>
    </NotFoundPanel>
  )
}
