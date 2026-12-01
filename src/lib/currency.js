import { CURRENCIES } from './constants.js'

// A shared cap on each trip's spending and recorded payments leaves ample room for safe integer sums.
export const MAX_MINOR = 999_999_999_999

export function parseMinor(input) {
  const text = String(input).trim()
  if (!/^\d{0,12}(?:\.\d{0,2})?$/.test(text) || !/\d/.test(text)) return null
  const [whole, decimal = ''] = text.split('.')
  const minor = Number(whole) * 100 + Number(decimal.padEnd(2, '0'))
  return minor <= MAX_MINOR ? minor : null
}

export function minorToInput(minor) {
  return `${Math.floor(minor / 100)}.${String(minor % 100).padStart(2, '0')}`
}

const formatters = Object.fromEntries(CURRENCIES.map((currency) => [currency,
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency }),
]))

export function formatMoney(minor, currency = 'INR') {
  return formatters[currency].format(minor / 100)
}

export function formatPercent(basisPoints) {
  return `${Number(minorToInput(basisPoints))}%`
}
