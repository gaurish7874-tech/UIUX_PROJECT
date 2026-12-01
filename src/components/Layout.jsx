import { BarChart3, ChevronDown, ChevronRight, Compass, Database, LayoutGrid, MapPin, Moon, Plus, ReceiptText, Scale, Sun, UserRound } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { Avatar, IconButton } from './ui.jsx'

const pages = [
  { path: '/', title: 'Dashboard', icon: LayoutGrid, mobile: 'Overview' },
  { path: '/trip', title: 'Trip Setup', icon: MapPin, mobile: 'Trip' },
  { path: '/expenses', title: 'Expenses', icon: ReceiptText, mobile: 'Expenses' },
  { path: '/balances', title: 'Balances', icon: Scale, mobile: 'Balances' },
  { path: '/charts', title: 'Charts', icon: BarChart3, mobile: 'Charts' },
]

export default function Layout({ trip, trips, theme, selectTrip, onTheme, onNew, onSettings, onIdentity, canPersist, overlays, children }) {
  const { pathname } = useLocation()
  const page = pages.find(({ path }) => path === pathname) ?? pages[0]
  const currentMember = trip?.members.find(({ id }) => id === trip.currentMemberId)
  return <div className="layout" data-theme={theme}>
    <a href="#main-content" className="skip-link" onClick={(event) => {
      event.preventDefault()
      document.getElementById('main-content').focus()
    }}>Skip to content</a>
    <aside className="sidebar">
      <NavLink className="brand" to="/" aria-label="SplitTrip dashboard"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="36" height="36" /><span>Split<span>Trip</span></span></NavLink>
      <div className="trip-picker">
        <span className="sidebar-caption">Your trip</span>
        <div className="trip-select"><span className="icon-tile tone-blue"><Compass size={19} /></span>
          <select aria-label="Switch trip" disabled={!trips.length} value={trip?.id ?? ''} onChange={(event) => selectTrip(event.target.value)}>
            {!trips.length && <option value="">No trips yet</option>}{trips.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select><ChevronDown size={15} className="trip-chevron" aria-hidden="true" /></div>
        <button className="new-trip-link" onClick={onNew}><Plus size={15} /> New trip</button>
      </div>
      <nav aria-label="Main navigation" className="main-nav">
        <span className="sidebar-caption">Workspace</span>
        {pages.map(({ path, title, icon: Icon, mobile }) => <NavLink key={path} to={path} end title={title}>
          <Icon size={19} strokeWidth={1.9} aria-hidden="true" /><span className="desktop-label">{title}</span><span className="mobile-label">{mobile}</span>
        </NavLink>)}
      </nav>
      <div className="sidebar-footer"><button onClick={onSettings}><Database size={18} /> Data &amp; settings</button>
        <small><span className={canPersist ? '' : 'storage-offline'} /> {canPersist ? 'Stored on this device' : 'Saving needs attention'}</small></div>
    </aside>
    <div className="main-column">
      <header className="topbar">
        <div className="breadcrumb"><span>{trip?.name ?? 'SplitTrip'}</span><ChevronRight size={14} aria-hidden="true" /><strong>{page.title}</strong></div>
        <div className="topbar-actions">
          <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={onTheme}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</IconButton>
          <IconButton label="Data & settings" className="mobile-settings" onClick={onSettings}><Database size={19} /></IconButton>
          <button className="identity-button" onClick={onIdentity} aria-label={currentMember ? `Current member: ${currentMember.name}. Change identity` : 'Set your identity'} disabled={!trip?.members.length}>
            {currentMember ? <Avatar member={currentMember} /> : <span className="icon-tile tone-slate"><UserRound size={17} aria-hidden="true" /></span>}
            <span>{currentMember?.name ?? 'Set identity'}</span><ChevronDown size={14} aria-hidden="true" />
          </button>
        </div>
      </header>
      <main id="main-content" className="main-content" tabIndex={-1}>{children}</main>
    </div>
    {overlays}
  </div>
}
