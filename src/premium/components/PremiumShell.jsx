import React from 'react'
import {
  ArrowDownLeft, ArrowLeftRight, Bell, CheckCircle2, ChevronDown, CircleDollarSign, FileClock,
  Command, CreditCard, LayoutDashboard, LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Settings, Sun,
  QrCode, Users, WalletCards, X,
} from 'lucide-react'
import { PREMIUM_UI_VERSION } from '../version.js'

const links = [
  { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'FINANCE', 'MANAGER'] },
  { id: 'Payments', label: 'Payment management', icon: ArrowLeftRight, roles: ['ADMIN', 'FINANCE', 'MANAGER', 'EMPLOYEE'] },
  { id: 'Advance', label: 'New advance request', icon: CreditCard, roles: ['ADMIN', 'FINANCE', 'MANAGER', 'EMPLOYEE'] },
  { id: 'MyClaims', label: 'My expense claims', icon: FileClock, roles: ['FINANCE', 'MANAGER', 'EMPLOYEE'] },
  { id: 'Approvals', label: 'Approvals', icon: CheckCircle2, roles: ['ADMIN', 'FINANCE', 'MANAGER'] },
  { id: 'History', label: 'Approval history', icon: ArrowDownLeft, roles: ['ADMIN', 'FINANCE', 'MANAGER', 'EMPLOYEE'] },
  { id: 'Settlements', label: 'Settlements', icon: CreditCard, roles: ['ADMIN', 'FINANCE', 'MANAGER'] },
  { id: 'Wallet', label: 'Employee wallet', icon: WalletCards, roles: ['ADMIN', 'FINANCE', 'MANAGER', 'EMPLOYEE'] },
  { id: 'EmployeeWallets', label: 'Employee wallets', icon: WalletCards, roles: ['MANAGER'] },
  { id: 'Employees', label: 'Employees', icon: Users, roles: ['ADMIN', 'FINANCE', 'MANAGER'] },
  { id: 'UserMaster', label: 'User Master', icon: Users, roles: ['ADMIN'] },
]
const supportLinks = [
  { id: 'Notifications', label: 'Notifications', icon: Bell, roles: ['ADMIN', 'FINANCE', 'MANAGER', 'EMPLOYEE'] },
  { id: 'Profile', label: 'My profile', icon: Users, roles: ['ADMIN', 'FINANCE', 'MANAGER', 'EMPLOYEE'] },
  { id: 'Settings', label: 'Settings', icon: Settings, roles: ['ADMIN'] },
]

export function PremiumShell({
  user, active, onNavigate, onSignOut, onSearch, search, unreadCount, pendingCount, children, onToast,
  theme, onToggleTheme,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false)
  const primaryLinks = links.filter(link => link.roles.includes(user.role))
  const secondaryLinks = supportLinks.filter(link => link.roles.includes(user.role))

  const renderLinks = items => items.map(({ id, label, icon: Icon }) => (
    <button
      type="button"
      className={`premium-nav-link ${active === id ? 'is-active' : ''}`}
      key={id}
      onClick={() => { onNavigate(id); setMobileMenuOpen(false) }}
      aria-current={active === id ? 'page' : undefined}
      aria-label={id === 'Wallet' && user.role !== 'ADMIN' ? 'My wallet' : label}
      title={id === 'Wallet' && user.role !== 'ADMIN' ? 'My wallet' : label}
    >
      <Icon size={17} strokeWidth={1.8} />
      <span>{id === 'Wallet' && user.role !== 'ADMIN' ? 'My wallet' : label}</span>
      {id === 'Approvals' && pendingCount > 0 && <span className="premium-nav-count">{pendingCount}</span>}
    </button>
  ))

  return (
    <div className={`premium-frame ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`} data-theme={theme}>
      {mobileMenuOpen && <button className="premium-scrim" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`premium-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="premium-sidebar-header">
          <a className="premium-brand" href="/premium.html" aria-label="PayFlow Premium home">
            <span className="premium-brand-mark"><CircleDollarSign size={19} /></span>
            <span>payflow<span className="brand-light"> / premium</span></span>
          </a>
          <button
            type="button"
            className="premium-icon-button premium-sidebar-toggle"
            onClick={() => {
              if (window.matchMedia('(max-width: 720px)').matches) setMobileMenuOpen(false)
              else setSidebarCollapsed(current => !current)
            }}
            aria-label={mobileMenuOpen ? 'Close navigation' : sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={mobileMenuOpen || !sidebarCollapsed}
            title={mobileMenuOpen ? 'Close navigation' : sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {mobileMenuOpen
              ? <X size={17} />
              : sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>
        <button className="premium-organization" type="button" onClick={() => onToast('Organization workspace')}>
          <span className="organization-monogram">A</span>
          <span className="organization-info"><strong>Acme Corporation</strong><small>Finance workspace</small></span>
          <ChevronDown size={15} />
        </button>
        <div className="premium-sidebar-navigation">
          <div className="premium-nav-section">
            <span className="premium-nav-caption">Workspace</span>
            <nav aria-label="Workspace">{renderLinks(primaryLinks)}</nav>
          </div>
          <div className="premium-nav-section premium-support-nav">
            <span className="premium-nav-caption">Account</span>
            <nav aria-label="Account">{renderLinks(secondaryLinks)}</nav>
          </div>
        </div>
        <div className="premium-sidebar-bottom">
          <div className="premium-sidebar-divider" aria-hidden="true" />
          <div className="premium-user-card">
            <span className="premium-user-avatar">{String(user.displayName || user.username).split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span>
            <span className="premium-user-copy"><strong>{user.displayName || user.username}</strong><small>{roleLabel(user.role)}</small></span>
            <button type="button" className="premium-icon-button signout-icon" onClick={onSignOut} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
          </div>
          <div className="premium-version">Premium UI v{PREMIUM_UI_VERSION}</div>
        </div>
      </aside>

      <main className="premium-main">
        <header className="premium-topbar">
          <button type="button" className="premium-icon-button premium-mobile-menu" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
          <label className="premium-search">
            <Search size={16} />
            <input value={search} onChange={event => onSearch(event.target.value)} placeholder="Search payments, people..." aria-label="Search payments and people" />
            <span className="search-shortcut"><Command size={11} /> K</span>
          </label>
          <div className="premium-topbar-spacer" />
          <span className="premium-secure-indicator"><i /> Secure session</span>
          <button type="button" className="premium-icon-button premium-theme-icon" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {['EMPLOYEE', 'MANAGER', 'FINANCE'].includes(user.role) && <button
            type="button"
            className={`premium-icon-button premium-qr-trigger ${active === 'QrScanner' ? 'is-current' : ''}`}
            onClick={() => { setMobileMenuOpen(false); setProfileMenuOpen(false); if (active !== 'QrScanner') onNavigate('QrScanner') }}
            aria-label="Open QR code scanner"
            title="QR code scanner"
          >
            <QrCode size={18} />
          </button>}
          <button type="button" className={`premium-icon-button premium-notification-trigger ${active === 'Notifications' ? 'is-current' : ''}`} onClick={() => { setMobileMenuOpen(false); setProfileMenuOpen(false); onNavigate('Notifications') }} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}>
            <Bell size={18} />
            {unreadCount > 0 && <span className="premium-notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
          <div className="premium-profile-menu-wrap">
            <button type="button" className="premium-topbar-user" onClick={() => setProfileMenuOpen(current => !current)} aria-expanded={profileMenuOpen} aria-label="Open profile menu">
              <span className="premium-user-avatar">{String(user.displayName || user.username).split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span><ChevronDown size={14} />
            </button>
            {profileMenuOpen && <div className="premium-profile-menu">
              <div className="profile-menu-identity"><strong>{user.displayName || user.username}</strong><small>{roleLabel(user.role)}</small></div>
              <button type="button" onClick={() => { onNavigate('Profile'); setProfileMenuOpen(false) }}><Users size={15} /> My profile</button>
              <button type="button" className="profile-menu-logout" onClick={onSignOut}><LogOut size={15} /> Sign out</button>
            </div>}
          </div>
          <button type="button" className="premium-icon-button premium-mobile-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </header>
        <div className="premium-page-content">{children}</div>
      </main>
    </div>
  )
}

export function roleLabel(role) {
  return ({ ADMIN: 'Administrator', FINANCE: 'Finance', MANAGER: 'Manager', EMPLOYEE: 'Employee' })[role] || role || 'User'
}