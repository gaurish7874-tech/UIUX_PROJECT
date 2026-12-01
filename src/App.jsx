import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Check, Compass, FlaskConical, Plus, X } from 'lucide-react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import DataSettings from './components/DataSettings.jsx'
import ExpenseForm from './components/ExpenseForm.jsx'
import { ExpenseDetails } from './components/ExpenseItem.jsx'
import Layout from './components/Layout.jsx'
import { SettlementForm } from './components/Settlement.jsx'
import { MemberForm, TripForm } from './components/TripForms.jsx'
import { ConfirmDialog, EmptyState, Field, IconButton, Modal, PageHeading } from './components/ui.jsx'
import { createDemoTrip } from './data/demo.js'
import { calculateCategoryTotals, calculateExpenseTimeline, calculateMemberBalances, calculateSettlements, calculateTotalExpenses } from './lib/calculations.js'
import { exportTrip, loadAppData, resetAppData, saveAppData, STORAGE_KEY } from './lib/storage.js'
import { createExpenseDraft } from './lib/validation.js'
import { Member, newId } from './models/Member.js'
import Balances from './pages/Balances.jsx'
import Charts from './pages/Charts.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Expenses from './pages/Expenses.jsx'
import TripSetup from './pages/TripSetup.jsx'

const storageMessages = {
  invalid: 'Saved data could not be read. The original is available to download in Data & settings.',
  unavailable: 'Browser storage is unavailable. Export trips to keep a copy of your changes.',
  quota: 'Browser storage is full or blocked. Export your trip or remove receipt thumbnails to free up space.',
}

function download(name, contents) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function summarize(trip) {
  if (!trip) return null
  const { members, expenses, settlements } = trip
  const total = calculateTotalExpenses(expenses)
  const balances = calculateMemberBalances(members, expenses, settlements)
  return {
    total, balances, categories: calculateCategoryTotals(expenses), timeline: calculateExpenseTimeline(expenses),
    average: expenses.length ? Math.round(total / expenses.length) : 0,
    highest: expenses.reduce((largest, expense) => !largest || expense.amountMinor > largest.amountMinor ? expense : largest, null),
    newest: [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    outstanding: balances.reduce((sum, { net }) => sum + Math.max(net, 0), 0),
    suggestions: calculateSettlements(balances),
  }
}

export default function App() {
  const [initial] = useState(loadAppData)
  const [data, setData] = useState(initial.data)
  const [storageStatus, setStorageStatus] = useState(initial.status)
  const [dialog, setDialog] = useState(null)
  const [formState, setFormState] = useState(null)
  const [toast, setToast] = useState(null)
  const lastSaved = useRef(initial.data)
  const navigate = useNavigate()
  const location = useLocation()
  const lastPath = useRef(location.pathname)
  const trip = data.trips.find(({ id }) => data.selectedTripId === id)
  const summary = useMemo(() => summarize(trip), [trip])

  useEffect(() => {
    if (storageStatus === 'invalid' || lastSaved.current === data) return
    try {
      saveAppData(data)
      lastSaved.current = data
      setStorageStatus('ready')
    } catch (error) {
      setStorageStatus(error.name === 'QuotaExceededError' ? 'quota' : 'unavailable')
    }
  }, [data, storageStatus])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (lastPath.current === location.pathname) return
    lastPath.current = location.pathname
    document.querySelector('main h1')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [location.pathname])

  const notify = (message, error = false) => setToast({ message, error })
  const close = () => { setDialog(null); setFormState(null) }
  const open = (type, extra = {}) => setDialog({ type, ...extra })
  const confirm = (title, detail, actionLabel, onConfirm) => open('confirm', { title, detail, actionLabel, onConfirm })
  const selectTrip = (id) => setData((current) => ({ ...current, selectedTripId: id }))
  const updateTrip = (update) => setData((current) => ({ ...current, trips: current.trips.map((entry) => entry.id === trip.id ? update(entry) : entry) }))

  function addTrip(newTrip, message, page = '/') {
    setData((current) => ({ ...current, trips: [...current.trips, newTrip], selectedTripId: newTrip.id }))
    close()
    navigate(page)
    notify(message)
  }

  function loadDemo() {
    const demo = data.trips.find(({ id }) => id === 'demo-manali')
    if (!demo) return addTrip(createDemoTrip(), 'Demo trip loaded.')
    selectTrip(demo.id)
    close()
    navigate('/')
    notify('Demo trip opened.')
  }

  function openExpense(id) {
    if (!trip.members.length) return open('needsMember')
    const existing = trip.expenses.find((entry) => entry.id === id)
    setFormState(createExpenseDraft(trip, existing))
    open('expense', { id })
  }

  function saveExpense(values, existing) {
    const now = new Date().toISOString()
    const record = { ...values, id: existing?.id ?? newId(), tripId: trip.id, createdAt: existing?.createdAt ?? now, updatedAt: now }
    updateTrip((current) => ({ ...current, expenses: existing ? current.expenses.map((expense) => expense.id === record.id ? record : expense) : [...current.expenses, record] }))
    close()
    notify(existing ? 'Expense updated.' : 'Expense saved.')
  }

  function removeExpense(id) {
    const expense = trip.expenses.find((entry) => entry.id === id)
    confirm('Delete expense?', `“${expense.title}” will be removed and balances will be recalculated.`, 'Delete expense', () => {
      updateTrip((current) => ({ ...current, expenses: current.expenses.filter((entry) => entry.id !== id) }))
      close()
      notify('Expense deleted.')
    })
  }

  function saveMember(values, existing) {
    const member = new Member({ ...existing, ...values })
    updateTrip((current) => ({ ...current, members: existing ? current.members.map((entry) => entry.id === member.id ? member : entry) : [...current.members, member] }))
    close()
    notify(existing ? 'Member updated.' : 'Member added.')
  }

  function removeMember(id) {
    const member = trip.members.find((entry) => entry.id === id)
    if (trip.expenses.some(({ paidBy, participants }) => paidBy === id || participants.includes(id)) || trip.settlements.some(({ from, to }) => from === id || to === id)) {
      return open('memberInUse', { member })
    }
    confirm('Remove member?', `${member.name} will be removed from this trip.`, 'Remove member', () => {
      updateTrip((current) => ({ ...current, members: current.members.filter((entry) => entry.id !== id), currentMemberId: current.currentMemberId === id ? null : current.currentMemberId }))
      close()
      notify('Member removed.')
    })
  }

  function deleteTrip() {
    confirm('Delete trip?', `“${trip.name}” and its expenses, members, and completed payments will be removed.`, 'Delete trip', () => {
      setData((current) => {
        const trips = current.trips.filter(({ id }) => id !== trip.id)
        return { ...current, trips, selectedTripId: trips[0]?.id ?? null }
      })
      close()
      navigate('/')
      notify('Trip deleted.')
    })
  }

  function savePayment(values) {
    const record = { ...values, id: newId(), createdAt: new Date().toISOString() }
    updateTrip((current) => ({ ...current, settlements: [...current.settlements, record] }))
    close()
    notify('Payment recorded.')
  }

  function undoPayment(id) {
    confirm('Undo recorded payment?', 'The transfer will be removed from payment history and outstanding balances will update.', 'Undo payment', () => {
      updateTrip((current) => ({ ...current, settlements: current.settlements.filter((entry) => entry.id !== id) }))
      close()
      notify('Payment undone.')
    })
  }

  async function copyDetails(details) {
    try { await navigator.clipboard.writeText(details); notify('Payment details copied.') }
    catch { open('copy', { details }) }
  }

  function exportCurrentTrip() {
    const slug = trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    download(`splittrip-${slug || 'trip'}.json`, exportTrip(trip))
    notify('Trip exported.')
  }

  function resetAll() {
    confirm('Reset all SplitTrip data?', 'All trips, receipt thumbnails, and preferences on this browser will be removed.', 'Reset all data', () => {
      try {
        const cleared = resetAppData()
        lastSaved.current = cleared
        setData(cleared)
        setStorageStatus('ready')
        close()
        navigate('/')
        notify('Local data reset.')
      } catch { notify('The browser could not reset saved data.', true) }
    })
  }

  function recoverStorage() {
    confirm('Replace saved data?', 'The original browser data will be replaced with the current session.', 'Replace saved data', () => {
      try {
        saveAppData(data)
        lastSaved.current = data
        setStorageStatus('ready')
        close()
        notify('Browser storage is ready.')
      } catch { notify('The browser could not save this session.', true) }
    })
  }

  function backupStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw === null) throw new Error('Missing data')
      download('splittrip-original-data.json', raw)
      notify('Original data downloaded.')
    } catch { notify('The original data could not be downloaded.', true) }
  }

  let modal = null
  if (dialog) {
    const expense = trip?.expenses.find(({ id }) => id === dialog.id)
    const member = trip?.members.find(({ id }) => id === dialog.id)
    switch (dialog.type) {
      case 'create':
        modal = <Modal title="Create a trip" description="Start a new workspace for your group expenses." onClose={close}><TripForm onCancel={close} onSave={(fields) => addTrip({ ...fields, id: newId(), currentMemberId: null, members: [], expenses: [], settlements: [], createdAt: new Date().toISOString() }, 'Trip created.', '/trip')} /></Modal>
        break
      case 'member':
        modal = <Modal title={member ? 'Edit member' : 'Add a trip member'} onClose={close}><MemberForm member={member} members={trip.members} onCancel={close} onSave={(values) => saveMember(values, member)} /></Modal>
        break
      case 'memberInUse':
        modal = <Modal title="This member is in use" description={`${dialog.member.name} is linked to expenses or completed payments. Edit or delete those entries, or undo the linked payments, before removing this person.`} onClose={close}><div className="modal-actions"><button className="button secondary" onClick={close}>Done</button></div></Modal>
        break
      case 'expense':
        modal = <Modal title={expense ? 'Edit expense' : 'Add an expense'} description="Record a shared cost and choose how to split it." onClose={close} wide>
          <ExpenseForm trip={trip} expense={expense} spentWithoutExpense={summary.total - (expense?.amountMinor ?? 0)} form={formState} setForm={setFormState} onSave={(values) => saveExpense(values, expense)} onCancel={close} /></Modal>
        break
      case 'needsMember':
        modal = <Modal title="Add a trip member first" description="Every expense needs a payer and at least one participant." onClose={close}>
          <div className="modal-actions"><button className="button secondary" onClick={close}>Cancel</button><button className="button primary" onClick={() => open('member')}>Add member</button></div></Modal>
        break
      case 'detail':
        modal = <Modal title={expense.title} onClose={close}><ExpenseDetails trip={trip} expense={expense} />
          <div className="modal-actions"><button className="button secondary" onClick={close}>Done</button><button className="button primary" onClick={() => openExpense(expense.id)}>Edit expense</button></div></Modal>
        break
      case 'settlement':
        modal = <Modal title="Record a payment" description="Add a transfer that has already happened." onClose={close}><SettlementForm trip={trip} balances={summary.balances} suggestion={dialog.suggestion} onSave={savePayment} onCancel={close} /></Modal>
        break
      case 'identity':
        modal = <Modal title="Choose your identity" description="Show your personal share and balance for this trip." onClose={close}><div className="modal-content"><Field label="Current member">
          <select data-autofocus value={trip.currentMemberId ?? ''} onChange={(event) => { const id = event.target.value || null; updateTrip((current) => ({ ...current, currentMemberId: id })) }}>
            <option value="">Group view</option>{trip.members.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select></Field></div><div className="modal-actions"><button className="button primary" onClick={close}>Done</button></div></Modal>
        break
      case 'settings':
        modal = <Modal title="Data & settings" description="Manage trips and backups on this device." onClose={close}><DataSettings trip={trip} status={storageStatus}
          onDemo={loadDemo} onExport={exportCurrentTrip} onImport={(imported) => addTrip(imported, 'Trip imported.')} onReset={resetAll} onRecover={recoverStorage} onBackup={backupStorage} onClose={close} /></Modal>
        break
      case 'copy':
        modal = <Modal title="Payment details" description="Select and copy the payment details." onClose={close}><div className="modal-content"><Field label="Payment details"><input data-autofocus readOnly value={dialog.details} onFocus={(event) => event.target.select()} /></Field></div>
          <div className="modal-actions"><button className="button primary" onClick={close}>Done</button></div></Modal>
        break
      case 'confirm':
        modal = <ConfirmDialog title={dialog.title} detail={dialog.detail} actionLabel={dialog.actionLabel} onConfirm={dialog.onConfirm} onClose={close} />
        break
    }
  }

  const overlays = <>{modal && <div key={`${dialog.type}:${dialog.id ?? ''}`}>{modal}</div>}
    <div className="toast-region" role={toast?.error ? 'alert' : 'status'}>{toast && <div className="toast">
      {toast.error ? <AlertCircle size={20} /> : <Check size={20} />}<span>{toast.message}</span><IconButton label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></IconButton>
    </div>}</div></>

  return <Layout trip={trip} trips={data.trips} theme={data.theme} selectTrip={selectTrip} canPersist={storageStatus === 'ready'} overlays={overlays}
    onTheme={() => setData((current) => ({ ...current, theme: current.theme === 'light' ? 'dark' : 'light' }))}
    onNew={() => open('create')} onSettings={() => open('settings')} onIdentity={() => open('identity')}>
    {storageStatus !== 'ready' && <div className="storage-warning" role="status"><AlertCircle size={19} /><p>{storageMessages[storageStatus]}</p><button className="text-button" onClick={() => open('settings')}>Data &amp; settings</button></div>}
    {trip ? <Routes>
      <Route path="/" element={<Dashboard key={trip.id} trip={trip} summary={summary} onExpense={() => openExpense()} onMember={() => open('member')} onView={(id) => open('detail', { id })} />} />
      <Route path="/trip" element={<TripSetup key={trip.id} trip={trip} onNew={() => open('create')} onSave={(values) => { updateTrip((current) => ({ ...current, ...values })); notify('Trip details saved.') }} onAdd={() => open('member')} onEdit={(id) => open('member', { id })} onRemove={removeMember} onDelete={deleteTrip} />} />
      <Route path="/expenses" element={<Expenses key={trip.id} trip={trip} summary={summary} onAdd={() => openExpense()} onView={(id) => open('detail', { id })} onEdit={openExpense} onDelete={removeExpense} />} />
      <Route path="/balances" element={<Balances trip={trip} summary={summary} onRecord={(suggestion) => open('settlement', { suggestion })} onCopy={copyDetails} onUndo={undoPayment} />} />
      <Route path="/charts" element={<Charts key={trip.id} trip={trip} summary={summary} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes> : <div className="page"><PageHeading title="Your trip, perfectly split." description="Track expenses, split bills, and settle up without the awkward math." />
      <section className="panel"><EmptyState icon={Compass} title="Where are you headed?" detail="Create a trip to start tracking expenses, or explore the sample trip first."><div className="button-row">
        <button className="button primary" onClick={() => open('create')}><Plus size={18} /> New trip</button><button className="button secondary" onClick={loadDemo}><FlaskConical size={18} /> Load Demo Trip</button>
      </div></EmptyState></section></div>}
  </Layout>
}
