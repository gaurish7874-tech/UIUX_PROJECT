import { AVATAR_COLORS, CATEGORIES, CURRENCIES, SPLIT_TYPES } from './constants.js'
import { formatMoney, formatPercent, MAX_MINOR, minorToInput, parseMinor } from './currency.js'
import { isDate, today } from './dates.js'
import { splitByPercentage, splitCustom, splitEqually } from './splits.js'

export function validateTripFields(form) {
  const errors = {}
  if (!form.name.trim() || form.name.trim().length > 80) errors.name = 'Enter a trip name up to 80 characters.'
  if (!form.destination.trim() || form.destination.trim().length > 100) errors.destination = 'Enter a destination up to 100 characters.'
  if (!isDate(form.startDate)) errors.startDate = 'Enter a valid start date.'
  if (!isDate(form.endDate)) errors.endDate = 'Enter a valid end date.'
  else if (!errors.startDate && form.endDate < form.startDate) errors.endDate = 'End date must be on or after the start date.'
  if (!CURRENCIES.includes(form.currency)) errors.currency = 'Choose a supported currency.'
  if (form.description.trim().length > 500) errors.description = 'Use up to 500 characters.'
  return errors
}

export function validateMemberFields(form, members, editingId) {
  const errors = {}
  const name = form.name.trim()
  const email = form.email.trim()
  if (!name || name.length > 60) errors.name = 'Enter a name up to 60 characters.'
  else if (members.some((member) => member.id !== editingId && member.name.toLowerCase() === name.toLowerCase())) {
    errors.name = 'That name is already in this trip. Add an initial to tell them apart.'
  }
  if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) errors.email = 'Enter a valid email address.'
  if (!AVATAR_COLORS.includes(form.avatarColor)) errors.avatarColor = 'Choose an avatar color.'
  return errors
}

export function createExpenseDraft(trip, expense) {
  return {
    title: expense?.title ?? '', amount: expense ? minorToInput(expense.amountMinor) : '',
    category: expense?.category ?? 'food', paidBy: expense?.paidBy ?? (trip.currentMemberId || trip.members[0]?.id || ''),
    date: expense?.date ?? today(), notes: expense?.notes ?? '',
    participants: expense?.participants ?? trip.members.map(({ id }) => id), splitType: expense?.splitType ?? 'equal',
    custom: expense?.splitType === 'custom' ? Object.fromEntries(Object.entries(expense.shares).map(([id, amount]) => [id, minorToInput(amount)])) : {},
    percentages: Object.fromEntries(Object.entries(expense?.percentages ?? {}).map(([id, amount]) => [id, minorToInput(amount)])),
    receipt: expense?.receipt ?? null,
  }
}

export function analyzeExpenseDraft(form, trip, spentWithoutExpense) {
  const errors = {}
  const shareErrors = {}
  const amountMinor = parseMinor(form.amount)
  const ids = trip.members.map(({ id }) => id)
  const participants = ids.filter((id) => form.participants.includes(id))
  if (!form.title.trim() || form.title.trim().length > 100) errors.title = 'Enter an expense title up to 100 characters.'
  if (!amountMinor) errors.amount = 'Enter an amount greater than zero with up to two decimal places.'
  else if (spentWithoutExpense + amountMinor > MAX_MINOR) errors.amount = 'This amount would exceed the trip spending limit.'
  if (!CATEGORIES.some(({ id }) => id === form.category)) errors.category = 'Choose a category.'
  if (!ids.includes(form.paidBy)) errors.paidBy = 'Choose a payer from this trip.'
  if (!isDate(form.date)) errors.date = 'Enter a valid date.'
  if (form.notes.length > 500) errors.notes = 'Use up to 500 characters.'
  if (!participants.length || participants.length !== form.participants.length) errors.participants = 'Select at least one valid participant.'
  if (!Object.hasOwn(SPLIT_TYPES, form.splitType)) errors.split = 'Choose a split type.'

  const custom = form.splitType === 'custom'
  const values = custom ? form.custom : form.percentages
  const entries = form.splitType === 'equal' ? [] : participants.map((id) => {
    const value = parseMinor(values[id] ?? '')
    if (value === null || (!custom && value > 10_000)) shareErrors[id] = custom ? 'Enter an amount of zero or more.' : 'Enter a percentage from 0 to 100.'
    return [id, value]
  })
  const assigned = entries.reduce((sum, [, value]) => Math.min(Number.MAX_SAFE_INTEGER, sum + (value ?? 0)), 0)
  const target = custom ? amountMinor : 10_000
  const remaining = target === null ? null : target - assigned
  let shares = null
  let percentages
  if (entries.length && Object.keys(shareErrors).length) errors.split = 'Complete all selected shares.'
  else if (entries.length && remaining !== null && remaining !== 0) {
    const difference = custom ? formatMoney(Math.abs(remaining), trip.currency) : formatPercent(Math.abs(remaining))
    errors.split = remaining > 0 ? `${difference} is still unassigned.` : `Assigned shares exceed the total by ${difference}.`
  } else if (amountMinor && !errors.participants && !errors.split) {
    if (form.splitType === 'equal') shares = splitEqually(amountMinor, participants)
    else if (custom) shares = splitCustom(amountMinor, entries, ids)
    else {
      percentages = Object.fromEntries(entries)
      shares = splitByPercentage(amountMinor, entries, ids)
    }
  }
  return { errors, shareErrors, shares, percentages, amountMinor, participants, assigned, remaining }
}
