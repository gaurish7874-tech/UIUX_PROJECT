import { useMemo, useState } from 'react'
import { ArrowUpRight, Calculator, ListFilter, Plus, ReceiptText, Search, Wallet } from 'lucide-react'
import ExpenseItem from '../components/ExpenseItem.jsx'
import { EmptyState, Field, PageHeading, SectionHeading, StatCard } from '../components/ui.jsx'
import { CATEGORIES, SPLIT_TYPES } from '../lib/constants.js'
import { formatMoney } from '../lib/currency.js'

const defaults = { search: '', category: '', payer: '', date: '', split: '', sort: 'newest' }

export default function Expenses({ trip, summary, onAdd, onView, onEdit, onDelete }) {
  const [filters, setFilters] = useState(defaults)
  const { newest, total, average, highest } = summary
  const money = (amount) => formatMoney(amount, trip.currency)
  const { search, category, payer, date, split, sort } = filters
  const results = useMemo(() => {
    const term = search.trim().toLowerCase()
    const memberNames = Object.fromEntries(trip.members.map(({ id, name }) => [id, name]))
    const categoryLabels = Object.fromEntries(CATEGORIES.map(({ id, label }) => [id, label]))
    const matched = newest.filter((entry) => (!category || entry.category === category) && (!payer || entry.paidBy === payer)
      && (!date || entry.date === date) && (!split || entry.splitType === split)
      && (!term || [entry.title, memberNames[entry.paidBy], categoryLabels[entry.category]].some((value) => value.toLowerCase().includes(term))))
    if (sort === 'oldest') return matched.reverse()
    if (sort === 'high') return matched.sort((a, b) => b.amountMinor - a.amountMinor)
    if (sort === 'low') return matched.sort((a, b) => a.amountMinor - b.amountMinor)
    return matched
  }, [newest, trip.members, search, category, payer, date, split, sort])
  const change = (event) => setFilters({ ...filters, [event.target.name]: event.target.value })
  const filtered = Object.entries(filters).some(([key, value]) => defaults[key] !== value)
  return <div className="page">
    <PageHeading title="Expenses" description="Track and manage everything your group spends."><button className="button primary" onClick={onAdd}><Plus size={19} /> Add expense</button></PageHeading>
    <section className="stat-grid" aria-label="Expense summary">
      <StatCard icon={Wallet} label="Total expenses" value={money(total)} /><StatCard icon={ReceiptText} tone="purple" label="Transactions" value={trip.expenses.length} />
      <StatCard icon={Calculator} tone="cyan" label="Average expense" value={money(average)} /><StatCard icon={ArrowUpRight} tone="orange" label="Highest expense" value={money(highest?.amountMinor ?? 0)} />
    </section>
    <section className="panel"><SectionHeading title="All expenses" subtitle={`${trip.expenses.length} ${trip.expenses.length === 1 ? 'transaction' : 'transactions'} in this trip`} />
      {trip.expenses.length ? <><div className="expense-filters">
        <div className="search-field"><Search size={18} aria-hidden="true" /><input type="search" name="search" aria-label="Search expenses" placeholder="Search title, payer, or category" value={search} onChange={change} /></div>
        <div className="filter-grid">
          <Field label="Category"><select name="category" value={category} onChange={change}><option value="">All categories</option>{CATEGORIES.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}</select></Field>
          <Field label="Payer"><select name="payer" value={payer} onChange={change}><option value="">All payers</option>{trip.members.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}</select></Field>
          <Field label="Date"><input name="date" type="date" value={date} onChange={change} /></Field>
          <Field label="Split type"><select name="split" value={split} onChange={change}><option value="">All splits</option>{Object.entries(SPLIT_TYPES).map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></Field>
          <Field label="Sort by"><select name="sort" value={sort} onChange={change}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="high">Highest amount</option><option value="low">Lowest amount</option></select></Field>
        </div>
        {filtered && <div className="filter-feedback"><span role="status">{results.length} {results.length === 1 ? 'result' : 'results'}</span><button className="text-button" onClick={() => setFilters(defaults)}>Clear filters</button></div>}
      </div>
        {results.length ? <ul className="expense-list full-expense-list">{results.map((expense) => <ExpenseItem key={expense.id} expense={expense} trip={trip} onView={onView} onEdit={onEdit} onDelete={onDelete} />)}</ul>
          : <EmptyState icon={ListFilter} title="No matching expenses" detail="Try a different search or clear the filters." />}</>
        : <EmptyState icon={ReceiptText} title="No expenses recorded yet." detail="Start tracking your trip spending by adding your first expense."><button className="button primary" onClick={onAdd}><Plus size={17} /> Add expense</button></EmptyState>}
    </section>
  </div>
}
