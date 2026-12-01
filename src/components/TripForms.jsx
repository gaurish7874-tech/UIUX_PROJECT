import { useState } from 'react'
import { Pencil, Plus, Trash2, Users } from 'lucide-react'
import { AVATAR_COLORS, CURRENCIES } from '../lib/constants.js'
import { today } from '../lib/dates.js'
import { validateMemberFields, validateTripFields } from '../lib/validation.js'
import { Avatar, EmptyState, Field, focusInvalid, IconButton, SectionHeading } from './ui.jsx'

const currencyLabels = { INR: 'Indian rupee', USD: 'US dollar', EUR: 'Euro', GBP: 'British pound' }

export function TripForm({ trip, onSave, onCancel }) {
  const [form, setForm] = useState(() => trip ?? { name: '', destination: '', startDate: today(), endDate: today(), currency: 'INR', description: '' })
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validateTripFields(form) : {}
  const locked = Boolean(trip?.expenses.length || trip?.settlements.length)
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  function submit(event) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(validateTripFields(form)).length) return focusInvalid(event)
    const { name, destination, startDate, endDate, currency, description } = form
    onSave({ name: name.trim(), destination: destination.trim(), startDate, endDate, currency: locked ? trip.currency : currency, description: description.trim() })
  }
  return <form onSubmit={submit} noValidate>
    <div className={trip ? 'form-grid' : 'modal-content form-grid'}>
      <Field label="Trip name" error={errors.name}><input data-autofocus name="name" value={form.name} onChange={update} maxLength={80} placeholder="e.g. Goa getaway" required /></Field>
      <Field label="Destination" error={errors.destination}><input name="destination" value={form.destination} onChange={update} maxLength={100} placeholder="e.g. Panaji, Goa" required /></Field>
      <Field label="Start date" error={errors.startDate}><input type="date" name="startDate" value={form.startDate} onChange={update} required /></Field>
      <Field label="End date" error={errors.endDate}><input type="date" name="endDate" value={form.endDate} onChange={update} required /></Field>
      <Field label="Currency" error={errors.currency} hint={locked ? 'Currency is locked while the trip has expenses or recorded payments.' : undefined}>
        <select name="currency" value={form.currency} onChange={update} disabled={locked}>{CURRENCIES.map((code) => <option key={code} value={code}>{code} · {currencyLabels[code]}</option>)}</select>
      </Field>
      <Field className="span-two" label="Description (optional)" error={errors.description}><textarea name="description" rows={3} value={form.description} onChange={update} maxLength={500} placeholder="A few details about your trip" /></Field>
    </div>
    <div className={trip ? 'inline-actions' : 'modal-actions'}>
      {onCancel && <button className="button secondary" type="button" onClick={onCancel}>Cancel</button>}
      <button className="button primary" type="submit">{trip ? 'Save trip details' : 'Create trip'}</button>
    </div>
  </form>
}

export function MemberForm({ member, members, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({ name: member?.name ?? '', email: member?.email ?? '', avatarColor: member?.avatarColor ?? AVATAR_COLORS[members.length % AVATAR_COLORS.length] }))
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validateMemberFields(form, members, member?.id) : {}
  return <form noValidate onSubmit={(event) => {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(validateMemberFields(form, members, member?.id)).length) return focusInvalid(event)
    onSave({ ...form, name: form.name.trim(), email: form.email.trim() })
  }}>
    <div className="modal-content stacked-form">
      <Field label="Member name" error={errors.name}><input data-autofocus value={form.name} maxLength={60} onChange={(event) => setForm({ ...form, name: event.target.value })} required placeholder="e.g. Sam Patel" /></Field>
      <Field label="Email (optional)" error={errors.email}><input type="email" value={form.email} maxLength={120} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="sam@example.com" /></Field>
      <fieldset className="color-field"><legend>Avatar color</legend><div className="color-options">
        {AVATAR_COLORS.map((color) => <label className={`tone-${color}`} key={color}><input type="radio" name="avatar-color" value={color} checked={form.avatarColor === color} onChange={() => setForm({ ...form, avatarColor: color })} aria-label={color} /><span /></label>)}
      </div></fieldset>
    </div>
    <div className="modal-actions"><button className="button secondary" type="button" onClick={onCancel}>Cancel</button><button className="button primary" type="submit">{member ? 'Save changes' : 'Add member'}</button></div>
  </form>
}

export function MemberList({ trip, onAdd, onEdit, onRemove }) {
  return <section className="panel">
    <SectionHeading title="Trip Members" subtitle={`${trip.members.length} ${trip.members.length === 1 ? 'traveler' : 'travelers'} in this trip`}><button className="button secondary" onClick={onAdd}><Plus size={17} /> Add member</button></SectionHeading>
    {trip.members.length ? <ul className="member-list">{trip.members.map((member) => {
      const hasExpenses = trip.expenses.some(({ paidBy, participants }) => paidBy === member.id || participants.includes(member.id))
      const hasSettlements = trip.settlements.some(({ from, to }) => from === member.id || to === member.id)
      const locked = hasExpenses || hasSettlements
      return <li key={member.id} className="member-row">
        <Avatar member={member} /><div className="member-info"><strong>{member.getDisplayName()} {member.id === trip.currentMemberId && <span className="status neutral">You</span>}</strong>
          {member.email && <small>{member.email}</small>}{locked && <small>{hasExpenses && hasSettlements ? 'Linked to expenses and completed payments' : hasExpenses ? 'Linked to expenses' : 'Linked to completed payments'}</small>}</div>
        <div className="small-actions"><IconButton label={`Edit ${member.name}`} onClick={() => onEdit(member.id)}><Pencil size={17} /></IconButton>
          <IconButton className="danger-icon" label={`Remove ${member.name}`} onClick={() => onRemove(member.id)}><Trash2 size={17} /></IconButton></div>
      </li>
    })}</ul> : <EmptyState icon={Users} title="No trip members yet." detail="Add your travel buddies to start splitting expenses."><button className="button primary" onClick={onAdd}><Plus size={17} /> Add member</button></EmptyState>}
  </section>
}
