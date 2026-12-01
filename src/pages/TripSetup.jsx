import { Plus, Trash2 } from 'lucide-react'
import { MemberList, TripForm } from '../components/TripForms.jsx'
import { PageHeading, SectionHeading } from '../components/ui.jsx'

export default function TripSetup({ trip, onNew, onSave, onAdd, onEdit, onRemove, onDelete }) {
  return <div className="page">
    <PageHeading title="Trip setup" description="Manage your trip details and who’s coming along."><button className="button primary" onClick={onNew}><Plus size={19} /> New trip</button></PageHeading>
    <div className="settings-grid">
      <section className="panel"><SectionHeading title="Trip details" subtitle="Set your destination, travel dates, and currency." />
        <div className="section-body"><TripForm key={JSON.stringify([trip.id, trip.name, trip.destination, trip.startDate, trip.endDate, trip.currency, trip.description])} trip={trip} onSave={onSave} /></div>
      </section>
      <MemberList trip={trip} onAdd={onAdd} onEdit={onEdit} onRemove={onRemove} />
    </div>
    <section className="panel delete-trip"><SectionHeading title="Delete this trip" subtitle="Remove this trip, its expenses, members, and completed payments from this device.">
      <button className="button secondary danger-text" onClick={onDelete}><Trash2 size={17} /> Delete trip</button>
    </SectionHeading></section>
  </div>
}
