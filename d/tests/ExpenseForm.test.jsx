// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import ExpenseForm from '../src/components/ExpenseForm.jsx'
import { Member } from '../src/models/Member.js'
import { createExpenseDraft } from '../src/lib/validation.js'

afterEach(cleanup)

const trip = { id: 'trip', currency: 'INR', members: [{ id: 'ari', name: 'Ari' }, { id: 'kai', name: 'Kai' }, { id: 'dev', name: 'Dev' }].map((data) => new Member(data)) }

function ControlledForm({ onSave }) {
  const [form, setForm] = useState(() => createExpenseDraft(trip))
  return <ExpenseForm trip={trip} spentWithoutExpense={0} form={form} setForm={setForm} onSave={onSave} onCancel={() => {}} />
}

it('blocks incomplete submissions and displays an exact live equal split', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(<ControlledForm onSave={save} />)
  await user.click(screen.getByRole('button', { name: 'Save expense' }))
  expect(screen.getByLabelText('Expense title').getAttribute('aria-invalid')).toBe('true')
  expect(save).not.toHaveBeenCalled()
  await user.type(screen.getByLabelText('Expense title'), 'Cab')
  await user.type(screen.getByLabelText('Amount (INR)'), '1000')
  const preview = screen.getByRole('heading', { name: 'How this expense will be split' }).closest('section')
  expect(within(preview).getByText('₹333.34')).toBeTruthy()
  expect(within(preview).getAllByText('₹333.33')).toHaveLength(2)
  await user.click(screen.getByRole('button', { name: 'Save expense' }))
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ amountMinor: 100_000, shares: { ari: 33_334, kai: 33_333, dev: 33_333 } }))
})

it('validates custom allocation and supports a payer outside the split', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(<ControlledForm onSave={save} />)
  await user.type(screen.getByLabelText('Expense title'), 'Lunch')
  await user.type(screen.getByLabelText('Amount (INR)'), '10')
  await user.click(screen.getByRole('checkbox', { name: 'Ari' }))
  await user.click(screen.getByRole('radio', { name: 'Custom amounts' }))
  await user.type(screen.getByLabelText('Kai (INR)'), '4.25')
  await user.type(screen.getByLabelText('Dev (INR)'), '5')
  expect(screen.getByText('₹0.75 is still unassigned.')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Save expense' }))
  expect(save).not.toHaveBeenCalled()
  await user.clear(screen.getByLabelText('Dev (INR)'))
  await user.type(screen.getByLabelText('Dev (INR)'), '5.75')
  await user.click(screen.getByRole('button', { name: 'Save expense' }))
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ paidBy: 'ari', participants: ['kai', 'dev'], shares: { kai: 425, dev: 575 } }))
})
