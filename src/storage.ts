import { asMonths, emptyState, isISODate, type AppState, type Item } from './types'

export const STORAGE_KEY = 'coverdate-v1'

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function asDateField(value: unknown): string {
  return isString(value) && isISODate(value) ? value : ''
}

function asItem(value: unknown): Item | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Item>
  if (!isString(row.id) || !isString(row.name)) return null
  const name = row.name.trim()
  if (!name) return null
  const warrantyMonths = asMonths(row.warrantyMonths)
  const claimed = row.claimed === true
  const claimedAt = claimed && isString(row.claimedAt) && isISODate(row.claimedAt) ? row.claimedAt : null
  return {
    id: row.id,
    name,
    boughtOn: asDateField(row.boughtOn),
    warrantyMonths,
    warrantyEnd: asDateField(row.warrantyEnd),
    store: isString(row.store) ? row.store.trim() : '',
    receiptNote: isString(row.receiptNote) ? row.receiptNote.trim() : '',
    claimNote: isString(row.claimNote) ? row.claimNote.trim() : '',
    claimed,
    claimedAt,
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) return emptyState()
    const items = parsed.items.map(asItem).filter((row): row is Item => row !== null)
    return { items }
  } catch {
    return emptyState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: state.items }))
}
