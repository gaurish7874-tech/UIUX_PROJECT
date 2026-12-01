import { MAX_MINOR } from './currency.js'

export function isId(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(value)
    && !Object.hasOwn(Object.prototype, value)
}

function validateParties(amountMinor, ids, validIds) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > MAX_MINOR) {
    throw new Error('Enter a valid expense amount greater than zero.')
  }
  if (!ids.length) throw new Error('Select at least one participant.')
  if (ids.some((id) => !isId(id) || (validIds && !validIds.includes(id)))) throw new Error('Select valid trip members.')
  if (new Set(ids).size !== ids.length) throw new Error('Select each member only once.')
}

export function splitEqually(amountMinor, participantIds) {
  validateParties(amountMinor, participantIds)
  const base = Math.floor(amountMinor / participantIds.length)
  const remainder = amountMinor % participantIds.length
  return Object.fromEntries(participantIds.map((id, index) => [id, base + Number(index < remainder)]))
}

export function splitCustom(amountMinor, customShares, validIds) {
  const entries = Array.isArray(customShares) ? customShares : Object.entries(customShares)
  validateParties(amountMinor, entries.map(([id]) => id), validIds)
  let remaining = amountMinor
  for (const [, value] of entries) {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Enter nonnegative shares with up to two decimal places.')
    remaining -= value
    if (remaining < 0) throw new Error('Assigned shares exceed the expense.')
  }
  if (remaining !== 0) throw new Error('Some of the expense is still unassigned.')
  return Object.fromEntries(entries)
}

// Percentages use basis points (100.00% = 10,000). Largest remainders get leftover units first.
export function splitByPercentage(amountMinor, percentageShares, validIds) {
  const entries = Array.isArray(percentageShares) ? percentageShares : Object.entries(percentageShares)
  validateParties(amountMinor, entries.map(([id]) => id), validIds)
  if (entries.some(([, value]) => !Number.isInteger(value) || value < 0 || value > 10_000)
    || entries.reduce((sum, [, value]) => sum + value, 0) !== 10_000) {
    throw new Error('Enter nonnegative percentages that total 100%.')
  }

  const portions = entries.map(([id, basisPoints], index) => {
    const product = BigInt(amountMinor) * BigInt(basisPoints)
    return { id, index, units: Number(product / 10_000n), remainder: Number(product % 10_000n) }
  })
  const leftover = amountMinor - portions.reduce((sum, row) => sum + row.units, 0)
  const bonus = new Set([...portions].sort((a, b) => b.remainder - a.remainder || a.index - b.index)
    .slice(0, leftover).map(({ id }) => id))
  return Object.fromEntries(portions.map(({ id, units }) => [id, units + Number(bonus.has(id))]))
}
