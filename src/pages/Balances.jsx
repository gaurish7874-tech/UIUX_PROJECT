import { ArrowDownLeft, ArrowDownUp, ArrowUpRight, CheckCircle2, History, Plus, Wallet } from 'lucide-react'
import BalanceTable, { BalanceBars } from '../components/BalanceTable.jsx'
import { SettlementCard } from '../components/Settlement.jsx'
import { EmptyState, PageHeading, SectionHeading, StatCard } from '../components/ui.jsx'
import { formatMoney } from '../lib/currency.js'

export default function Balances({ trip, summary, onRecord, onCopy, onUndo }) {
  const { balances, outstanding, suggestions, total } = summary
  const money = (amount) => formatMoney(amount, trip.currency)
  return <div className="page">
    <PageHeading title="Who owes whom?" description="Clear balances and settle up with confidence.">
      <button className="button primary" onClick={() => onRecord()} disabled={!suggestions.length}><Plus size={19} /> Record payment</button>
    </PageHeading>
    <section className="stat-grid" aria-label="Balance summary">
      <StatCard icon={Wallet} label="Total trip spending" value={money(total)} /><StatCard icon={ArrowDownUp} tone="purple" label="Total outstanding" value={money(outstanding)} />
      <StatCard icon={ArrowUpRight} tone="orange" label="Members who owe" value={balances.filter(({ net }) => net < 0).length} />
      <StatCard icon={ArrowDownLeft} tone="green" label="Members owed money" value={balances.filter(({ net }) => net > 0).length} />
    </section>
    <section className="panel"><SectionHeading title="Member balances" subtitle="Net balances include any completed payments." /><BalanceTable balances={balances} currency={trip.currency} /></section>
    {!!balances.length && <section className="panel"><SectionHeading title="Balance breakdown" subtitle="Debts extend left. Amounts to receive extend right." /><BalanceBars balances={balances} currency={trip.currency} /></section>}
    <section className="panel"><SectionHeading title="Suggested Settlements" subtitle="Record each payment after it happens." />
      {suggestions.length ? <ul className="settlements-list">{suggestions.map((transfer) => <SettlementCard key={`${transfer.from}:${transfer.to}`} trip={trip} transfer={transfer} onCopy={onCopy} onRecord={onRecord} />)}</ul>
        : <EmptyState icon={CheckCircle2} title="No payments outstanding" detail="Everyone’s balance is clear." />}
    </section>
    <section className="panel"><SectionHeading title="Completed payments" subtitle="Recorded transfers between trip members." />
      {trip.settlements.length ? <ul className="settlements-list">{[...trip.settlements].reverse().map((transfer) => <SettlementCard key={transfer.id} trip={trip} transfer={transfer} onUndo={onUndo} completed />)}</ul>
        : <EmptyState icon={History} title="No completed payments yet" detail="Payments will appear here as you record them." />}
    </section>
  </div>
}
