import { describe, expect, it } from 'vitest'
import { calculateCategoryTotals, calculateExpenseTimeline, calculateMemberBalances, calculateSettlements, calculateTotalExpenses, settlementLimit } from '../src/lib/calculations.js'
import { splitEqually } from '../src/lib/splits.js'

const members = ['a', 'b', 'c'].map((id) => ({ id }))
const expense = (amountMinor, paidBy, participants = ['a', 'b', 'c'], category = 'food', date = '2026-05-14') => ({ amountMinor, paidBy, participants, shares: splitEqually(amountMinor, participants), category, date })
const dinner = expense(90_000, 'a')
const taxi = expense(60_000, 'b', undefined, 'transport', '2026-05-15')
const netFor = (expenses, settlements) => calculateMemberBalances(members, expenses, settlements).map(({ net }) => net)

describe('member balances', () => {
  it('calculates a single expense', () => expect(netFor([dinner])).toEqual([60_000, -30_000, -30_000]))
  it('aggregates different payers and conserves money', () => {
    const expenses = [dinner, taxi]
    const rows = calculateMemberBalances(members, expenses)
    expect(rows.map(({ paid, owed, net }) => [paid, owed, net])).toEqual([[90_000, 50_000, 40_000], [60_000, 50_000, 10_000], [0, 50_000, -50_000]])
    expect(rows.reduce((sum, row) => sum + row.paid, 0)).toBe(calculateTotalExpenses(expenses))
    expect(rows.reduce((sum, row) => sum + row.owed, 0)).toBe(calculateTotalExpenses(expenses))
    expect(rows.reduce((sum, row) => sum + row.net, 0)).toBe(0)
  })
  it('supports a payer who is outside the split', () => expect(netFor([expense(1001, 'a', ['b', 'c'])])).toEqual([1001, -501, -500]))
  it('recalculates following expense edits and deletions', () => {
    expect(netFor([expense(60_000, 'a'), taxi])).toEqual([20_000, 20_000, -40_000])
    expect(netFor([taxi])).toEqual([-20_000, 40_000, -20_000])
    expect(netFor([])).toEqual([0, 0, 0])
  })
  it('tracks partial and completed settlements independently of spending', () => {
    const first = { from: 'c', to: 'a', amountMinor: 40_000 }
    const second = { from: 'c', to: 'b', amountMinor: 10_000 }
    expect(netFor([dinner, taxi], [first])).toEqual([0, 10_000, -10_000])
    expect(netFor([dinner, taxi], [first, second])).toEqual([0, 0, 0])
    expect(calculateTotalExpenses([dinner, taxi])).toBe(150_000)
  })
  it('sets the transfer limit according to both parties’ outstanding balances', () => {
    const balances = calculateMemberBalances(members, [dinner, taxi])
    expect(settlementLimit(balances, 'c', 'a')).toBe(40_000)
    expect(settlementLimit(balances, 'a', 'c')).toBe(0)
    expect(settlementLimit(balances, 'c', 'c')).toBe(0)
    expect(settlementLimit(balances, 'missing', 'a')).toBe(0)
  })
})

describe('suggested settlements', () => {
  const rows = (netById) => Object.entries(netById).map(([id, net]) => ({ member: { id }, net }))
  it('matches one debtor with one creditor', () => expect(calculateSettlements(rows({ a: 879, b: -879 }))).toEqual([{ from: 'b', to: 'a', amountMinor: 879 }]))
  it('matches multiple debtors', () => expect(calculateSettlements(rows({ a: 10, b: -6, c: -4 }))).toEqual([
    { from: 'b', to: 'a', amountMinor: 6 }, { from: 'c', to: 'a', amountMinor: 4 },
  ]))
  it('matches multiple creditors', () => expect(calculateSettlements(rows({ a: 400, b: 100, c: -500 }))).toEqual([
    { from: 'c', to: 'a', amountMinor: 400 }, { from: 'c', to: 'b', amountMinor: 100 },
  ]))
  it('has no suggestions when balances are zero', () => expect(calculateSettlements(rows({ a: 0, b: 0 }))).toEqual([]))
  it('is deterministic and clears uneven balances without changing their sum or mutating inputs', () => {
    const original = { d: 8, c: 13, b: -8, a: -8, e: -5 }
    const balances = rows(original)
    const transfers = calculateSettlements(balances)
    expect(transfers).toEqual(calculateSettlements([...balances].reverse()))
    expect(transfers[0]).toEqual({ from: 'a', to: 'c', amountMinor: 8 })
    expect(transfers.reduce((sum, transfer) => sum + transfer.amountMinor, 0)).toBe(21)
    const settled = transfers.reduce((remaining, { from, to, amountMinor }) => ({ ...remaining, [from]: remaining[from] + amountMinor, [to]: remaining[to] - amountMinor }), original)
    expect(Object.values(settled)).toEqual([0, 0, 0, 0, 0])
    expect(balances).toEqual(rows(original))
  })
})

it('groups analytics by category and by date', () => {
  const expenses = [taxi, dinner, expense(10_000, 'a')]
  expect(calculateCategoryTotals(expenses)).toEqual([{ id: 'food', amount: 100_000, count: 2 }, { id: 'transport', amount: 60_000, count: 1 }])
  expect(calculateExpenseTimeline(expenses)).toEqual([{ date: '2026-05-14', amount: 100_000 }, { date: '2026-05-15', amount: 60_000 }])
})
