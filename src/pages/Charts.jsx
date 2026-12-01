import { ArrowUpRight, CalendarDays, Calculator, ChartBar, ChartPie, Wallet } from 'lucide-react'
import Chart from '../components/Chart.jsx'
import { Avatar, EmptyState, PageHeading, SectionHeading, StatCard } from '../components/ui.jsx'
import { CATEGORIES } from '../lib/constants.js'
import { formatMoney } from '../lib/currency.js'
import { formatDate } from '../lib/dates.js'

export default function Charts({ trip, summary }) {
  const { balances, categories, total, average, highest, timeline } = summary
  const money = (amount) => formatMoney(amount, trip.currency)
  const topCategory = CATEGORIES.find(({ id }) => id === categories[0]?.id)
  const paidMax = balances.reduce((max, { paid }) => Math.max(max, paid), 1)
  const timelineMax = timeline.reduce((max, { amount }) => Math.max(max, amount), 1)
  return <div className="page">
    <PageHeading title="Spending insights" description="See what you spent, who paid, and how spending changed over the trip." />
    <section className="stat-grid" aria-label="Analytics summary">
      <StatCard icon={Wallet} label="Total spending" value={money(total)} /><StatCard icon={Calculator} tone="cyan" label="Average expense" value={money(average)} />
      <StatCard icon={ArrowUpRight} tone="orange" label="Largest expense" value={money(highest?.amountMinor ?? 0)} detail={highest?.title} />
      <StatCard icon={ChartPie} tone="purple" label="Top spending category" value={topCategory?.label ?? '—'} detail={topCategory ? money(categories[0].amount) : undefined} />
    </section>
    <div className="analytics-grid">
      <section className="panel"><SectionHeading title="Spending by category" subtitle="Select a category to highlight it." /><Chart categories={categories} total={total} currency={trip.currency} /></section>
      <section className="panel"><SectionHeading title="Spending by member" subtitle="How much each traveler paid in expenses." />
        {balances.length ? <ul className="analytics-bars">{[...balances].sort((a, b) => b.paid - a.paid).map(({ member, paid }) => <li key={member.id}>
          <div className="bar-label"><span><Avatar member={member} />{member.name}</span><strong>{money(paid)}</strong></div>
          <div className="bar-track" aria-hidden="true"><span className={`tone-${member.avatarColor}`} style={{ width: `${paid / paidMax * 100}%` }} /></div>
        </li>)}</ul> : <EmptyState icon={ChartBar} title="No member spending yet" detail="Add trip members to track who paid." />}
      </section>
    </div>
    <section className="panel"><SectionHeading title="Expense timeline" subtitle="Total expenses by travel date." />
      {timeline.length ? <ul className="analytics-bars timeline">{timeline.map(({ date, amount }) => <li key={date}>
        <div className="bar-label"><span><CalendarDays size={17} aria-hidden="true" />{formatDate(date)}</span><strong>{money(amount)}</strong></div>
        <div className="bar-track" aria-hidden="true"><span className="tone-blue" style={{ width: `${amount / timelineMax * 100}%` }} /></div>
      </li>)}</ul> : <EmptyState icon={CalendarDays} title="No dates to display" detail="Record an expense to see your daily spending." />}
    </section>
    <section className="panel"><SectionHeading title="Category summary" subtitle="Transaction counts and spending totals." />
      {categories.length ? <div className="table-scroll" role="region" aria-label="Category spending table" tabIndex={0}><table>
        <thead><tr><th scope="col">Category</th><th scope="col">Transactions</th><th scope="col">Total spending</th><th scope="col">Share of total</th></tr></thead>
        <tbody>{categories.map(({ id, amount, count }) => {
          const { label, color } = CATEGORIES.find((row) => row.id === id)
          return <tr key={id}><th scope="row"><span className="table-category"><i style={{ '--category-color': color }} aria-hidden="true" />{label}</span></th>
            <td>{count}</td><td>{money(amount)}</td><td>{(amount / total * 100).toFixed(1)}%</td></tr>
        })}</tbody>
      </table></div> : <EmptyState icon={ChartPie} title="No categories to summarize" />}
    </section>
  </div>
}
