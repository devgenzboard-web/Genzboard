/** Format seconds into human-readable duration (e.g. "1m 45s") */
export function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '0s'
  if (sec < 60) return `${sec.toFixed(1)}s`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}
