import { ArrowDownUp, BarChart3, CalendarDays, Compass, MapPin, Plus, ReceiptText, Users, UserRoundPlus, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { statusFor } from '../components/BalanceTable.jsx'
import Chart from '../components/Chart.jsx'
import ExpenseItem from '../components/ExpenseItem.jsx'
import { SettlementCard } from '../components/Settlement.jsx'
import { Avatar, EmptyState, PageHeading, SectionHeading, StatCard } from '../components/ui.jsx'
import { formatMoney } from '../lib/currency.js'
import { dateRange } from '../lib/dates.js'

export default function Dashboard({ trip, summary, onExpense, onMember, onView }) {
  const { balances, categories, outstanding, suggestions, total, newest } = summary
  const money = (amount) => formatMoney(amount, trip.currency)
  const self = balances.find(({ member }) => member.id === trip.currentMemberId)
  const payers = balances.filter(({ paid }) => paid > 0).length
  const quickBalances = [...balances].sort((a, b) => Math.abs(b.net) - Math.abs(a.net)).slice(0, 4)
  return <div className="page dashboard">
    <PageHeading title="Your trip, perfectly split." description="Track expenses, split bills, and settle up without the awkward math.">
      <button className="button primary" onClick={onExpense}><Plus size={19} /> Add expense</button>
    </PageHeading>
    <section className={`trip-hero ${trip.cover === 'manali' ? 'manali-cover' : ''}`} aria-label="Current trip">
      <div className="hero-content"><span className="hero-caption"><Compass size={14} aria-hidden="true" /> Current trip</span><h2>{trip.name}</h2>
        <div className="hero-meta"><span><MapPin size={16} aria-hidden="true" />{trip.destination}</span><span><CalendarDays size={16} aria-hidden="true" />{dateRange(trip.startDate, trip.endDate)}</span></div>
      </div>
      <Link to="/trip" className="hero-members" aria-label={`View trip members (${trip.members.length})`}>
        <span className="avatar-stack">{trip.members.slice(0, 4).map((member) => <Avatar member={member} key={member.id} />)}</span>
        <span>{trip.members.length} {trip.members.length === 1 ? 'traveler' : 'travelers'}</span>
      </Link>
    </section>
    <section className="stat-grid" aria-label="Trip summary">
      <StatCard icon={Wallet} label="Total trip expenses" value={money(total)} detail={`${trip.expenses.length} ${trip.expenses.length === 1 ? 'transaction' : 'transactions'}`} />
      <StatCard icon={Users} tone="purple" label="Total members" value={trip.members.length} detail={`${payers} ${payers === 1 ? 'has' : 'have'} paid so far`} />
      <StatCard icon={ReceiptText} tone="cyan" label={self ? 'Your share' : 'Average group share'} value={money(self?.owed ?? (trip.members.length ? Math.round(total / trip.members.length) : 0))} detail={self ? 'Your portion of trip expenses' : 'Per traveler'} />
      <StatCard icon={ArrowDownUp} tone="orange" label={self ? 'Your outstanding balance' : 'Outstanding balance'} value={money(self ? Math.abs(self.net) : outstanding)} detail={self ? statusFor(self.net)[1] : outstanding ? 'Still to settle as a group' : 'All settled'} />
    </section>
    <div className="dashboard-grid">
      <section className="panel recent-panel"><SectionHeading title="Recent expenses" subtitle={newest.length ? `Showing ${Math.min(newest.length, 5)} of ${newest.length} transactions` : undefined}><Link className="text-button" to="/expenses">View all</Link></SectionHeading>
        {newest.length ? <ul className="expense-list">{newest.slice(0, 5).map((expense) => <ExpenseItem key={expense.id} expense={expense} trip={trip} onView={onView} compact />)}</ul>
          : <EmptyState icon={ReceiptText} title="No expenses recorded yet." detail="Add a shared expense to start tracking your trip."><button className="button secondary" onClick={onExpense}>Add expense</button></EmptyState>}
      </section>
      <section className="panel spending-panel"><SectionHeading title="Spending by category" subtitle={categories.length ? 'Largest categories first' : undefined}><Link className="text-button" to="/charts">Details</Link></SectionHeading>
        <Chart categories={categories} total={total} currency={trip.currency} compact />
      </section>
      <section className="panel quick-balances"><SectionHeading title="Quick balances"><Link className="text-button" to="/balances">All balances</Link></SectionHeading>
        {quickBalances.length ? <ul className="quick-balance-list">{quickBalances.map(({ member, net }) => {
          const [tone, status] = statusFor(net)
          return <li key={member.id}><Avatar member={member} /><div><strong>{member.name}</strong><small>{status}</small></div><strong className={`amount-${tone}`}>{net > 0 ? '+' : ''}{money(net)}</strong></li>
        })}</ul> : <EmptyState icon={Users} title="No balances yet" detail="Add members to calculate balances." />}
      </section>
      <section className="panel settlement-panel"><SectionHeading title="Settlement preview"><Link className="text-button" to="/balances">View plan</Link></SectionHeading>
        {suggestions.length ? <ul>{suggestions.slice(0, 3).map((transfer) => <SettlementCard key={`${transfer.from}:${transfer.to}`} transfer={transfer} trip={trip} compact />)}</ul>
          : <EmptyState icon={ArrowDownUp} title="No payments due" detail="Suggested payments appear when someone has a balance." />}
      </section>
    </div>
    <section className="panel quick-actions"><SectionHeading title="Quick actions" /><div className="quick-action-grid">
      <button className="quick-action" onClick={onExpense}><span className="icon-tile tone-blue"><Plus size={19} /></span>Add expense</button>
      <button className="quick-action" onClick={onMember}><span className="icon-tile tone-purple"><UserRoundPlus size={19} /></span>Add member</button>
      <Link className="quick-action" to="/balances"><span className="icon-tile tone-orange"><ArrowDownUp size={19} /></span>View balances</Link>
      <Link className="quick-action" to="/charts"><span className="icon-tile tone-cyan"><BarChart3 size={19} /></span>View charts</Link>
    </div></section>
  </div>
}
