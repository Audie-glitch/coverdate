import { daysLeft } from './engine'
import { addDays, addMonths, todayISO, type AppState, type Item } from './types'

function monthsAgo(today: string, months: number): string {
  return addMonths(today, -months)
}

function stub(boughtOn: string, warrantyMonths: number): Item {
  return {
    id: 'tmp',
    name: 'tmp',
    boughtOn,
    warrantyMonths,
    warrantyEnd: '',
    store: '',
    receiptNote: '',
    claimNote: '',
    claimed: false,
    claimedAt: null,
  }
}

function blenderBought(today: string): string {
  const elevenBack = monthsAgo(today, 11)
  const left = daysLeft(stub(elevenBack, 12), today)
  if (left !== null && left <= 30) return elevenBack
  const extra = (left ?? 31) - 21
  return addDays(elevenBack, -Math.max(1, extra))
}

function product(
  id: string,
  name: string,
  boughtOn: string,
  warrantyMonths: number,
  store: string,
  receiptNote: string,
): Item {
  return {
    id,
    name,
    boughtOn,
    warrantyMonths,
    warrantyEnd: '',
    store,
    receiptNote,
    claimNote: '',
    claimed: false,
    claimedAt: null,
  }
}

export function sampleState(today = todayISO()): AppState {
  return {
    items: [
      product(
        'sample-laptop',
        'Laptop',
        monthsAgo(today, 11),
        24,
        'Apple Store',
        'MBA 14, order A1842. Box in the hall closet.',
      ),
      product(
        'sample-blender',
        'Blender',
        blenderBought(today),
        12,
        'Target',
        'Ninja pitcher set. Keep the slip in the utensil drawer.',
      ),
      product(
        'sample-headphones',
        'Headphones',
        monthsAgo(today, 14),
        12,
        'Amazon',
        'WH-1000XM, sold by Amazon. Serial in the case.',
      ),
    ],
  }
}
