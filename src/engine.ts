import {
  SOON_WINDOW_DAYS,
  addMonths,
  daysBetween,
  formatDays,
  isISODate,
  todayISO,
  type AppState,
  type Item,
  type Status,
} from './types'

export function coverEnd(item: Item): string | null {
  if (isISODate(item.warrantyEnd)) return item.warrantyEnd
  if (isISODate(item.boughtOn) && item.warrantyMonths !== null) {
    return addMonths(item.boughtOn, item.warrantyMonths)
  }
  return null
}

export function daysLeft(item: Item, today = todayISO()): number | null {
  const end = coverEnd(item)
  if (!end) return null
  return daysBetween(today, end)
}

export function statusOf(item: Item, today = todayISO()): Status {
  const left = daysLeft(item, today)
  if (left === null) return 'unknown'
  if (left < 0) return 'expired'
  if (left <= SOON_WINDOW_DAYS) return 'soon'
  return 'ok'
}

export function statusLabel(status: Status): string {
  if (status === 'soon') return 'SOON'
  if (status === 'expired') return 'EXPIRED'
  if (status === 'unknown') return 'UNKNOWN'
  return 'OK'
}

export function coverCopy(item: Item, today = todayISO()): string {
  const left = daysLeft(item, today)
  if (left === null) return 'Cover window unknown'
  if (left < 0) return `Expired ${formatDays(left)} ago`
  if (left === 0) return 'Cover ends today'
  return `${formatDays(left)} left`
}

export function sortItems(items: Item[], today = todayISO()): Item[] {
  return [...items].sort((left, right) => {
    const leftDays = daysLeft(left, today)
    const rightDays = daysLeft(right, today)
    if (leftDays === null && rightDays === null) return left.name.localeCompare(right.name)
    if (leftDays === null) return 1
    if (rightDays === null) return -1
    if (leftDays !== rightDays) return leftDays - rightDays
    return left.name.localeCompare(right.name)
  })
}

export type Counts = {
  ok: number
  soon: number
  expired: number
  unknown: number
}

export function countsOf(items: Item[], today = todayISO()): Counts {
  const counts: Counts = { ok: 0, soon: 0, expired: 0, unknown: 0 }
  for (const item of items) {
    counts[statusOf(item, today)] += 1
  }
  return counts
}

export function addItem(state: AppState, item: Item): AppState {
  return { items: [item, ...state.items] }
}

export function dropItem(state: AppState, id: string): AppState {
  return { items: state.items.filter((row) => row.id !== id) }
}

export function setClaimNote(state: AppState, id: string, claimNote: string): AppState {
  return {
    items: state.items.map((row) => (row.id === id ? { ...row, claimNote: claimNote.trim() } : row)),
  }
}

export function markClaimed(state: AppState, id: string, today = todayISO()): AppState {
  return {
    items: state.items.map((row) =>
      row.id === id ? { ...row, claimed: true, claimedAt: today } : row,
    ),
  }
}
