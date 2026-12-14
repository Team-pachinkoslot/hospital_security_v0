import { NotFoundPanel } from '@/components/common/not-found-panel'

export default function NotFound() {
  return (
    <NotFoundPanel title="ページが見つかりません">
      <p>URLが間違っているか、ページが移動した可能性があります。</p>
      <p>シナリオ一覧から演習を始め直してください。</p>
    </NotFoundPanel>
  )
}
