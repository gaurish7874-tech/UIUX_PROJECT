import { useEffect, useRef, useState } from 'react'
import { Download, FlaskConical, Trash2, Upload } from 'lucide-react'
import { importTrip } from '../lib/storage.js'
import { Field } from './ui.jsx'

const maxImport = 5 * 1024 * 1024

export default function DataSettings({ trip, status, onDemo, onExport, onImport, onReset, onRecover, onBackup, onClose }) {
  const token = useRef(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => () => { token.current += 1 }, [])

  async function readImport(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (file.size > maxImport) return setError('Choose a SplitTrip JSON export under 5 MB.')
    const request = ++token.current
    setBusy(true)
    try {
      const imported = importTrip(await file.text())
      if (token.current === request) onImport(imported)
    } catch {
      if (token.current === request) setError('This file is invalid. Choose a SplitTrip JSON export with intact trip references.')
    } finally {
      if (token.current === request) setBusy(false)
    }
  }

  return <>
    <div className="modal-content data-settings">
      {status === 'invalid' && <section className="recovery-panel"><h3>Recover browser storage</h3><p>Download the original data before replacing it with this session.</p>
        <div className="button-row"><button className="button secondary" onClick={onBackup}><Download size={16} /> Download original</button>
          <button className="button secondary" onClick={onRecover}>Replace saved data</button></div></section>}
      <section><h3>Sample trip</h3><p>Open Manali Adventure to explore example expenses, charts, and balances.</p>
        <button className="button secondary" onClick={onDemo}><FlaskConical size={17} /> Load Demo Trip</button></section>
      <section><h3>Back up a trip</h3><p>Export {trip ? trip.name : 'a trip'} as JSON, including its saved receipt thumbnails.</p>
        <button className="button secondary" disabled={!trip} onClick={onExport}><Download size={17} /> Export current trip</button></section>
      <section><h3><Upload size={17} /> Import a trip</h3><Field label="SplitTrip JSON file" error={error} hint="Imports are added as separate trips.">
        <input type="file" accept=".json,application/json" onChange={readImport} disabled={busy} /></Field>
        {busy && <small role="status">Checking trip data…</small>}
      </section>
      <section><h3>Clear local data</h3><p>Remove all trips and preferences saved by SplitTrip on this browser.</p>
        <button className="button secondary danger-text" onClick={onReset}><Trash2 size={17} /> Reset all data</button></section>
    </div>
    <div className="modal-actions"><button className="button secondary" onClick={onClose}>Done</button></div>
  </>
}
