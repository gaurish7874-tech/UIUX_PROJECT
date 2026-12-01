import { AVATAR_COLORS, CATEGORIES, CURRENCIES, SPLIT_TYPES } from './constants.js'
import { MAX_MINOR } from './currency.js'
import { isDate } from './dates.js'
import { isId, splitByPercentage, splitCustom, splitEqually } from './splits.js'
import { createDemoTrip } from '../data/demo.js'
import { Member, newId } from '../models/Member.js'

export const STORAGE_KEY = 'splittrip-data-v1'
export const MAX_RECEIPT_LENGTH = 100_000
export const emptyData = () => ({ version: 1, trips: [], selectedTripId: null, theme: 'light' })

const isRecord = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
const isText = (value, max, required = false) => typeof value === 'string' && value.length <= max && (!required || Boolean(value.trim()))
const isTimestamp = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value))
const isAmount = (value) => Number.isSafeInteger(value) && value > 0 && value <= MAX_MINOR

function uniqueRows(rows) {
  return Array.isArray(rows) && rows.every((row) => isRecord(row) && isId(row.id))
    && new Set(rows.map(({ id }) => id)).size === rows.length
}

function validReceipt(receipt) {
  return receipt === null || (isRecord(receipt) && isText(receipt.name, 255, true)
    && isText(receipt.src, MAX_RECEIPT_LENGTH, true) && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(receipt.src))
}

function validExpense(expense, tripId, memberIds) {
  const { title, amountMinor, category, paidBy, participants, splitType, shares, percentages, date, notes, receipt, createdAt, updatedAt } = expense
  if (expense.tripId !== tripId || !isText(title, 100, true) || !isAmount(amountMinor)
    || !CATEGORIES.some(({ id }) => id === category) || !memberIds.includes(paidBy) || !Array.isArray(participants)
    || !participants.every((id) => memberIds.includes(id)) || typeof splitType !== 'string' || !Object.hasOwn(SPLIT_TYPES, splitType)
    || !isDate(date) || !isText(notes, 500) || !validReceipt(receipt) || !isTimestamp(createdAt) || !isTimestamp(updatedAt)
    || !isRecord(shares) || Object.keys(shares).length !== participants.length) return false
  try {
    const custom = participants.map((id) => [id, shares[id]])
    let expected = splitCustom(amountMinor, custom, memberIds)
    if (splitType === 'equal') expected = splitEqually(amountMinor, participants)
    if (splitType === 'percentage') {
      if (!isRecord(percentages) || Object.keys(percentages).length !== participants.length) return false
      expected = splitByPercentage(amountMinor, participants.map((id) => [id, percentages[id]]), memberIds)
    }
    return participants.every((id) => Object.hasOwn(shares, id) && shares[id] === expected[id])
  } catch {
    return false
  }
}

export function validateTrip(trip) {
  if (!isRecord(trip) || !isId(trip.id) || !isText(trip.name, 80, true) || !isText(trip.destination, 100, true)
    || !isDate(trip.startDate) || !isDate(trip.endDate) || trip.endDate < trip.startDate || !CURRENCIES.includes(trip.currency)
    || !isText(trip.description, 500) || !isTimestamp(trip.createdAt) || ![undefined, 'manali'].includes(trip.cover)
    || !uniqueRows(trip.members) || !uniqueRows(trip.expenses) || !uniqueRows(trip.settlements)) return false

  if (!trip.members.every((member) => isText(member.name, 60, true) && member.name === member.name.trim()
    && isText(member.email, 120) && (!member.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email))
    && AVATAR_COLORS.includes(member.avatarColor) && isTimestamp(member.createdAt))
    || new Set(trip.members.map(({ name }) => name.toLowerCase())).size !== trip.members.length) return false

  const ids = trip.members.map(({ id }) => id)
  return (trip.currentMemberId === null || ids.includes(trip.currentMemberId))
    && trip.expenses.every((expense) => validExpense(expense, trip.id, ids))
    && trip.expenses.reduce((sum, { amountMinor }) => sum + amountMinor, 0) <= MAX_MINOR
    && trip.settlements.every(({ from, to, amountMinor, date, createdAt }) => ids.includes(from) && ids.includes(to)
      && from !== to && isAmount(amountMinor) && isDate(date) && isTimestamp(createdAt))
    && trip.settlements.reduce((sum, { amountMinor }) => sum + amountMinor, 0) <= MAX_MINOR
}

export function validateStoredData(data) {
  return isRecord(data) && data.version === 1 && ['light', 'dark'].includes(data.theme)
    && uniqueRows(data.trips) && data.trips.every(validateTrip)
    && (data.trips.length ? data.trips.some(({ id }) => id === data.selectedTripId) : data.selectedTripId === null)
}

function hydrateTrip(trip) {
  return { ...trip, members: trip.members.map((member) => new Member(member)) }
}

export function loadAppData(storage) {
  let raw
  try {
    raw = (storage ?? globalThis.localStorage).getItem(STORAGE_KEY)
  } catch {
    return { data: emptyData(), status: 'unavailable' }
  }
  if (raw === null) {
    const trip = createDemoTrip()
    return { data: { ...emptyData(), trips: [trip], selectedTripId: trip.id }, status: 'ready' }
  }
  try {
    const parsed = JSON.parse(raw)
    if (validateStoredData(parsed)) return { data: { ...parsed, trips: parsed.trips.map(hydrateTrip) }, status: 'ready' }
  } catch {
    // Keep the original storage entry until the user confirms a reset.
  }
  return { data: emptyData(), status: 'invalid' }
}

export function saveAppData(data, storage = globalThis.localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function resetAppData(storage = globalThis.localStorage) {
  const data = emptyData()
  saveAppData(data, storage)
  return data
}

export function importTrip(raw) {
  const bundle = JSON.parse(raw)
  if (!isRecord(bundle) || bundle.kind !== 'splittrip-trip' || bundle.version !== 1 || !validateTrip(bundle.trip)) {
    throw new Error('Choose a valid SplitTrip JSON export with intact member and expense references.')
  }
  const id = newId()
  return hydrateTrip({ ...bundle.trip, id, expenses: bundle.trip.expenses.map((expense) => ({ ...expense, tripId: id })) })
}

export const exportTrip = (trip) => JSON.stringify({ kind: 'splittrip-trip', version: 1, trip }, null, 2)
