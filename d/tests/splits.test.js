import { describe, expect, it } from 'vitest'
import { formatMoney, formatPercent, MAX_MINOR, minorToInput, parseMinor } from '../src/lib/currency.js'
import { splitByPercentage, splitCustom, splitEqually } from '../src/lib/splits.js'

describe('equal split', () => {
  it.each([
    [90_000, { a: 30_000, b: 30_000, c: 30_000 }],
    [100_000, { a: 33_334, b: 33_333, c: 33_333 }],
    [1, { a: 1, b: 0, c: 0 }],
  ])('allocates all %i minor units in member order', (amount, expected) => {
    expect(splitEqually(amount, ['a', 'b', 'c'])).toEqual(expected)
  })
  it('supports one participant', () => expect(splitEqually(12_345, ['a'])).toEqual({ a: 12_345 }))
  it('rejects an empty list', () => expect(() => splitEqually(100, [])).toThrow(/at least one/))
  it('rejects duplicate members', () => expect(() => splitEqually(100, ['a', 'a'])).toThrow(/only once/))
  it.each([0, -1, 1.5, NaN, MAX_MINOR + 1])('rejects invalid amount %s', (amount) => {
    expect(() => splitEqually(amount, ['a'])).toThrow(/valid expense amount/)
  })
})

describe('custom split', () => {
  it('accepts an exact sum and zero-valued shares', () => {
    expect(splitCustom(150_000, { a: 50_000, b: 100_000, c: 0 }, ['a', 'b', 'c'])).toEqual({ a: 50_000, b: 100_000, c: 0 })
  })
  it.each([
    [{ a: 99 }, /unassigned/], [{ a: 101 }, /exceed/], [{ a: 101, b: -1 }, /exceed|nonnegative/],
    [{ a: -1, b: 101 }, /nonnegative/], [{ a: 99.5 }, /nonnegative/], [{ stranger: 100 }, /valid trip members/],
    [{ constructor: 100 }, /valid trip members/], [[], /at least one/], [[['a', 40], ['a', 60]], /only once/],
  ])('rejects invalid custom allocations', (shares, message) => {
    expect(() => splitCustom(100, shares, ['a', 'b'])).toThrow(message)
  })
})

describe('percentage split', () => {
  it('allocates leftovers by remainder, with input order breaking ties', () => {
    expect(splitByPercentage(200_000, { a: 5000, b: 3000, c: 2000 })).toEqual({ a: 100_000, b: 60_000, c: 40_000 })
    expect(splitByPercentage(1, { a: 3333, b: 3333, c: 3334 })).toEqual({ a: 0, b: 0, c: 1 })
    expect(splitByPercentage(3, { a: 5000, b: 5000 })).toEqual({ a: 2, b: 1 })
  })
  it('allocates the maximum value exactly', () => {
    expect(splitByPercentage(MAX_MINOR, { a: 9999, b: 1 })).toEqual({ a: 999_899_999_999, b: 100_000_000 })
  })
  it.each([{ a: 10_001 }, { a: 9999 }, { a: 0.5, b: 9999.5 }, { a: -1, b: 10_001 }])('rejects invalid percentages', (shares) => {
    expect(() => splitByPercentage(100, shares)).toThrow(/100%/)
  })
})

describe('currency conversion and presentation', () => {
  it.each([['1000', 100_000], ['0.01', 1], [' 12.5 ', 1250], ['.5', 50], ['0', 0], ['9999999999.99', MAX_MINOR]])('parses %s without floating-point conversion', (input, amount) => {
    expect(parseMinor(input)).toBe(amount)
    expect(parseMinor(minorToInput(amount))).toBe(amount)
  })
  it.each(['', '.', '-1', '1.001', '1e3', '1,200', '10000000000.00', 'Infinity', undefined])('rejects %s', (input) => expect(parseMinor(input)).toBeNull())
  it('formats INR, USD, EUR and GBP with integral minor units', () => {
    expect(formatMoney(12_345_678)).toBe('₹1,23,456.78')
    expect(formatMoney(1, 'USD')).toBe('$0.01')
    expect(formatMoney(125, 'EUR')).toBe('€1.25')
    expect(formatMoney(-112, 'GBP')).toBe('-£1.12')
    expect(formatMoney(MAX_MINOR, 'USD')).toBe('$9,999,999,999.99')
    expect(formatPercent(3333)).toBe('33.33%')
  })
})
