import { Scale } from 'lucide-react'
import { formatMoney } from '../lib/currency.js'
import { Avatar, EmptyState } from './ui.jsx'

export const statusFor = (net) => net > 0 ? ['positive', 'Gets back'] : net < 0 ? ['negative', 'Owes'] : ['neutral', 'Settled']

export default function BalanceTable({ balances, currency }) {
  if (!balances.length) return <EmptyState icon={Scale} title="No balances yet" detail="Add trip members and expenses to calculate balances." />
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Member balance table">
    <table><thead><tr>{['Member', 'Total paid', 'Total share', 'Net balance', 'Status'].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{balances.map(({ member, paid, owed, net }) => {
        const [tone, status] = statusFor(net)
        return <tr key={member.id}><th scope="row"><span className="table-member"><Avatar member={member} />{member.name}</span></th>
          <td>{formatMoney(paid, currency)}</td><td>{formatMoney(owed, currency)}</td><td className={`amount-${tone}`}><strong>{net > 0 ? '+' : ''}{formatMoney(net, currency)}</strong></td>
          <td><span className={`status ${tone}`}>{status}</span></td></tr>
      })}</tbody>
    </table>
  </div>
}

export function BalanceBars({ balances, currency }) {
  if (!balances.length) return null
  const max = Math.max(1, ...balances.map(({ net }) => Math.abs(net)))
  return <ul className="balance-bars">{balances.map(({ member, net }) => {
    const [tone, status] = statusFor(net)
    return <li key={member.id}><div><Avatar member={member} /><span>{member.name}</span></div>
      <div className="balance-track" aria-hidden="true"><span className={`balance-bar ${tone}`} style={{ '--width': `${Math.abs(net) / max * 50}%` }} /></div>
      <strong className={`amount-${tone}`}>{status}{net !== 0 && ` ${formatMoney(Math.abs(net), currency)}`}</strong></li>
  })}</ul>
}
