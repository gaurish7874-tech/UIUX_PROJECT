import { Member } from '../models/Member.js'
import { splitByPercentage, splitCustom, splitEqually } from '../lib/splits.js'

export function createDemoTrip() {
  const id = 'demo-manali'
  const createdAt = '2026-05-14T10:00:00.000Z'
  const members = [
    { id: 'aarav', name: 'Aarav Sharma', avatarColor: 'blue' },
    { id: 'priya', name: 'Priya Mehta', avatarColor: 'purple' },
    { id: 'rohan', name: 'Rohan Kapoor', avatarColor: 'orange' },
    { id: 'simran', name: 'Simran Kaur', avatarColor: 'green' },
  ].map((member) => new Member({ ...member, createdAt }))
  const all = members.map((member) => member.id)
  const expenses = [
    { id: 'hotel', title: 'Hotel stay', amountMinor: 800_000, category: 'stay', paidBy: 'aarav', date: '2026-05-14' },
    { id: 'dinner', title: 'Dinner at The Johnson Café', amountMinor: 240_000, category: 'food', paidBy: 'priya', date: '2026-05-15' },
    { id: 'taxi', title: 'Taxi to Solang Valley', amountMinor: 180_000, category: 'transport', paidBy: 'rohan', date: '2026-05-16' },
    { id: 'breakfast', title: 'Breakfast in Old Manali', amountMinor: 120_000, category: 'food', paidBy: 'simran', date: '2026-05-17', splitType: 'custom', shares: { aarav: 30_000, priya: 35_000, rohan: 30_000, simran: 25_000 } },
    { id: 'paragliding', title: 'Paragliding at Solang', amountMinor: 400_000, category: 'activities', paidBy: 'aarav', date: '2026-05-17', participants: ['aarav', 'priya', 'simran'] },
    { id: 'fuel', title: 'Fuel for the drive back', amountMinor: 200_000, category: 'fuel', paidBy: 'priya', date: '2026-05-18', splitType: 'percentage', percentages: { aarav: 3000, priya: 3000, rohan: 2000, simran: 2000 } },
  ].map((expense, index) => {
    const { amountMinor, shares, percentages, participants = all, splitType = 'equal' } = expense
    const time = `${expense.date}T1${index}:00:00.000Z`
    const allocation = splitType === 'percentage' ? splitByPercentage(amountMinor, percentages, all)
      : splitType === 'custom' ? splitCustom(amountMinor, shares, all) : splitEqually(amountMinor, participants)
    return { ...expense, tripId: id, participants, splitType, shares: allocation, notes: '', receipt: null, createdAt: time, updatedAt: time }
  })
  return {
    id, name: 'Manali Adventure', destination: 'Manali, Himachal Pradesh',
    startDate: '2026-05-14', endDate: '2026-05-18', currency: 'INR',
    description: 'Five days of mountain air, good food, and adventures with friends.', cover: 'manali',
    members, expenses, settlements: [], currentMemberId: null, createdAt,
  }
}
