// Shown before an exercise starts (VN-10).
export function MotionNotice() {
  return (
    <p className="rounded-md border border-hp-warn/50 bg-hp-warn/10 px-3 py-2 text-sm text-pretty text-hp-warn-ink">
      この演習には、警告ランプの点滅（1秒あたり約2回まで）と警告表示が含まれます。画面右上の「アニメーションを減らす」で、動きを色と文字の変化だけにできます。
    </p>
  )
}
