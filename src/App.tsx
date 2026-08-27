import { useEffect, useMemo, useRef, useState } from 'react'
import {
  addItem,
  countsOf,
  coverCopy,
  coverEnd,
  dropItem,
  markClaimed,
  setClaimNote,
  sortItems,
  statusLabel,
  statusOf,
} from './engine'
import { sampleState } from './sample'
import { loadState, saveState, STORAGE_KEY } from './storage'
import {
  asMonths,
  emptyState,
  formatDate,
  isNonempty,
  todayISO,
  uid,
  type Item,
} from './types'
import './App.css'

type Pending =
  | { kind: 'none' }
  | { kind: 'clear' }
  | { kind: 'sample' }
  | { kind: 'remove'; id: string }

type Notice = { text: string; tone: 'warn' | 'ok' } | null

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#14100b" />
      <rect x="4.1" y="6.2" width="15.4" height="19.8" rx="1.7" fill="#d8c19a" />
      <path d="M4.1 8.15h15.4" stroke="#14100b" strokeOpacity="0.2" />
      <rect x="6.5" y="10.15" width="10.6" height="1.15" rx="0.35" fill="#14100b" opacity="0.3" />
      <rect x="6.5" y="12.75" width="8.4" height="1.05" rx="0.35" fill="#14100b" opacity="0.2" />
      <rect x="6.5" y="15.25" width="9.3" height="1.05" rx="0.35" fill="#14100b" opacity="0.16" />
      <rect x="17.55" y="13.85" width="11.35" height="11.7" rx="1.7" fill="#e0b04a" />
      <rect x="17.55" y="13.85" width="11.35" height="3.35" rx="1.7" fill="#c4922c" />
      <rect x="17.55" y="16.05" width="11.35" height="1.15" fill="#c4922c" />
      <rect x="20.05" y="12.75" width="1.25" height="3.35" rx="0.4" fill="#f3ead8" />
      <rect x="25.15" y="12.75" width="1.25" height="3.35" rx="0.4" fill="#f3ead8" />
      <path
        d="M20.05 21.2 22.4 23.45 26.85 17.7"
        stroke="#14100b"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [pending, setPending] = useState<Pending>({ kind: 'none' })
  const [notice, setNotice] = useState<Notice>(null)
  const [name, setName] = useState('')
  const [boughtOn, setBoughtOn] = useState(todayISO)
  const [months, setMonths] = useState('12')
  const [endDate, setEndDate] = useState('')
  const [store, setStore] = useState('')
  const [receiptNote, setReceiptNote] = useState('')
  const [claimNote, setClaim] = useState('')
  const [draftId, setDraftId] = useState<string | null>(null)
  const [draftNote, setDraftNote] = useState('')
  const pendingRef = useRef<Pending>({ kind: 'none' })
  const today = todayISO()
  const items = useMemo(() => sortItems(state.items, today), [state.items, today])
  const counts = useMemo(() => countsOf(state.items, today), [state.items, today])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    if (pending.kind === 'none') return
    const timer = window.setTimeout(() => {
      pendingRef.current = { kind: 'none' }
      setPending({ kind: 'none' })
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [pending])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  function flash(text: string, tone: 'warn' | 'ok' = 'warn') {
    setNotice({ text, tone })
  }

  function resetPending() {
    pendingRef.current = { kind: 'none' }
    setPending({ kind: 'none' })
  }

  function loadSample() {
    setState(sampleState())
    setDraftId(null)
    resetPending()
    flash('Sample locker loaded. Laptop OK, blender SOON, headphones EXPIRED.', 'ok')
  }

  function requestSample() {
    if (!isNonempty(state)) {
      loadSample()
      return
    }
    if (pendingRef.current.kind === 'sample') {
      loadSample()
      return
    }
    pendingRef.current = { kind: 'sample' }
    setPending({ kind: 'sample' })
  }

  function confirmSample(event?: { preventDefault?: () => void }) {
    event?.preventDefault?.()
    if (pendingRef.current.kind !== 'sample') return
    loadSample()
  }

  function requestClear() {
    if (!isNonempty(state)) return
    pendingRef.current = { kind: 'clear' }
    setPending({ kind: 'clear' })
    flash('Click Empty locker to clear.')
  }

  function confirmClear(event?: { preventDefault?: () => void }) {
    event?.preventDefault?.()
    if (pendingRef.current.kind !== 'clear') return
    setState(emptyState())
    setDraftId(null)
    resetPending()
    flash('Locker emptied.', 'ok')
  }

  function requestRemove(id: string) {
    if (pendingRef.current.kind === 'remove' && pendingRef.current.id === id) {
      setState(dropItem(state, id))
      if (draftId === id) setDraftId(null)
      resetPending()
      return
    }
    pendingRef.current = { kind: 'remove', id }
    setPending({ kind: 'remove', id })
  }

  function submitItem() {
    const nextName = name.trim()
    if (!nextName) {
      flash('Name the product first.')
      return
    }
    const warrantyMonths = asMonths(months)
    const warrantyEnd = endDate
    if (!warrantyMonths && !warrantyEnd) {
      flash('Add warranty months or an explicit cover end date.')
      return
    }
    const item: Item = {
      id: uid(),
      name: nextName,
      boughtOn,
      warrantyMonths,
      warrantyEnd,
      store: store.trim(),
      receiptNote: receiptNote.trim(),
      claimNote: claimNote.trim(),
      claimed: false,
      claimedAt: null,
    }
    setState(addItem(state, item))
    setName('')
    setBoughtOn(todayISO())
    setMonths('12')
    setEndDate('')
    setStore('')
    setReceiptNote('')
    setClaim('')
    resetPending()
    flash(`${item.name} is in the locker.`, 'ok')
  }

  function saveClaim(id: string) {
    setState(setClaimNote(state, id, draftNote))
    setDraftId(null)
    flash('Claim note saved.', 'ok')
  }

  function onClaim(item: Item) {
    setState(markClaimed(state, item.id, today))
    resetPending()
    flash(`${item.name} marked claimed.`, 'ok')
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <Mark />
          <div>
            <h1>CoverDate</h1>
            <p className="tag">When the cover runs out.</p>
          </div>
        </div>
        <div className="tools">
          {pending.kind === 'sample' ? (
            <button type="button" className="ghost warn" data-testid="sample" onClick={requestSample}>
              Sure?
            </button>
          ) : (
            <button type="button" className="ghost" data-testid="sample" onClick={requestSample}>
              Sample
            </button>
          )}
          <button
            type="button"
            className="ghost danger"
            disabled={!isNonempty(state)}
            onClick={requestClear}
          >
            Clear
          </button>
        </div>
      </header>

      <p className="blurb">
        Catalog owned products, warranty windows, and a one-click claim note. Local only — no inbox
        scan. Stays in this browser under {STORAGE_KEY}.
      </p>

      {pending.kind === 'clear' ? (
        <button
          type="button"
          className="empty-bar"
          data-testid="empty-locker"
          onMouseDown={confirmClear}
          onPointerDown={confirmClear}
          onClick={confirmClear}
        >
          Empty locker
        </button>
      ) : pending.kind === 'sample' ? (
        <button type="button" className="empty-bar sample" onClick={confirmSample}>
          Load sample
        </button>
      ) : notice ? (
        <div className={`notice ${notice.tone}`}>{notice.text}</div>
      ) : null}

      {pending.kind === 'clear' && notice ? (
        <div className={`notice ${notice.tone}`}>{notice.text}</div>
      ) : null}

      <ul className="counts">
        <li className="ok">
          <strong>{counts.ok}</strong> ok
        </li>
        <li className="soon">
          <strong>{counts.soon}</strong> soon
        </li>
        <li className="expired">
          <strong>{counts.expired}</strong> expired
        </li>
      </ul>

      <section className="composer">
        <p className="kicker">Add item</p>
        <form
          className="composer-grid"
          onSubmit={(event) => {
            event.preventDefault()
            submitItem()
          }}
        >
          <label>
            Name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Laptop"
            />
          </label>
          <label>
            Bought on
            <input type="date" value={boughtOn} onChange={(event) => setBoughtOn(event.target.value)} />
          </label>
          <label>
            Warranty months
            <input
              type="number"
              min={1}
              max={600}
              value={months}
              onChange={(event) => setMonths(event.target.value)}
              placeholder="12"
            />
          </label>
          <label>
            Or end date
            <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <label>
            Store / seller
            <input
              type="text"
              value={store}
              onChange={(event) => setStore(event.target.value)}
              placeholder="Best Buy"
            />
          </label>
          <label className="wide">
            Receipt note
            <input
              type="text"
              value={receiptNote}
              onChange={(event) => setReceiptNote(event.target.value)}
              placeholder="Order number, serial, where the slip lives"
            />
          </label>
          <label className="wide">
            Claim note
            <input
              type="text"
              value={claimNote}
              onChange={(event) => setClaim(event.target.value)}
              placeholder="Optional — what to send when you file"
            />
          </label>
          <button type="submit" className="solid" disabled={!name.trim()}>
            Add
          </button>
        </form>
      </section>

      <section className="section">
        <div className="section-head">
          <p className="kicker">Locker</p>
          <p className="hint">Soonest expiry first.</p>
        </div>
        {state.items.length === 0 ? (
          <p className="empty">The locker is empty. Load the sample or add a product.</p>
        ) : (
          <div className="list">
            {items.map((row) => {
              const status = statusOf(row, today)
              const armed = pending.kind === 'remove' && pending.id === row.id
              const end = coverEnd(row)
              const open = draftId === row.id
              return (
                <article
                  key={row.id}
                  className={`card ${status}${row.claimed ? ' claimed' : ''}`}
                  data-testid={`item-${row.id}`}
                >
                  <div>
                    <div className="card-head">
                      <h2>{row.name}</h2>
                      <span className={`badge ${status}`}>{statusLabel(status)}</span>
                      {row.claimed ? <span className="badge claimed">Claimed</span> : null}
                    </div>
                    <p className="days">{coverCopy(row, today)}</p>
                    <p className="meta">
                      {row.boughtOn ? <span>Bought {formatDate(row.boughtOn)}</span> : <span>Bought date unknown</span>}
                      {row.warrantyMonths ? <span>{row.warrantyMonths} mo cover</span> : null}
                      {end ? <span>Ends {formatDate(end)}</span> : null}
                      {row.store ? <span>{row.store}</span> : null}
                    </p>
                    {row.receiptNote ? (
                      <p className="note">
                        <strong>Receipt.</strong> {row.receiptNote}
                      </p>
                    ) : null}
                    {open ? (
                      <div className="draft">
                        <label>
                          Claim note
                          <textarea
                            value={draftNote}
                            onChange={(event) => setDraftNote(event.target.value)}
                            placeholder="What to send when you file"
                          />
                        </label>
                        <div className="card-actions">
                          <button type="button" className="tiny solid" onClick={() => saveClaim(row.id)}>
                            Save note
                          </button>
                          <button type="button" className="tiny" onClick={() => setDraftId(null)}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : row.claimNote ? (
                      <p className="note">
                        <strong>Claim.</strong> {row.claimNote}
                      </p>
                    ) : null}
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className="tiny"
                      onClick={() => {
                        setDraftId(row.id)
                        setDraftNote(row.claimNote)
                      }}
                    >
                      Edit claim
                    </button>
                    <button
                      type="button"
                      className="tiny solid"
                      disabled={row.claimed}
                      onClick={() => onClaim(row)}
                    >
                      {row.claimed ? 'Claimed' : 'Mark claimed'}
                    </button>
                    <button
                      type="button"
                      className={`tiny danger${armed ? ' warn' : ''}`}
                      onClick={() => requestRemove(row.id)}
                    >
                      {armed ? 'Sure?' : 'Remove'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <p className="foot">Local only. No login, no cloud. When the cover runs out. · coverdate-v1</p>
    </div>
  )
}
