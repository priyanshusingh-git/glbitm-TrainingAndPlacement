/**
 * Returns the current Indian academic / campus placement cycle (July -> June).
 * Example: December 2026 -> "2026-27", March 2027 -> "2026-27", August 2027 -> "2027-28".
 */
export function getCurrentPlacementCycle(date = new Date()): string {
  const year = date.getFullYear()
  const month = date.getMonth() // 0-indexed (6 = July)
  const startYear = month >= 6 ? year : year - 1
  const endShort = String(startYear + 1).slice(-2)
  return `${startYear}-${endShort}`
}

/**
 * Returns selectable academic placement cycles centered around the current year.
 */
export function getPlacementCycleOptions(date = new Date()): string[] {
  const year = date.getFullYear()
  const month = date.getMonth()
  const currentStart = month >= 6 ? year : year - 1
  return [-2, -1, 0, 1, 2].map((offset) => {
    const start = currentStart + offset
    return `${start}-${String(start + 1).slice(-2)}`
  })
}
