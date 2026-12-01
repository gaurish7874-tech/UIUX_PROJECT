import { useState } from 'react'
import { ArrowRight, Check, Copy, Undo2 } from 'lucide-react'
import { settlementLimit } from '../lib/calculations.js'
import { formatMoney, MAX_MINOR, minorToInput, parseMinor } from '../lib/currency.js'
import { formatDate, isDate, today } from '../lib/dates.js'
import { Avatar, Field, focusInvalid, IconButton } from './ui.jsx'

export function SettlementCard({ transfer, trip, completed, compact, onCopy, onRecord, onUndo }) {
  const from = trip.members.find(({ id }) => id === transfer.from)
  const to = trip.members.find(({ id }) => id === transfer.to)
  const amount = formatMoney(transfer.amountMinor, trip.currency)
  return <li className={`settlement-row ${compact ? 'compact-settlement' : ''}`}>
    <div className="settlement-parties"><span><Avatar member={from} /><strong>{from.name}</strong></span><ArrowRight size={16} aria-label="pays" role="img" />
      <span><Avatar member={to} /><strong>{to.name}</strong></span></div>
    <div className="settlement-value"><strong>{amount}</strong>{completed && <small>{formatDate(transfer.date)}</small>}</div>
    {!compact && (completed ? <div className="small-actions"><span className="status positive"><Check size={14} /> Completed</span>
      <IconButton label={`Undo payment from ${from.name} to ${to.name}`} onClick={() => onUndo(transfer.id)}><Undo2 size={18} /></IconButton></div>
      : <div className="small-actions"><IconButton label={`Copy payment from ${from.name} to ${to.name}`} onClick={() => onCopy(`${from.name} pays ${to.name} ${amount}`)}><Copy size={17} /></IconButton>
        <button className="button secondary button-small" onClick={() => onRecord(transfer)}>Record</button></div>)}
  </li>
}

export function SettlementForm({ trip, balances, suggestion, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({ from: suggestion?.from ?? '', to: suggestion?.to ?? '', amount: suggestion ? minorToInput(suggestion.amountMinor) : '', date: today() }))
  const [submitted, setSubmitted] = useState(false)
  const paidTotal = trip.settlements.reduce((sum, transfer) => sum + transfer.amountMinor, 0)
  const limit = Math.min(MAX_MINOR - paidTotal, settlementLimit(balances, form.from, form.to))
  const amount = parseMinor(form.amount)
  const errors = {}
  if (!form.from) errors.from = 'Choose a payer.'
  if (!form.to) errors.to = 'Choose a receiver.'
  else if (form.from === form.to) errors.to = 'Choose a different receiver.'
  if (!amount) errors.amount = 'Enter an amount greater than zero with up to two decimal places.'
  else if (form.from && form.to && !errors.to && !limit) errors.amount = 'There is no payable balance between these members.'
  else if (form.from && form.to && !errors.to && amount > limit) errors.amount = `Enter ${formatMoney(limit, trip.currency)} or less.`
  if (!isDate(form.date)) errors.date = 'Enter a valid payment date.'
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  return <form noValidate onSubmit={(event) => {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length) return focusInvalid(event)
    onSave({ from: form.from, to: form.to, amountMinor: amount, date: form.date })
  }}>
    <div className="modal-content form-grid">
      <Field label="From" error={submitted && errors.from}><select data-autofocus name="from" value={form.from} onChange={change} required>
        <option value="">Choose payer</option>{trip.members.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></Field>
      <Field label="To" error={submitted && errors.to}><select name="to" value={form.to} onChange={change} required>
        <option value="">Choose receiver</option>{trip.members.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></Field>
      <Field label={`Payment amount (${trip.currency})`} error={submitted && errors.amount} hint={limit > 0 ? `Up to ${formatMoney(limit, trip.currency)} outstanding.` : undefined}>
        <input name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={change} required />
      </Field>
      <Field label="Payment date" error={submitted && errors.date}><input name="date" type="date" value={form.date} onChange={change} required /></Field>
    </div>
    <div className="modal-actions"><button type="button" className="button secondary" onClick={onCancel}>Cancel</button><button className="button primary" type="submit">Save payment</button></div>
  </form>
}
