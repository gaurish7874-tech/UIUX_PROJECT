import { cloneElement, useEffect, useId, useRef } from 'react'
import { BedDouble, CarFront, CircleHelp, Clapperboard, Fuel, Mountain, ShoppingBag, Utensils, X } from 'lucide-react'
import { CATEGORIES } from '../lib/constants.js'

const categoryIcons = { food: Utensils, stay: BedDouble, transport: CarFront, entertainment: Clapperboard, shopping: ShoppingBag, activities: Mountain, fuel: Fuel, misc: CircleHelp }

export function Avatar({ member, className = '' }) {
  return <span className={`avatar tone-${member.avatarColor} ${className}`} aria-hidden="true" title={member.getDisplayName()}>{member.getInitials()}</span>
}

export function CategoryIcon({ category }) {
  const Icon = categoryIcons[category]
  const { tone } = CATEGORIES.find(({ id }) => id === category)
  return <span className={`icon-tile tone-${tone}`}><Icon size={19} aria-hidden="true" /></span>
}

export function PageHeading({ title, description, children }) {
  return <header className="page-heading"><div><h1 tabIndex={-1}>{title}</h1><p>{description}</p></div>{children && <div className="button-row">{children}</div>}</header>
}

export function SectionHeading({ title, subtitle, children }) {
  return <header className="section-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</header>
}

export function StatCard({ icon: Icon, tone = 'blue', label, value, detail }) {
  return <div className="stat-card">
    <span className={`icon-tile tone-${tone}`}><Icon size={20} aria-hidden="true" /></span>
    <div className="stat-content"><p>{label}</p><strong>{value}</strong>{detail && <small>{detail}</small>}</div>
  </div>
}

export function EmptyState({ icon: Icon, title, detail, children }) {
  return <div className="empty-state"><span className="icon-tile tone-blue"><Icon size={24} aria-hidden="true" /></span><strong>{title}</strong>
    {detail && <p>{detail}</p>}{children}</div>
}

export function IconButton({ label, className = '', children, ...props }) {
  return <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...props}>{children}</button>
}

export function Field({ label, error, hint, children, className = '' }) {
  const id = useId()
  return <div className={`field ${className}`}>
    <label htmlFor={id}>{label}</label>
    {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined })}
    {hint && <small id={`${id}-hint`} className="field-hint">{hint}</small>}
    {error && <small id={`${id}-error`} className="field-error">{error}</small>}
  </div>
}

export function focusInvalid(event) {
  const form = event.currentTarget
  requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus())
}

export function Modal({ title, description, onClose, children, wide = false }) {
  const ref = useRef(null)
  const titleId = useId()
  const descriptionId = useId()
  useEffect(() => {
    const dialog = ref.current
    const previouslyFocused = document.activeElement
    dialog.showModal()
    const initial = dialog.querySelector('[data-autofocus]')
    if (initial) initial.focus()
    return () => {
      dialog.close()
      // React may remove the original trigger during this commit (for example after deletion).
      queueMicrotask(() => {
        if (document.querySelector('dialog[open]')) return
        if (document.activeElement !== document.body && document.activeElement !== previouslyFocused) return
        if (previouslyFocused?.isConnected && previouslyFocused !== document.body) previouslyFocused.focus()
        else document.querySelector('main h1')?.focus()
      })
    }
  }, [])

  return <dialog ref={ref} className={`modal ${wide ? 'modal-wide' : ''}`} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <header className="modal-heading"><div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
      <IconButton label="Close dialog" onClick={onClose}><X size={20} /></IconButton></header>
    {children}
  </dialog>
}

export function ConfirmDialog({ title, detail, actionLabel, onConfirm, onClose }) {
  return <Modal title={title} description={detail} onClose={onClose}>
    <div className="modal-actions"><button autoFocus className="button secondary" onClick={onClose}>Cancel</button>
      <button className="button danger" onClick={onConfirm}>{actionLabel}</button></div>
  </Modal>
}
