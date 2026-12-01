import { describe, expect, it } from 'vitest'
import { createDemoTrip } from '../src/data/demo.js'
import { isDate } from '../src/lib/dates.js'
import { emptyData, exportTrip, importTrip, loadAppData, resetAppData, saveAppData, STORAGE_KEY } from '../src/lib/storage.js'
import { Member } from '../src/models/Member.js'

function fakeStorage(initial) {
  const items = new Map(initial === undefined ? [] : [[STORAGE_KEY, initial]])
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) }
}

describe('local data lifecycle', () => {
  it('provides a sample on first launch and restores member methods after saving', () => {
    const storage = fakeStorage()
    const { data } = loadAppData(storage)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
    data.theme = 'dark'
    data.trips[0].currentMemberId = 'aarav'
    saveAppData(data, storage)
    const loaded = loadAppData(storage)
    expect(loaded).toEqual({ data, status: 'ready' })
    expect(loaded.data.trips[0].members[0]).toBeInstanceOf(Member)
    expect(loaded.data.trips[0].members[0].getInitials()).toBe('AS')
  })
  it.each(['{broken', '[]', '{"version":2}'])('preserves malformed data %s until reset', (raw) => {
    const storage = fakeStorage(raw)
    expect(loadAppData(storage)).toEqual({ data: emptyData(), status: 'invalid' })
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
    resetAppData(storage)
    expect(loadAppData(storage)).toEqual({ data: emptyData(), status: 'ready' })
  })
  it('handles inaccessible storage', () => {
    expect(loadAppData({ getItem: () => { throw new Error('Blocked') } })).toEqual({ data: emptyData(), status: 'unavailable' })
  })
  it('round-trips a trip with separate identity and scopes its expense references', () => {
    const demo = createDemoTrip()
    const restored = importTrip(exportTrip(demo))
    expect(restored.id).not.toBe(demo.id)
    expect(restored.expenses.every(({ tripId }) => tripId === restored.id)).toBe(true)
    expect(restored.members).toEqual(demo.members)
  })
  it.each([
    (trip) => { trip.expenses[0].tripId = 'other-trip' },
    (trip) => { trip.expenses[0].paidBy = 'unknown' },
    (trip) => { trip.expenses[0].shares.aarav = 0 },
    (trip) => { trip.expenses[0].receipt = { name: 'unsafe', src: 'javascript:alert(1)' } },
    (trip) => { trip.members[1].name = trip.members[0].name },
    (trip) => { trip.settlements.push({ id: 'test', from: 'aarav', to: 'aarav', date: trip.startDate, createdAt: trip.createdAt, amountMinor: 100 }) },
  ])('rejects malformed exports', (tamper) => {
    const demo = createDemoTrip()
    tamper(demo)
    expect(() => importTrip(exportTrip(demo))).toThrow(/valid SplitTrip JSON/)
  })
})

it('rejects invalid dates even when Date would roll them over', () => {
  expect(isDate('2024-02-29')).toBe(true)
  expect(isDate('2026-02-29')).toBe(false)
  expect(isDate('2026-04-31')).toBe(false)
  expect(isDate('0000-01-01')).toBe(false)
})
