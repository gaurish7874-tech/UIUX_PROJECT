import { useId, useMemo, useState } from 'react'
import { Calculator } from 'lucide-react'
import { CATEGORIES, SPLIT_TYPES } from '../lib/constants.js'
import { formatMoney, formatPercent } from '../lib/currency.js'
import { analyzeExpenseDraft } from '../lib/validation.js'
import { Avatar, Field, focusInvalid } from './ui.jsx'
import ReceiptInput from './ReceiptInput.jsx'

export default function ExpenseForm({ trip, expense, spentWithoutExpense, form, setForm, onSave, onCancel }) {
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const participantsErrorId = useId()
  const splitErrorId = useId()
  const preview = useMemo(() => analyzeExpenseDraft(form, trip, spentWithoutExpense), [form, trip, spentWithoutExpense])
  const errors = submitted ? preview.errors : {}
  const isCustom = form.splitType === 'custom'
  const showSplitError = preview.errors.split && (submitted || Object.keys(preview.shareErrors).length === 0)
  const customField = isCustom ? 'custom' : 'percentages'
  const money = (amount) => formatMoney(amount, trip.currency)
  const splitValue = isCustom ? money : formatPercent
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  function toggleParticipant(id) {
    setForm((current) => ({ ...current, participants: current.participants.includes(id) ? current.participants.filter((memberId) => memberId !== id) : [...current.participants, id] }))
  }
  function submit(event) {
    event.preventDefault()
    setSubmitted(true)
    if (busy) return
    if (Object.keys(preview.errors).length || !preview.shares) return focusInvalid(event)
    const { title, category, paidBy, date, notes, splitType, receipt } = form
    const { amountMinor, participants, shares, percentages } = preview
    onSave({ title: title.trim(), category, paidBy, date, notes: notes.trim(), splitType, receipt, amountMinor, participants, shares, percentages })
  }

  return <form noValidate onSubmit={submit}>
    <div className="modal-content expense-form">
      <div className="form-grid">
        <Field className="span-two" label="Expense title" error={errors.title}><input data-autofocus value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={100} placeholder="e.g. Dinner in town" required /></Field>
        <Field label={`Amount (${trip.currency})`} error={errors.amount}><input type="number" inputMode="decimal" min="0.01" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0.00" required /></Field>
        <Field label="Category" error={errors.category}><select value={form.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></Field>
        <Field label="Paid by" error={errors.paidBy}><select value={form.paidBy} onChange={(e) => set('paidBy', e.target.value)} required>
          <option value="" disabled>Choose a member</option>{trip.members.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></Field>
        <Field label="Date" error={errors.date}><input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required /></Field>
        <Field className="span-two" label="Notes (optional)" error={errors.notes}><textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={500} placeholder="Add a detail about this expense" /></Field>
      </div>
      <fieldset className="form-section" aria-describedby={errors.participants ? participantsErrorId : undefined}>
        <legend>Participants</legend><div className="participant-actions"><span>{form.participants.length} of {trip.members.length} selected</span><div className="small-actions">
          <button type="button" className="text-button" onClick={() => set('participants', trip.members.map(({ id }) => id))}>Select all</button>
          <button type="button" className="text-button" onClick={() => set('participants', [])}>Deselect all</button>
        </div></div>
        <div className="participant-grid">{trip.members.map((member, index) => <label className="participant" key={member.id}>
          <input type="checkbox" checked={form.participants.includes(member.id)} onChange={() => toggleParticipant(member.id)}
            aria-invalid={index === 0 && errors.participants ? true : undefined} aria-describedby={index === 0 && errors.participants ? participantsErrorId : undefined} /><Avatar member={member} /><span>{member.name}</span>
        </label>)}</div>
        {errors.participants && <small className="field-error" id={participantsErrorId}>{errors.participants}</small>}
      </fieldset>
      <fieldset className="form-section" aria-describedby={showSplitError ? splitErrorId : undefined}>
        <legend>Split type</legend><div className="segmented">{Object.entries(SPLIT_TYPES).map(([id, label]) => <label key={id}>
          <input type="radio" name="expense-split" value={id} checked={form.splitType === id} onChange={() => set('splitType', id)}
            aria-invalid={id === form.splitType && errors.split && !Object.keys(preview.shareErrors).length ? true : undefined} /><span>{label}</span>
        </label>)}</div>
        {form.splitType !== 'equal' && <>
          <div className="form-grid split-fields">{trip.members.filter(({ id }) => form.participants.includes(id)).map((member) => <Field key={member.id}
            label={`${member.name} (${isCustom ? trip.currency : '%'})`} error={submitted ? preview.shareErrors[member.id] : undefined}>
            <input type="number" inputMode="decimal" min="0" max={isCustom ? undefined : '100'} step="0.01" required value={form[customField][member.id] ?? ''}
              onChange={(event) => {
                const value = event.target.value
                setForm((current) => ({ ...current, [customField]: { ...current[customField], [member.id]: value } }))
              }} placeholder="0.00" />
          </Field>)}</div>
          <dl className="split-totals"><div><dt>Total</dt><dd>{isCustom ? money(preview.amountMinor ?? 0) : '100%'}</dd></div>
            <div><dt>Assigned</dt><dd>{splitValue(preview.assigned)}</dd></div>
            <div><dt>{preview.remaining < 0 ? 'Overassigned' : 'Remaining'}</dt><dd>{preview.remaining === null ? '—' : splitValue(Math.abs(preview.remaining))}</dd></div></dl>
        </>}
        {showSplitError && <small id={splitErrorId} className="field-error">{preview.errors.split}</small>}
      </fieldset>
      <section className="split-preview">
        <h3><Calculator size={18} /> How this expense will be split</h3>
        {preview.shares ? <dl><div><dt>Total</dt><dd>{money(preview.amountMinor)}</dd></div>
          {trip.members.filter(({ id }) => preview.participants.includes(id)).map((member) => <div key={member.id}><dt>{member.name}</dt><dd>{money(preview.shares[member.id])}</dd></div>)}
        </dl> : <p>Enter an amount and complete the split to see each share.</p>}
      </section>
      <ReceiptInput receipt={form.receipt} onChange={(value) => set('receipt', value)} busy={busy} onBusy={setBusy} />
    </div>
    <div className="modal-actions"><button type="button" className="button secondary" onClick={onCancel}>Cancel</button>
      <button type="submit" className="button primary" disabled={busy}>{expense ? 'Save changes' : 'Save expense'}</button></div>
  </form>
}
