export type Status = 'ok' | 'soon' | 'expired' | 'unknown'

export type Item = {
  id: string
  name: string
  boughtOn: string
  warrantyMonths: number | null
  warrantyEnd: string
  store: string
  receiptNote: string
  claimNote: string
  claimed: boolean
  claimedAt: string | null
}

export type AppState = {
  items: Item[]
}

export const SOON_WINDOW_DAYS = 30

export function uid(): string {
  return crypto.randomUUID()
}

export function emptyState(): AppState {
  return { items: [] }
}

export function isNonempty(state: AppState): boolean {
  return state.items.length > 0
}

export function todayISO(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return todayISO(date)
}

export function addMonths(iso: string, months: number): string {
  const date = parseISODate(iso)
  const day = date.getDate()
  date.setDate(1)
  date.setMonth(date.getMonth() + months)
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  date.setDate(Math.min(day, last))
  return todayISO(date)
}

export function daysBetween(fromISO: string, toISO: string): number {
  const from = parseISODate(fromISO)
  const to = parseISODate(toISO)
  return Math.round((to.getTime() - from.getTime()) / 86_400_000)
}

export function formatDate(iso: string): string {
  if (!isISODate(iso)) return iso
  return parseISODate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDays(count: number): string {
  const abs = Math.abs(count)
  return `${abs} day${abs === 1 ? '' : 's'}`
}

export function asMonths(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(n) || n < 1 || n > 600) return null
  return n
}
