export const calculateTotalExpenses = (expenses) => expenses.reduce((sum, expense) => sum + expense.amountMinor, 0)

export function calculateMemberContributions(members, expenses) {
  const initial = Object.fromEntries(members.map(({ id }) => [id, { paid: 0, owed: 0 }]))
  return expenses.reduce((totals, expense) => {
    totals[expense.paidBy].paid += expense.amountMinor
    for (const id of expense.participants) totals[id].owed += expense.shares[id]
    return totals
  }, initial)
}

export function calculateMemberBalances(members, expenses, settlements = []) {
  const contributions = calculateMemberContributions(members, expenses)
  const adjustments = settlements.reduce((totals, { from, to, amountMinor }) => {
    totals[from] += amountMinor
    totals[to] -= amountMinor
    return totals
  }, Object.fromEntries(members.map(({ id }) => [id, 0])))

  return members.map((member) => {
    const { paid, owed } = contributions[member.id]
    return { member, paid, owed, adjustment: adjustments[member.id], net: paid - owed + adjustments[member.id] }
  })
}

export function calculateCategoryTotals(expenses) {
  return Object.entries(expenses.reduce((totals, { category, amountMinor }) => {
    const row = totals[category] ?? { amount: 0, count: 0 }
    totals[category] = { amount: row.amount + amountMinor, count: row.count + 1 }
    return totals
  }, {})).map(([id, values]) => ({ id, ...values })).sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id, 'en'))
}

export function calculateExpenseTimeline(expenses) {
  const dates = expenses.reduce((totals, { date, amountMinor }) => {
    totals[date] = (totals[date] ?? 0) + amountMinor
    return totals
  }, {})
  return Object.entries(dates).sort(([a], [b]) => a.localeCompare(b)).map(([date, amount]) => ({ date, amount }))
}

export function calculateSettlements(balances) {
  const sortByOutstanding = (a, b) => b.remaining - a.remaining || (a.id < b.id ? -1 : Number(a.id > b.id))
  const creditors = balances.filter(({ net }) => net > 0).map(({ member, net }) => ({ id: member.id, remaining: net })).sort(sortByOutstanding)
  const debtors = balances.filter(({ net }) => net < 0).map(({ member, net }) => ({ id: member.id, remaining: -net })).sort(sortByOutstanding)
  const transfers = []
  let debtorIndex = 0
  let creditorIndex = 0
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex]
    const creditor = creditors[creditorIndex]
    const amountMinor = Math.min(debtor.remaining, creditor.remaining)
    transfers.push({ from: debtor.id, to: creditor.id, amountMinor })
    debtor.remaining -= amountMinor
    creditor.remaining -= amountMinor
    if (!debtor.remaining) debtorIndex += 1
    if (!creditor.remaining) creditorIndex += 1
  }
  return transfers
}

export function settlementLimit(balances, from, to) {
  if (from === to) return 0
  const debtor = balances.find(({ member }) => member.id === from)
  const creditor = balances.find(({ member }) => member.id === to)
  return Math.max(0, Math.min(-(debtor?.net ?? 0), creditor?.net ?? 0))
}
