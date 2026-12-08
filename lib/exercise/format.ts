export function formatSimClock(minutes: number): string {
  const totalSeconds = Math.max(0, Math.floor(minutes * 60 + 1e-6))
  const minutePart = Math.floor(totalSeconds / 60)
  const secondPart = totalSeconds % 60
  return `${String(minutePart).padStart(2, '0')}:${String(secondPart).padStart(2, '0')}`
}
