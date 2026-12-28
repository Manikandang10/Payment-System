import React from 'react'
import { AlertCircle, ArrowRight, Check, CircleDollarSign, LoaderCircle, LockKeyhole, Moon, ShieldCheck, Sun } from 'lucide-react'
import { validateLoginField, validateLoginForm } from '../loginValidation.js'
import { createApiClient } from './api.js'
import { PREMIUM_UI_VERSION } from './version.js'
import { PremiumShell } from './components/PremiumShell.jsx'
import { CommentDialog, ApprovalDialog, FundingDialog, ResubmitDialog } from './components/Dialogs.jsx'
import {
  AdvancePage, ApprovalsPage, DashboardPage, EmployeeWalletsPage, EmployeesPage, HistoryPage, NotificationsPage,
  MyExpenseClaimsPage, PaymentsPage, ProfilePage, SettingsPage, SettlementsPage, UserMasterPage, WalletPage,
} from './pages/PremiumPages.jsx'
import { QrScannerPage } from './pages/QrScannerPage.jsx'

const api = createApiClient()
const canUseQrScanner = role => ['EMPLOYEE', 'MANAGER', 'FINANCE'].includes(role)
const defaultScreen = role => role === 'EMPLOYEE' ? 'Payments' : 'Dashboard'
const THEME_STORAGE_KEY = 'payflow-premium-theme'

function getSavedTheme() {
  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  document.documentElement.dataset.premiumTheme = savedTheme
  return savedTheme
}

function readErrorMessage(error, fallback) {
  return error?.message || fallback
}

export default function PremiumApp() {
  const [user, setUser] = React.useState(null)
  const [authLoading, setAuthLoading] = React.useState(true)
  const [loginName, setLoginName] = React.useState('')
  const [loginPassword, setLoginPassword] = React.useState('')
  const [loginError, setLoginError] = React.useState('')
  const [loginBusy, setLoginBusy] = React.useState(false)
  const [loginFieldErrors, setLoginFieldErrors] = React.useState({})
  const [theme, setTheme] = React.useState(getSavedTheme)
  const [active, setActive] = React.useState('Dashboard')
  const [search, setSearch] = React.useState('')
  const [dashboard, setDashboard] = React.useState(null)
  const [requests, setRequests] = React.useState([])
  const [pendingApprovals, setPendingApprovals] = React.useState([])
  const [employees, setEmployees] = React.useState([])
  const [wallets, setWallets] = React.useState([])
  const [employeeWalletDirectory, setEmployeeWalletDirectory] = React.useState([])
  const [selectedEmployeeWalletId, setSelectedEmployeeWalletId] = React.useState('')
  const [settlements, setSettlements] = React.useState([])
  const [mySettlements, setMySettlements] = React.useState([])
  const [notifications, setNotifications] = React.useState([])
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [users, setUsers] = React.useState([])
  const [organizations, setOrganizations] = React.useState([])
  const [dataLoading, setDataLoading] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [decision, setDecision] = React.useState(null)
  const [resubmitRequest, setResubmitRequest] = React.useState(null)
  const [resubmitComment, setResubmitComment] = React.useState('')
  const [commentRequest, setCommentRequest] = React.useState(null)
  const [fundingOpen, setFundingOpen] = React.useState(false)
  const [toast, setToast] = React.useState('')
  const [pageError, setPageError] = React.useState('')
  const [selectedWalletId, setSelectedWalletId] = React.useState('')
  const [organization, setOrganization] = React.useState(null)
  const verificationInFlight = React.useRef(false)
  const previousScreenRef = React.useRef('Dashboard')
  const toastTimer = React.useRef(null)

  React.useEffect(() => {
    document.documentElement.dataset.premiumTheme = theme
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  const showToast = React.useCallback(message => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 3200)
  }, [])

  const markNotificationsRead = React.useCallback(async () => {
    await api.markNotificationsRead()
    const result = await api.notifications()
    setNotifications(result.notifications || [])
    setUnreadCount(result.unreadCount || 0)
  }, [])

  const refresh = React.useCallback(async (activeUser = user, quiet = false) => {
    if (!activeUser) return
    if (!quiet) setDataLoading(true)
    setPageError('')
    try {
      const tasks = [
        ['requests', api.requests()],
        ['wallets', api.wallets()],
        ['notifications', api.notifications()],
      ]
      if (activeUser.role === 'MANAGER') tasks.push(['employeeWalletDirectory', api.managedEmployeeWallets()])
      if (['EMPLOYEE', 'MANAGER', 'FINANCE'].includes(activeUser.role)) {
        tasks.push(['mySettlements', api.mySettlements()])
      }
      if (activeUser.role !== 'EMPLOYEE') {
        tasks.push(['dashboard', api.dashboard()])
        tasks.push(['employees', api.employees()])
        tasks.push(['settlements', api.settlements()])
        tasks.push(['organizations', api.organizations()])
      }
      if (['ADMIN', 'MANAGER', 'FINANCE'].includes(activeUser.role)) tasks.push(['approvals', api.pendingApprovals()])
      if (activeUser.role === 'ADMIN') tasks.push(['users', api.users()])
      const results = await Promise.all(tasks.map(async ([key, task]) => [key, await task]))
      const data = Object.fromEntries(results)
      setRequests(data.requests)
      setPendingApprovals(data.approvals || [])
      setWallets(data.wallets)
      setEmployeeWalletDirectory(data.employeeWalletDirectory || [])
      setSelectedEmployeeWalletId(current => (data.employeeWalletDirectory || []).some(wallet => String(wallet.employeeId) === String(current))
        ? current : '')
      setSelectedWalletId(current => data.wallets.some(wallet => String(wallet.employeeId) === String(current))
        ? current : String(activeUser.employeeId || data.wallets[0]?.employeeId || ''))
      setNotifications(data.notifications.notifications || [])
      setUnreadCount(data.notifications.unreadCount || 0)
      setDashboard(data.dashboard || null)
      setEmployees(data.employees || [])
      setSettlements(data.settlements || [])
      setMySettlements(data.mySettlements || [])
      setUsers(data.users || [])
      setOrganizations(data.organizations || [])
      setOrganization(data.organizations?.[0] || data.dashboard?.organization || null)
    } catch (error) {
      setPageError(readErrorMessage(error, 'Unable to refresh workspace data.'))
      if (error.status === 401) setUser(null)
      console.error('Premium UI data refresh failed:', error)
    } finally {
      if (!quiet) setDataLoading(false)
    }
  }, [user])

  React.useEffect(() => {
    let activeEffect = true
    const initialize = async () => {
      try {
        await api.loadCsrfToken()
        const session = await api.currentUser()
        if (activeEffect && session.authenticated) {
          setUser(session)
          const directScannerRoute = new URLSearchParams(window.location.search).get('screen') === 'qr-scanner'
          previousScreenRef.current = defaultScreen(session.role)
          if (directScannerRoute && canUseQrScanner(session.role)) setActive('QrScanner')
          else {
            setActive(defaultScreen(session.role))
            if (directScannerRoute) {
              const url = new URL(window.location.href)
              url.searchParams.delete('screen')
              window.history.replaceState({ premiumScreen: defaultScreen(session.role) }, '', url)
            }
          }
          await refresh(session)
        }
      } catch (error) {
        if (error.status !== 401) {
          setLoginError('Unable to connect to PayFlow. Confirm the API is running, then try again.')
          console.error('Premium UI authentication initialization failed:', error)
        }
      } finally {
        if (activeEffect) setAuthLoading(false)
      }
    }
    initialize()
    return () => { activeEffect = false }
  }, [])

  const navigate = React.useCallback(screen => {
    if (screen === 'QrScanner' && !canUseQrScanner(user?.role)) return
    if (screen === 'QrScanner' && active !== 'QrScanner') previousScreenRef.current = active
    setActive(screen)
    const url = new URL(window.location.href)
    if (screen === 'QrScanner') url.searchParams.set('screen', 'qr-scanner')
    else url.searchParams.delete('screen')
    window.history.pushState({ premiumScreen: screen }, '', url)
  }, [active, user?.role])

  const closeQrScanner = React.useCallback(() => {
    if (window.history.state?.premiumScreen === 'QrScanner') {
      window.history.back()
      return
    }
    const previousScreen = previousScreenRef.current || defaultScreen(user?.role)
    setActive(previousScreen)
    const url = new URL(window.location.href)
    url.searchParams.delete('screen')
    window.history.replaceState({ premiumScreen: previousScreen }, '', url)
  }, [user?.role])

  React.useEffect(() => {
    const onPopState = event => {
      const requestedScreen = new URLSearchParams(window.location.search).get('screen') === 'qr-scanner'
        ? 'QrScanner'
        : event.state?.premiumScreen
      if (requestedScreen === 'QrScanner' && !canUseQrScanner(user?.role)) {
        setActive(defaultScreen(user?.role))
        return
      }
      setActive(requestedScreen || defaultScreen(user?.role))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [user?.role])

  React.useEffect(() => {
    if (!user) return undefined
    const intervalId = window.setInterval(async () => {
      try {
        const response = await api.notifications()
        setNotifications(response.notifications || [])
        setUnreadCount(response.unreadCount || 0)
      } catch (error) {
        console.error('Premium notifications refresh failed:', error)
      }
    }, 15000)
    return () => window.clearInterval(intervalId)
  }, [user?.username])

  React.useEffect(() => {
    if (active !== 'Notifications' || !user || unreadCount === 0) return
    markNotificationsRead()
      .catch(error => showToast(readErrorMessage(error, 'Unable to mark notifications read.')))
  }, [active, user?.username, unreadCount, showToast, markNotificationsRead])

  const openNotification = notification => {
    setSearch(String(notification.requestId || ''))
    const isCurrentApprover = notification.status === 'PENDING'
      && (user.role === 'ADMIN' || notification.approvalLevel === user.role)
    setActive(isCurrentApprover ? 'Approvals' : 'Payments')
  }

  const handleLogin = async event => {
    event.preventDefault()
    if (loginBusy) return
    const errors = validateLoginForm(loginName, loginPassword)
    setLoginFieldErrors(errors)
    if (errors.username || errors.password) return
    setLoginBusy(true)
    setLoginError('')
    try {
      const signedIn = await api.login(loginName.trim(), loginPassword)
      setUser(signedIn)
      const directScannerRoute = new URLSearchParams(window.location.search).get('screen') === 'qr-scanner'
      const initialScreen = directScannerRoute && canUseQrScanner(signedIn.role)
        ? 'QrScanner'
        : defaultScreen(signedIn.role)
      previousScreenRef.current = defaultScreen(signedIn.role)
      setActive(initialScreen)
      if (directScannerRoute && !canUseQrScanner(signedIn.role)) {
        const url = new URL(window.location.href)
        url.searchParams.delete('screen')
        window.history.replaceState({ premiumScreen: initialScreen }, '', url)
      }
      setLoginPassword('')
      await api.loadCsrfToken()
      await refresh(signedIn)
    } catch (error) {
      setLoginError(readErrorMessage(error, 'Sign-in failed. Check your credentials and try again.'))
    } finally {
      setLoginBusy(false)
    }
  }

  const signOut = async () => {
    try {
      await api.logout()
      setUser(null)
      setRequests([])
      setWallets([])
      setEmployeeWalletDirectory([])
      setMySettlements([])
      setNotifications([])
      setUnreadCount(0)
      window.location.replace('/premium.html')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to sign out.'))
    }
  }

  const createRequest = async payload => {
    setBusy(true)
    try {
      await api.createRequest(payload)
      await refresh(user)
      setActive('Payments')
      showToast('Advance request submitted for approval')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to create request.'))
    } finally { setBusy(false) }
  }

  const confirmDecision = async () => {
    if (!decision) return
    if (decision.action === 'reject' && !decision.comment.trim()) {
      showToast('A rejection comment is required')
      return
    }
    setBusy(true)
    try {
      await api.decide(decision.request.id, decision.action, decision.comment.trim() || null)
      setDecision(null)
      await refresh(user)
      showToast(decision.action === 'approve' ? 'Request approved successfully' : 'Request returned to the employee')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to submit the decision.'))
    } finally { setBusy(false) }
  }

  const submitResubmission = async () => {
    if (!resubmitRequest || !resubmitComment.trim()) return
    setBusy(true)
    try {
      await api.resubmit(resubmitRequest.id, resubmitComment.trim())
      setResubmitRequest(null)
      setResubmitComment('')
      await refresh(user)
      showToast('Request resubmitted to the Manager')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to resubmit request.'))
    } finally { setBusy(false) }
  }

  const createUser = async payload => {
    await api.createUser(payload)
    setUsers(await api.users())
    showToast('Workspace user created')
  }

  const updateUser = async (id, payload) => {
    await api.updateUser(id, payload)
    setUsers(await api.users())
    showToast('Workspace user updated')
  }

  const createEmployee = async payload => {
    await api.createEmployee(payload)
    const freshEmployees = await api.employees()
    setEmployees(freshEmployees)
    await refresh(user, true)
    showToast('Employee profile created')
  }

  const createSettlement = async payload => {
    setBusy(true)
    try {
      await api.createSettlement(payload)
      await refresh(user)
      showToast('Settlement submitted for verification')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to submit settlement.'))
    } finally { setBusy(false) }
  }

  const createMySettlement = async payload => {
    setBusy(true)
    try {
      await api.createMySettlement(payload)
      await refresh(user)
      showToast('Expense claim submitted for verification')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to submit expense claim.'))
      throw error
    } finally { setBusy(false) }
  }

  const uploadSettlementDocument = async (settlementId, file) => {
    setBusy(true)
    try {
      await api.uploadSettlementDocument(settlementId, file)
      await refresh(user)
      showToast('Settlement document uploaded')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to upload settlement document.'))
      throw error
    } finally { setBusy(false) }
  }

  const submitFunding = async payload => {
    setBusy(true)
    try {
      await api.fundWallet(payload)
      setFundingOpen(false)
      await refresh(user)
      showToast('Wallet funding submitted')
    } catch (error) {
      showToast(readErrorMessage(error, 'Unable to submit funding.'))
    } finally { setBusy(false) }
  }

  const verifySettlement = async settlementId => {
    if (verificationInFlight.current) return
    verificationInFlight.current = true
    setBusy(true)
    try {
      const verified = await api.verifySettlement(settlementId)
      if (String(verified?.status).toUpperCase() !== 'VERIFIED') {
        throw new Error('The server did not confirm that this settlement was verified.')
      }
      setSettlements(current => current.map(settlement => String(settlement.id) === String(settlementId)
        ? { ...settlement, status: verified.status }
        : settlement))
      await refresh(user, true)
      showToast('Settlement verified and wallet updated')
      return verified
    } finally {
      verificationInFlight.current = false
      setBusy(false)
    }
  }

  if (authLoading) return <main className="premium-auth-loading"><span className="premium-loader"><LoaderCircle size={22} /></span><span>Securing your finance workspace…</span></main>
  if (!user) return (
    <main className="premium-login">
      <section className="premium-login-story">
        <a className="premium-brand login-brand" href="/premium.html"><span className="premium-brand-mark"><CircleDollarSign size={19} /></span><span>payflow<span className="brand-light"> / premium</span></span></a>
        <div className="login-story-message"><span className="premium-eyebrow"><ShieldCheck size={14} /> CORPORATE FINANCE, REFINED</span><h1>Clarity for every financial decision.</h1><p>One secure workspace for company funds, employee advances, and accountable approvals.</p></div>
        <div className="login-story-footer"><LockKeyhole size={15} /> Enterprise-grade access · Acme Corporation</div>
        <div className="login-orbit orbit-one" /><div className="login-orbit orbit-two" />
      </section>
      <section className="premium-login-panel">
        <form className="premium-login-form" onSubmit={handleLogin} noValidate>
          <div className="login-mini-brand"><span className="premium-brand-mark"><CircleDollarSign size={19} /></span><b>payflow / premium</b></div>
          <span className="premium-eyebrow">WELCOME BACK</span><h2>Sign in to your workspace</h2><p className="login-intro">Use your company account to continue securely.</p>
          {loginError && <div className="premium-login-error" role="alert"><AlertCircle size={16} />{loginError}</div>}
          <label className="premium-field"><span>Work email</span><input type="text" inputMode="email" autoComplete="username" value={loginName} onChange={event => { const value = event.target.value; setLoginName(value); setLoginFieldErrors(current => current.username && !validateLoginField('username', value) ? { ...current, username: '' } : current) }} onBlur={() => setLoginFieldErrors(current => ({ ...current, username: validateLoginField('username', loginName) }))} aria-invalid={Boolean(loginFieldErrors.username)} aria-describedby={loginFieldErrors.username ? 'premium-login-username-error' : undefined} placeholder="you@company.com" />{loginFieldErrors.username && <small className="premium-login-field-error" id="premium-login-username-error" role="alert">{loginFieldErrors.username}</small>}</label>
          <label className="premium-field"><span>Password</span><input type="password" autoComplete="current-password" value={loginPassword} onChange={event => { const value = event.target.value; setLoginPassword(value); setLoginFieldErrors(current => current.password && !validateLoginField('password', value) ? { ...current, password: '' } : current) }} onBlur={() => setLoginFieldErrors(current => ({ ...current, password: validateLoginField('password', loginPassword) }))} aria-invalid={Boolean(loginFieldErrors.password)} aria-describedby={loginFieldErrors.password ? 'premium-login-password-error' : undefined} placeholder="Enter your password" />{loginFieldErrors.password && <small className="premium-login-field-error" id="premium-login-password-error" role="alert">{loginFieldErrors.password}</small>}</label>
          <button type="submit" className="premium-button button-primary login-submit" disabled={loginBusy}>{loginBusy ? 'Signing in…' : 'Sign in'}{!loginBusy && <ArrowRight size={16} />}</button>
          <p className="login-contact">Need access? Contact your workspace administrator.</p>
          <div className="login-protection"><ShieldCheck size={15} /> Your session is protected and encrypted.</div>
        </form>
        <footer className="premium-login-footer"><a href="/">Classic UI</a><span>Premium UI v{PREMIUM_UI_VERSION}</span><button type="button" className="premium-theme-toggle" onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}<span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span></button></footer>
      </section>
    </main>
  )

  const rolesWithDashboard = user.role !== 'EMPLOYEE'
  const content = (() => {
    if (active === 'Dashboard' && rolesWithDashboard) return <DashboardPage user={user} dashboard={dashboard} requests={requests} loading={dataLoading} onNavigate={setActive} onComments={setCommentRequest} onApprove={request => setDecision({ request, action: 'approve', comment: '' })} onReject={request => setDecision({ request, action: 'reject', comment: '' })} onFund={() => setFundingOpen(true)} />
    if (active === 'Payments') return <PaymentsPage requests={requests} search={search} onSearch={setSearch} onNavigate={setActive} onComments={setCommentRequest} onResubmit={request => { setResubmitRequest(request); setResubmitComment('') }} />
    if (active === 'Advance') return <AdvancePage user={user} employees={employees} busy={busy} onSubmit={createRequest} onCancel={() => setActive('Payments')} />
    if (active === 'MyClaims' && ['EMPLOYEE', 'MANAGER', 'FINANCE'].includes(user.role)) return <MyExpenseClaimsPage user={user} requests={requests} settlements={mySettlements} onCreate={createMySettlement} onUploadDocument={uploadSettlementDocument} busy={busy} />
    if (active === 'Approvals' && ['ADMIN', 'MANAGER', 'FINANCE'].includes(user.role)) return <ApprovalsPage requests={pendingApprovals} search={search} onSearch={setSearch} onComments={setCommentRequest} onApprove={request => setDecision({ request, action: 'approve', comment: '' })} onReject={request => setDecision({ request, action: 'reject', comment: '' })} />
    if (active === 'History') return <HistoryPage requests={requests} search={search} onSearch={setSearch} onComments={setCommentRequest} />
    if (active === 'Wallet') return <WalletPage wallets={wallets} selectedWalletId={selectedWalletId} onSelectWallet={setSelectedWalletId} user={user} />
    if (active === 'EmployeeWallets' && user.role === 'MANAGER') return <EmployeeWalletsPage wallets={employeeWalletDirectory} selectedEmployeeId={selectedEmployeeWalletId} onSelectEmployee={setSelectedEmployeeWalletId} />
    if (active === 'Notifications') return <NotificationsPage notifications={notifications} unreadCount={unreadCount} onOpen={openNotification} onMarkAllRead={() => markNotificationsRead().catch(error => showToast(readErrorMessage(error, 'Unable to mark notifications read.')))} />
    if (active === 'Profile') return <ProfilePage user={user} />
    if (active === 'Settings' && user.role === 'ADMIN') return <SettingsPage user={user} users={users} employees={employees} organization={organization} onCreateUser={createUser} onCreateEmployee={createEmployee} />
    if (active === 'Settlements' && ['ADMIN', 'MANAGER', 'FINANCE'].includes(user.role)) return <SettlementsPage settlements={settlements} requests={requests} onCreate={createSettlement} onVerify={verifySettlement} onUploadDocument={uploadSettlementDocument} canVerify={['ADMIN', 'FINANCE'].includes(user.role)} canAddDocuments={['ADMIN', 'MANAGER', 'FINANCE'].includes(user.role)} busy={busy} />
    if (active === 'Employees' && ['ADMIN', 'MANAGER', 'FINANCE'].includes(user.role)) return <EmployeesPage employees={employees} canCreate={['ADMIN', 'FINANCE'].includes(user.role)} onCreate={createEmployee} />
    if (active === 'UserMaster' && user.role === 'ADMIN') return <UserMasterPage users={users} employees={employees} onCreate={createUser} onUpdate={updateUser} />
    if (active === 'QrScanner' && canUseQrScanner(user.role)) return <QrScannerPage onResolveQr={api.resolveQr} onClose={closeQrScanner} />
    return <PaymentsPage requests={requests} search={search} onSearch={setSearch} onNavigate={setActive} onComments={setCommentRequest} onResubmit={request => { setResubmitRequest(request); setResubmitComment('') }} />
  })()

  return (
    <>
      <PremiumShell user={user} active={active} onNavigate={navigate} onSignOut={signOut} onSearch={setSearch} search={search} unreadCount={unreadCount} pendingCount={pendingApprovals.length} onToast={showToast} theme={theme} onToggleTheme={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}>
        {pageError && <div className="premium-page-error" role="alert"><AlertCircle size={16} /><span>{pageError}</span><button type="button" onClick={() => refresh(user)}>Retry</button></div>}
        {content}
        <footer className="premium-app-footer"><span>© {new Date().getFullYear()} Acme Corporation</span><span>Premium UI v{PREMIUM_UI_VERSION} · Secure finance operations</span></footer>
      </PremiumShell>
      <ApprovalDialog decision={decision} onChange={comment => setDecision(current => ({ ...current, comment }))} onClose={() => !busy && setDecision(null)} onConfirm={confirmDecision} busy={busy} />
      <ResubmitDialog request={resubmitRequest} comment={resubmitComment} onComment={setResubmitComment} onClose={() => !busy && setResubmitRequest(null)} onSubmit={submitResubmission} busy={busy} />
      <CommentDialog request={commentRequest} onClose={() => setCommentRequest(null)} />
      {fundingOpen && <FundingDialog onClose={() => !busy && setFundingOpen(false)} onSubmit={submitFunding} busy={busy} />}
      {toast && <div className="premium-toast" role="status"><Check size={16} />{toast}</div>}
    </>
  )
}