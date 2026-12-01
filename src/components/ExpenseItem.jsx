import { FileImage, Pencil, Trash2, Users } from 'lucide-react'
import { CATEGORIES, SPLIT_TYPES } from '../lib/constants.js'
import { formatMoney } from '../lib/currency.js'
import { formatDate } from '../lib/dates.js'
import { CategoryIcon, IconButton } from './ui.jsx'

export default function ExpenseItem({ expense, trip, onView, onEdit, onDelete, compact = false }) {
  const payer = trip.members.find(({ id }) => expense.paidBy === id)
  const category = CATEGORIES.find(({ id }) => id === expense.category)
  const count = expense.participants.length
  return <li className={`expense-item ${compact ? 'compact-expense' : ''}`}>
    <CategoryIcon category={expense.category} />
    <div className="expense-name"><button type="button" className="expense-title" onClick={() => onView(expense.id)}>{expense.title}</button>
      <small>{compact ? `${formatDate(expense.date, false)} · Paid by ${payer.getDisplayName()}` : `${category.label} · Paid by ${payer.getDisplayName()}`}</small></div>
    {!compact && <div className="expense-metadata"><span>{formatDate(expense.date)}</span><small>{SPLIT_TYPES[expense.splitType]}</small></div>}
    <div className="expense-amount"><strong>{formatMoney(expense.amountMinor, trip.currency)}</strong><small><Users size={13} aria-hidden="true" />{count} {count === 1 ? 'person' : 'people'}
      {expense.receipt && <FileImage size={14} role="img" aria-label="Receipt attached" />}</small></div>
    {!compact && <div className="small-actions expense-actions"><IconButton label={`Edit ${expense.title}`} onClick={() => onEdit(expense.id)}><Pencil size={16} /></IconButton>
      <IconButton label={`Delete ${expense.title}`} className="danger-icon" onClick={() => onDelete(expense.id)}><Trash2 size={16} /></IconButton></div>}
  </li>
}

export function ExpenseDetails({ trip, expense }) {
  const payer = trip.members.find(({ id }) => expense.paidBy === id)
  const category = CATEGORIES.find(({ id }) => id === expense.category)
  return <div className="modal-content expense-detail">
    <div className="detail-total"><CategoryIcon category={category.id} /><div><strong>{formatMoney(expense.amountMinor, trip.currency)}</strong><p>{category.label} · {SPLIT_TYPES[expense.splitType]}</p></div></div>
    <dl className="detail-list"><div><dt>Paid by</dt><dd>{payer.name}</dd></div><div><dt>Date</dt><dd>{formatDate(expense.date)}</dd></div></dl>
    <section className="split-preview"><h3>Participant shares</h3><dl>{expense.participants.map((id) => <div key={id}>
      <dt>{trip.members.find((member) => member.id === id).name}</dt><dd>{formatMoney(expense.shares[id], trip.currency)}</dd>
    </div>)}</dl></section>
    {expense.notes && <section className="detail-notes"><h3>Notes</h3><p>{expense.notes}</p></section>}
    {expense.receipt && <figure className="detail-receipt"><img src={expense.receipt.src} alt={`Receipt for ${expense.title}`} /><figcaption>{expense.receipt.name} · Saved thumbnail</figcaption></figure>}
  </div>
}
