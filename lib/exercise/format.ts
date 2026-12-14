export function formatSimClock(minutes: number): string {
  const totalSeconds = Math.max(0, Math.floor(minutes * 60 + 1e-6))
  const minutePart = Math.floor(totalSeconds / 60)
  const secondPart = totalSeconds % 60
  return `${String(minutePart).padStart(2, '0')}:${String(secondPart).padStart(2, '0')}`
}

// Real time needed to play `simMinutes` at the given speed, e.g. "約5分" or "約40秒".
export function formatRealDuration(simMinutes: number, speed: number): string {
  const seconds = Math.round((simMinutes * 60) / speed)
  if (seconds < 60) return `約${seconds}秒`
  const minutes = Math.round(seconds / 6) / 10
  return `約${Number.isInteger(minutes) ? minutes : minutes.toFixed(1)}分`
}

// "シミュレーション30分（実時間 約5分）"
export function formatScenarioDuration(simMinutes: number, speed: number): string {
  return `シミュレーション${simMinutes}分（実時間 ${formatRealDuration(simMinutes, speed)}）`
}
