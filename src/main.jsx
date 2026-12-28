import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard, WalletCards, ArrowLeftRight, ClipboardCheck,
  ReceiptText, Users, Building2, Settings, HelpCircle, Search,
  Bell, ChevronDown, Plus, ArrowUpRight, ArrowDownLeft, MoreHorizontal,
  Check, X, Clock3, TrendingUp, Download, SlidersHorizontal, MessageSquareText,
  IndianRupee, CreditCard, Menu, CircleDollarSign, Moon, Sun,
  Eye, EyeOff, LogOut, ShieldCheck, ArrowRight, Sparkles
} from 'lucide-react'
import { validateLoginField, validateLoginForm } from './loginValidation.js'
import './styles.css'

const navPrimary = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Wallet', icon: WalletCards },
  { label: 'Payment requests', icon: ArrowLeftRight },
  { label: 'Approvals', icon: ClipboardCheck },
  { label: 'Settlements', icon: ReceiptText },
]

const navManage = [
  { label: 'Employees', icon: Users },
  { label: 'Organization', icon: Building2 },
  { label: 'Settings', icon: Settings },
  { label: 'Users', icon: ShieldCheck },
]

const rolePages = {
  ADMIN: ['Overview', 'Wallet', 'Payment requests', 'Approvals', 'Settlements', 'Employees', 'Organization', 'Settings', 'Users'],
  FINANCE: ['Overview', 'Wallet', 'Payment requests', 'Approvals', 'Settlements', 'Employees'],
  MANAGER: ['Overview', 'Wallet', 'Payment requests', 'Approvals', 'Settlements', 'Employees'],
  EMPLOYEE: ['Wallet', 'Payment requests'],
}

const roleLabels = {
  ADMIN: 'Administrator',
  FINANCE: 'Finance',
  MANAGER: 'Manager',
  EMPLOYEE: 'Employee',
}

function approvalStatusForViewer(request, currentUser) {
  if (request.approvalStatus === 'WAITING_FOR_APPROVAL'
    && request.approvalStage === currentUser?.role) {
    return null
  }
  return request.approvalStatusLabel
    || `Waiting for Approval · ${request.approvalStage || 'Manager'}`
}

function statusColorClass(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized.startsWith('approved')) return 'status-approved'
  if (normalized.startsWith('rejected') || normalized.startsWith('returned to employee')) return 'status-rejected'
  if (normalized.includes('pending') || normalized.includes('waiting for approval')) return 'status-pending'
  return ''
}

const approvals = [
  { id: 'APR-2841', name: 'Arjun Mehta', initials: 'AM', role: 'Sales · Mumbai', amount: '₹24,500', purpose: 'Client visit — Bengaluru', date: 'Today, 10:42 AM', status: 'Manager' },
  { id: 'APR-2838', name: 'Neha Kapoor', initials: 'NK', role: 'Marketing · Delhi', amount: '₹68,000', purpose: 'Annual sales conference', date: 'Today, 9:18 AM', status: 'HOD' },
  { id: 'APR-2829', name: 'Rohan Shah', initials: 'RS', role: 'Engineering · Pune', amount: '₹18,750', purpose: 'Hardware equipment purchase', date: 'Yesterday, 4:35 PM', status: 'Manager' },
]

const transactions = [
  { title: 'Advance paid to Arjun Mehta', meta: 'APR-2841 · 26 Nov, 11:32 AM', amount: '-₹24,500', type: 'out', icon: ArrowUpRight },
  { title: 'Wallet funded', meta: 'HDFC Bank · 26 Nov, 09:15 AM', amount: '+₹500,000', type: 'in', icon: ArrowDownLeft },
  { title: 'Expense settlement — Neha K.', meta: 'APR-2792 · 25 Nov, 05:48 PM', amount: '-₹3,240', type: 'out', icon: ArrowUpRight },
]

async function readApiResponse(response, fallbackMessage) {
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(body.message || body.error || `${fallbackMessage} (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }
  return body
}

const moduleCopy = {
  Wallet: { eyebrow: 'Employee funds', title: 'Wallet', description: 'View an employee wallet balance and approved advance history' },
  'Payment requests': { eyebrow: 'Advance management', title: 'Payment requests', description: 'Track employee advances from submission to payout' },
  Approvals: { eyebrow: 'Approval queue', title: 'Approvals', description: 'Review and process requests assigned to you' },
  Settlements: { eyebrow: 'Expense reconciliation', title: 'Settlements', description: 'Review submitted expenses and unused advances' },
  Employees: { eyebrow: 'People management', title: 'Employees', description: 'Manage employee profiles, departments and bank accounts' },
  Organization: { eyebrow: 'Workspace', title: 'Organization', description: 'Configure organization details and payment defaults' },
  Settings: { eyebrow: 'Administration', title: 'Settings', description: 'Manage approval policies, roles and integrations' },
  Users: { eyebrow: 'Access control', title: 'Users', description: 'Create user accounts and assign role-based access' },
}

function ModuleView({ active, query, requestStatus, setRequestStatus, setModal, apiConnected, apiRequests, apiPaymentRequests, apiEmployees, apiEmployeeWallets, selectedWalletEmployeeId, setSelectedWalletEmployeeId, apiUsers, dashboardData, currentUser, setSelected, setCommentHistory, setResubmitTarget, csrfToken, refreshData, showToast }) {
  const copy = moduleCopy[active]
  const sourceRequests = apiConnected ? apiRequests : approvals.map(item => ({
    id: item.id,
    employeeName: item.name,
    department: item.role,
    purpose: item.purpose,
    amount: item.amount,
    approvalStage: item.status,
  }))
  const filteredApprovals = sourceRequests.filter((item) =>
    `${item.employeeName} ${item.purpose} ${item.id}`.toLowerCase().includes(query.toLowerCase())
  )

  if (active === 'Users') {
    return (
      <section className="panel module-panel">
        <div className="module-banner">
          <div><p>{copy.eyebrow}</p><h2>{copy.description}</h2></div>
          <button className="primary-button" onClick={() => setModal('user')}><Plus size={16} /> Add user</button>
        </div>
        <div className="data-table">
          {apiUsers.map(user => (
            <div className="data-row" key={user.id}>
              <div className="employee-avatar">{user.displayName.split(' ').map(word => word[0]).join('').slice(0, 2)}</div>
              <div className="data-primary"><strong>{user.displayName}</strong><span>{user.username}</span></div>
              <span className="data-secondary">{roleLabels[user.role] || user.role}</span>
              <span className="data-secondary">{user.employeeName || 'Workspace-wide access'}</span>
              <span className="stage-pill">{user.role}</span>
            </div>
          ))}
          {apiUsers.length === 0 && <p className="form-hint">No user accounts found.</p>}
        </div>
      </section>
    )
  }

  if (active === 'Approvals') {
    return (
      <section className="panel module-panel">
        <div className="module-banner">
          <div><p>{copy.eyebrow}</p><h2>{copy.description}</h2></div>
          <div className="module-banner-actions">
            <button className="secondary-button"><SlidersHorizontal size={15} /> Filter</button>
            <button className="primary-button">Review all</button>
          </div>
        </div>
        <div className="request-table module-table">
          <div className="table-head">
            <span>Employee</span><span>Purpose</span><span>Amount</span><span>Submitted</span><span>Stage</span><span />
          </div>
          {filteredApprovals.map((request) => (
            <div className="table-row" key={request.id}>
              <div className="employee-cell"><div className="employee-avatar">{String(request.employeeName).split(' ').map(word => word[0]).join('').slice(0, 2)}</div><div><strong>{request.employeeName}</strong><span>{request.department}</span></div></div>
              <div className="purpose-cell"><strong>{request.purpose}</strong><span>{request.id}</span></div>
              <strong className="amount-cell">{typeof request.amount === 'number' ? `₹${request.amount.toLocaleString('en-IN')}` : request.amount}</strong>
              <span className="date-cell">{request.submittedAt ? new Date(request.submittedAt).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Today'}</span>
              {approvalStatusForViewer(request, currentUser) && <span className={`stage-pill ${statusColorClass(approvalStatusForViewer(request, currentUser))}`}>{approvalStatusForViewer(request, currentUser)}</span>}
              <div className="row-actions">
                <button className="comment-icon-button" aria-label={`View all comments for ${request.id}`} title="View all approval comments" onClick={() => setCommentHistory({ requestId: request.id, comments: request.approvalComments || [] })}><MessageSquareText size={14} /></button>
                <button className="reject-button" aria-label={`Reject ${request.id}`} onClick={() => setSelected({request:{...request,name:request.employeeName,amount:typeof request.amount === 'number' ? `₹${request.amount.toLocaleString('en-IN')}` : request.amount}, action:'Returned', comment:''})}><X size={16} /></button>
                <button className="approve-button" aria-label={`Approve ${request.id}`} onClick={() => setSelected({request:{...request,name:request.employeeName,amount:typeof request.amount === 'number' ? `₹${request.amount.toLocaleString('en-IN')}` : request.amount}, action:'Approved', comment:''})}><Check size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (active === 'Wallet') {
    const wallet = apiEmployeeWallets.find(item => item.employeeId === selectedWalletEmployeeId)
      || apiEmployeeWallets[0]
    const walletTransactions = wallet?.transactions || []
    const formatCurrency = amount => `₹${Number(amount || 0).toLocaleString('en-IN')}`
    return (
      <>
        <section className="metrics wallet-metrics">
          <article className="metric-card">
            <div className="metric-top"><div className="metric-icon wallet"><WalletCards size={19} /></div></div>
            <p>{wallet ? `${wallet.employeeName}'s available balance` : 'Available balance'}</p>
            <h2>{wallet ? `₹${Number(wallet.balance).toLocaleString('en-IN')}` : '—'}</h2>
            <div className="metric-foot"><span>Credited after final approval</span><span className="healthy"><i />Employee wallet</span></div>
          </article>
          <article className="metric-card">
            <div className="metric-top"><div className="metric-icon approvals"><ArrowDownLeft size={19} /></div></div>
            <p>Pending claims</p>
            <h2>{wallet ? `₹${Number(wallet.pendingClaimsAmount).toLocaleString('en-IN')}` : '—'}</h2>
            <div className="metric-foot">
              <span>{wallet?.pendingClaimsCount || 0} claim{wallet?.pendingClaimsCount === 1 ? '' : 's'} awaiting final approval</span>
              <span>Not yet credited</span>
            </div>
          </article>
          <article className="metric-card">
            <div className="metric-top"><div className="metric-icon payout"><ArrowDownLeft size={19} /></div></div>
            <p>Total amount received</p>
            <h2>{wallet ? formatCurrency(wallet.totalAmountReceived) : '—'}</h2>
            <div className="metric-foot"><span>All-time wallet credits</span></div>
          </article>
          <article className="metric-card">
            <div className="metric-top"><div className="metric-icon settlement"><ArrowUpRight size={19} /></div></div>
            <p>Total amount spent</p>
            <h2>{wallet ? formatCurrency(wallet.totalAmountSpent) : '—'}</h2>
            <div className="metric-foot"><span>All-time verified settlements</span></div>
          </article>
        </section>
        <section className="panel module-panel">
          <div className="module-banner">
            <div><p>{copy.eyebrow}</p><h2>{wallet ? `${wallet.employeeName} · ${wallet.employeeCode}` : 'Employee wallet'}</h2></div>
            {apiEmployeeWallets.length > 1 && (
              <select className="status-select" aria-label="Select employee wallet" value={wallet?.employeeId || ''} onChange={event => setSelectedWalletEmployeeId(event.target.value)}>
                {apiEmployeeWallets.map(item => <option key={item.employeeId} value={item.employeeId}>{item.employeeName} · {item.employeeCode}</option>)}
              </select>
            )}
          </div>
          {!apiConnected ? <p className="form-hint">Wallet data is unavailable while the API is disconnected.</p>
            : !wallet ? <p className="form-hint">No employee wallet is available.</p>
              : walletTransactions.length === 0 ? <p className="form-hint">No wallet transactions yet.</p>
                : <div className="activity-list ledger-list">{walletTransactions.map(tx => (
                  <div className="activity" key={tx.id}>
                    <div className={`activity-icon ${tx.type === 'DEBIT' ? 'out' : 'in'}`}>{tx.type === 'DEBIT' ? <ArrowUpRight size={17} /> : <ArrowDownLeft size={17} />}</div>
                    <div className="activity-copy"><strong>{tx.description}</strong><span>{tx.requestId} · {new Date(tx.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
                    <b className={tx.type === 'DEBIT' ? 'out' : 'in'}>{tx.type === 'DEBIT' ? '−' : '+'}{formatCurrency(tx.amount)}</b>
                  </div>
                ))}</div>}
        </section>
      </>
    )
  }

  const rows = active === 'Payment requests'
    ? apiPaymentRequests
        .filter(request => `${request.employeeName} ${request.purpose} ${request.id}`.toLowerCase().includes(query.toLowerCase()))
        .filter(request => requestStatus === 'All requests' ||
          (requestStatus === 'Pending' && ['SUBMITTED', 'APPROVED', 'RETURNED_TO_EMPLOYEE', 'FUNDS_RESERVED', 'PAYOUT_INITIATED'].includes(request.status)) ||
          (requestStatus === 'Approved' && request.status === 'APPROVED') ||
          (requestStatus === 'Completed' && ['PAYMENT_COMPLETED', 'SETTLED'].includes(request.status)))
        .map(request => [
          request.employeeName,
          request.id,
          `₹${Number(request.amount).toLocaleString('en-IN')}`,
          request.purpose,
          approvalStatusForViewer(request, currentUser),
          request.status === 'RETURNED_TO_EMPLOYEE' && currentUser.role === 'EMPLOYEE',
          request.id,
          request.approvalComments || [],
        ])
    : active === 'Settlements'
    ? [
        ['Neha Kapoor', 'APR-2792', '₹10,000', '₹8,240', 'Verified'],
        ['Aman Verma', 'APR-2764', '₹15,000', '₹12,680', 'In review'],
        ['Sara Khan', 'APR-2751', '₹8,500', '₹7,900', 'Due soon'],
      ]
    : active === 'Employees'
      ? [
          ['Arjun Mehta', 'EMP-1042', 'Sales · Mumbai', 'Verified'],
          ['Neha Kapoor', 'EMP-1089', 'Marketing · Delhi', 'Verified'],
          ['Rohan Shah', 'EMP-1124', 'Engineering · Pune', 'Pending'],
        ]
      : [
          ['Arjun Mehta', 'APR-2841', '₹24,500', 'Awaiting approval'],
          ['Neha Kapoor', 'APR-2838', '₹68,000', 'HOD review'],
          ['Rohan Shah', 'APR-2829', '₹18,750', 'Manager review'],
        ]

  return (
    <section className="panel module-panel">
      <div className="module-banner">
        <div><p>{copy.eyebrow}</p><h2>{copy.description}</h2></div>
        <div className="module-banner-actions">
          <select className="status-select" value={requestStatus} onChange={(event) => setRequestStatus(event.target.value)}>
            <option>All requests</option><option>Pending</option><option>Approved</option><option>Completed</option>
          </select>
          <button className="primary-button" onClick={() => setModal(active === 'Organization' || active === 'Settings' ? 'settings' : 'advance')}><Plus size={16} /> {active === 'Employees' ? 'Add employee' : active === 'Settings' ? 'Add policy' : active === 'Organization' ? 'Edit details' : 'New advance'}</button>
        </div>
      </div>
      <div className="data-table">
        {rows.map((row, index) => (
          <div className={`data-row ${active === 'Payment requests' ? 'payment-request-row' : ''}`} key={index}>
            <div className="employee-avatar">{row[0].split(' ').map(word => word[0]).join('').slice(0, 2)}</div>
            <div className="data-primary"><strong>{row[0]}</strong><span>{row[1]}</span></div>
            <span className="data-secondary">{row[2]}</span>
            <span className="data-secondary">{row[3]}</span>
            {active === 'Payment requests' ? (
              <div className="payment-request-actions">
                {row[4] && <span className={`stage-pill payment-request-status ${statusColorClass(row[4])}`}>{row[4]}</span>}
                <div className="approval-comment-icons">
                          <button
                            className="comment-icon-button"
                            title="View all approval comments"
                            aria-label={`View all approval comments for ${row[1]}`}
                            onClick={() => setCommentHistory({ requestId: row[1], comments: row[7] })}
                          ><MessageSquareText size={14} /></button>
                </div>
                {row[5] && <button className="secondary-button resubmit-button" onClick={() => setResubmitTarget({
                  id: row[6],
                  name: row[0],
                  amount: row[2],
                  purpose: row[3],
                })}>Resubmit</button>}
              </div>
            ) : row[4] ? <span className={`stage-pill ${statusColorClass(row[4])}`}>{row[4]}</span> : <button className="more-button"><MoreHorizontal size={18} /></button>}
          </div>
        ))}
      </div>
    </section>
  )
}

function LoginScreen({ onSubmit, username, setUsername, password, setPassword, error, submitting, designVersion, toggleDesignVersion }) {
  const [showPassword, setShowPassword] = useState(false)
  const [showAccessInfo, setShowAccessInfo] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  const handleSubmit = event => {
    const errors = validateLoginForm(username, password)
    setFieldErrors(errors)
    if (errors.username || errors.password) {
      event.preventDefault()
      return
    }
    onSubmit(event)
  }

  const updateField = (field, value, setter) => {
    setter(value)
    setFieldErrors(current => current[field] && !validateLoginField(field, value)
      ? { ...current, [field]: '' }
      : current)
  }

  return (
    <main className={`login-page ${designVersion === 'premium' ? 'premium-design' : ''}`}>
      <button type="button" className="design-switch login-design-switch" aria-label={`Switch to ${designVersion === 'premium' ? 'classic' : 'premium'} design`} title={`Switch to ${designVersion === 'premium' ? 'classic' : 'premium'} design`} onClick={toggleDesignVersion}>
        <Sparkles size={15} />
        <span>Switch to {designVersion === 'premium' ? 'classic' : 'premium'} design</span>
      </button>
      <section className="login-story">
        <div className="login-brand">
          <div className="brand-mark"><CircleDollarSign size={21} strokeWidth={2.2} /></div>
          <span>PayFlow</span>
        </div>
        <div className="login-story-copy">
          <span className="login-overline"><ShieldCheck size={15} /> FINANCE, IN GOOD HANDS</span>
          <h1>Payments that keep your business moving.</h1>
          <p>One clear workspace for company funds, employee advances, and approvals.</p>
        </div>
        <div className="login-story-footer"><span className="login-story-dot" /> Secure access to your finance workspace</div>
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-mobile-brand">
            <div className="brand-mark"><CircleDollarSign size={21} strokeWidth={2.2} /></div>
            <span>PayFlow</span>
          </div>
          <p className="login-eyebrow">WELCOME BACK</p>
          <h2>Sign in to PayFlow</h2>
          <p className="login-subtitle">Enter your work account details to continue.</p>

          {error && <div className="login-error" role="alert">{error}</div>}

          <label className="login-field">
            Work email
            <input
              type="text"
              inputMode="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={username}
              onChange={event => updateField('username', event.target.value, setUsername)}
              onBlur={() => setFieldErrors(current => ({ ...current, username: validateLoginField('username', username) }))}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={fieldErrors.username ? 'login-username-error' : undefined}
            />
            {fieldErrors.username && <span className="login-field-error" id="login-username-error" role="alert">{fieldErrors.username}</span>}
          </label>
          <label className="login-field">
            Password
            <span className="login-password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={event => updateField('password', event.target.value, setPassword)}
                onBlur={() => setFieldErrors(current => ({ ...current, password: validateLoginField('password', password) }))}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              />
              <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(current => !current)}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
            {fieldErrors.password && <span className="login-field-error" id="login-password-error" role="alert">{fieldErrors.password}</span>}
          </label>
          <button className="login-submit" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
            {!submitting && <ArrowRight size={16} />}
          </button>
          <div className="login-demo">
            <span>Need an account or password reset? Contact your workspace administrator.</span>
            <button type="button" className="text-button" onClick={() => setShowAccessInfo(true)}>View available roles</button>
          </div>
          <p className="login-security"><ShieldCheck size={14} /> Your workspace is protected with secure sign-in.</p>
        </form>
      </section>
      {showAccessInfo && (
        <div className="modal-backdrop" onClick={() => setShowAccessInfo(false)}>
          <section className="modal access-info-modal" role="dialog" aria-modal="true" aria-labelledby="access-info-title" onClick={event => event.stopPropagation()}>
            <button type="button" className="more-button" aria-label="Close role information" onClick={() => setShowAccessInfo(false)}><X size={18} /></button>
            <h3 id="access-info-title">Available access roles</h3>
            <p>Each account only sees features permitted by its assigned role.</p>
            <div className="access-role-list">
              <p><strong>Administrator</strong><span>Manage users, organization settings, wallet, requests and approvals.</span></p>
              <p><strong>Finance</strong><span>View wallet and finance data, manage employees and settlements.</span></p>
              <p><strong>Manager</strong><span>Review requests and approvals, access settlements and employee wallets.</span></p>
              <p><strong>Employee</strong><span>Submit requests and view your own employee wallet.</span></p>
            </div>
            {import.meta.env.DEV ? (
              <div className="demo-credentials">
              <strong>Demo accounts for local testing</strong>
              <p><b>Administrator</b><span>Username: <code>riya@acme.com</code></span><span>Password: <code>Payflow@2026</code></span></p>
              <p><b>Finance</b><span>Username: <code>finance@acme.com</code></span><span>Password: <code>Finance@2026</code></span></p>
              <p><b>Manager</b><span>Username: <code>manager@acme.com</code></span><span>Password: <code>Manager@2026</code></span></p>
              <p><b>Employee</b><span>Username: <code>employee@acme.com</code></span><span>Password: <code>Employee@2026</code></span></p>
              </div>
            ) : (
              <p className="form-hint">Ask your workspace administrator to create your account or reset your password. Passwords are securely stored and cannot be viewed.</p>
            )}
            <div className="modal-actions">
              <button type="button" className="primary-button" onClick={() => setShowAccessInfo(false)}>Close</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('payflow-theme') === 'dark' ? 'dark' : 'light')
  const [designVersion, setDesignVersion] = useState(() => localStorage.getItem('payflow-design-version') === 'classic' ? 'classic' : 'premium')
  const [currentUser, setCurrentUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [csrfToken, setCsrfToken] = useState('')
  const [loginUsername, setLoginUsername] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginSubmitting, setLoginSubmitting] = useState(false)
  const [active, setActive] = useState('Overview')
  const [period, setPeriod] = useState('This month')
  const [selected, setSelected] = useState(null)
  const [commentHistory, setCommentHistory] = useState(null)
  const [resubmitTarget, setResubmitTarget] = useState(null)
  const [resubmitComment, setResubmitComment] = useState('')
  const [resubmitting, setResubmitting] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState('')
  const [requestStatus, setRequestStatus] = useState('All requests')
  const [dashboardData, setDashboardData] = useState(null)
  const [apiEmployees, setApiEmployees] = useState([])
  const [apiEmployeeWallets, setApiEmployeeWallets] = useState([])
  const [selectedWalletEmployeeId, setSelectedWalletEmployeeId] = useState('')
  const [apiRequests, setApiRequests] = useState([])
  const [apiPaymentRequests, setApiPaymentRequests] = useState([])
  const [apiUsers, setApiUsers] = useState([])
  const [notifications, setNotifications] = useState([])
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [apiConnected, setApiConnected] = useState(false)
  const [apiChecked, setApiChecked] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [fundAmount, setFundAmount] = useState('500000')
  const [fundReference, setFundReference] = useState('')
  const [advanceEmployee, setAdvanceEmployee] = useState('')
  const [advanceAmount, setAdvanceAmount] = useState('')
  const [advancePurpose, setAdvancePurpose] = useState('')
  const [advanceDepartment, setAdvanceDepartment] = useState('Sales')
  const [userEmail, setUserEmail] = useState('')
  const [userDisplayName, setUserDisplayName] = useState('')
  const [userPassword, setUserPassword] = useState('')
  const [userRole, setUserRole] = useState('FINANCE')
  const [userEmployeeId, setUserEmployeeId] = useState('')

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await loadCsrfToken()
        const response = await fetch('/api/auth/me')
        const user = await readApiResponse(response, 'Session check failed')
        if (user.authenticated) {
          setCurrentUser(user)
          setActive(user.role === 'EMPLOYEE' ? 'Payment requests' : 'Overview')
          setAdvanceEmployee(user.employeeId || '')
          await refreshData(user)
        }
      } catch (error) {
        setLoginError('Unable to connect to PayFlow. Confirm the API is running, then try again.')
        console.error('Unable to initialize PayFlow authentication:', error)
      } finally {
        setAuthLoading(false)
      }
    }
    initializeAuth()
  }, [])

  useEffect(() => {
    localStorage.setItem('payflow-theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('payflow-design-version', designVersion)
  }, [designVersion])

  const toggleDesignVersion = () => {
    setDesignVersion(current => current === 'premium' ? 'classic' : 'premium')
  }

  const loadCsrfToken = async () => {
    const response = await fetch('/api/auth/csrf')
    const result = await readApiResponse(response, 'Security token request failed')
    setCsrfToken(result.token)
    return result.token
  }

  const apiFetch = (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase()
    return fetch(url, {
      ...options,
      credentials: 'same-origin',
      headers: {
        ...options.headers,
        ...(method !== 'GET' && csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {}),
      },
    })
  }

  const loadUsers = async () => {
    const response = await apiFetch('/api/auth/users')
    setApiUsers(await readApiResponse(response, 'User list request failed'))
  }

  const refreshData = async (user = currentUser) => {
    try {
      const tasks = {
        paymentRequests: apiFetch('/api/requests').then(response => readApiResponse(response, 'Payment requests request failed')),
        employeeWallets: apiFetch('/api/wallet/employee-wallets').then(response => readApiResponse(response, 'Employee wallet request failed')),
        notifications: apiFetch('/api/notifications').then(response => readApiResponse(response, 'Notifications request failed')),
      }
      if (user?.role !== 'EMPLOYEE') {
        tasks.dashboard = apiFetch('/api/dashboard').then(response => readApiResponse(response, 'Dashboard request failed'))
        tasks.employees = apiFetch('/api/employees').then(response => readApiResponse(response, 'Employee request failed'))
      }
      if (['ADMIN', 'MANAGER', 'FINANCE'].includes(user?.role)) {
        tasks.pendingApprovals = apiFetch('/api/approvals/pending').then(response => readApiResponse(response, 'Approvals request failed'))
      }
      const entries = await Promise.all(Object.entries(tasks).map(async ([key, task]) => [key, await task]))
      const loaded = Object.fromEntries(entries)
      setDashboardData(loaded.dashboard || null)
      setApiEmployees(loaded.employees || [])
      setApiEmployeeWallets(loaded.employeeWallets)
      setSelectedWalletEmployeeId(current => loaded.employeeWallets.some(wallet => wallet.employeeId === current)
        ? current
        : user?.employeeId || loaded.employeeWallets[0]?.employeeId || '')
      setApiRequests(loaded.pendingApprovals || [])
      setApiPaymentRequests(loaded.paymentRequests)
      setNotifications(loaded.notifications.notifications)
      setUnreadNotificationCount(loaded.notifications.unreadCount)
      setApiConnected(true)
      setApiChecked(true)
      setAdvanceEmployee(current => loaded.employees?.some(employee => employee.id === current)
        ? current
        : user?.employeeId || loaded.employees?.[0]?.id || '')
    } catch (error) {
      setApiConnected(false)
      setApiChecked(true)
      setApiEmployeeWallets([])
      setNotifications([])
      setUnreadNotificationCount(0)
      if (error.status === 401) setCurrentUser(null)
      console.error('Unable to load PayFlow API data:', error)
    }
  }

  const loadNotifications = async () => {
    const response = await apiFetch('/api/notifications')
    const result = await readApiResponse(response, 'Notifications request failed')
    setNotifications(result.notifications)
    setUnreadNotificationCount(result.unreadCount)
  }

  useEffect(() => {
    if (!currentUser) return undefined
    let active = true
    const pollNotifications = async () => {
      try {
        const response = await fetch('/api/notifications', { credentials: 'same-origin' })
        const result = await readApiResponse(response, 'Notifications request failed')
        if (active) {
          setNotifications(result.notifications)
          setUnreadNotificationCount(result.unreadCount)
        }
      } catch (error) {
        if (active) console.error('Unable to refresh notifications:', error)
      }
    }
    const intervalId = window.setInterval(pollNotifications, 15000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [currentUser?.username])

  const toggleNotifications = async () => {
    if (notificationsOpen) {
      setNotificationsOpen(false)
      return
    }
    setNotificationsOpen(true)
    try {
      if (unreadNotificationCount > 0) {
        const response = await apiFetch('/api/notifications/read', { method: 'POST' })
        await readApiResponse(response, 'Mark notifications read request failed')
      }
      await loadNotifications()
    } catch (error) {
      showToast(error.message)
    }
  }

  const submitLogin = async (event) => {
    event.preventDefault()
    if (loginSubmitting) return
    setLoginSubmitting(true)
    setLoginError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': csrfToken },
        body: JSON.stringify({ username: loginUsername.trim(), password: loginPassword }),
      })
      const user = await readApiResponse(response, 'Sign-in failed')
      setCurrentUser(user)
      setActive(user.role === 'EMPLOYEE' ? 'Payment requests' : 'Overview')
      setAdvanceEmployee(user.employeeId || '')
      setLoginPassword('')
      await loadCsrfToken()
      await refreshData(user)
    } catch (error) {
      setLoginError(error.message)
      if (error.status === 403) {
        try {
          await loadCsrfToken()
        } catch (csrfError) {
          console.error('Unable to refresh PayFlow security token:', csrfError)
        }
      }
    } finally {
      setLoginSubmitting(false)
    }
  }

  const signOut = async () => {
    try {
      const response = await apiFetch('/api/auth/logout', { method: 'POST' })
      await readApiResponse(response, 'Sign-out failed')
      setCurrentUser(null)
      setApiConnected(false)
      setApiChecked(false)
      setApiEmployeeWallets([])
      setSelectedWalletEmployeeId('')
      setNotifications([])
      setUnreadNotificationCount(0)
      setNotificationsOpen(false)
      await loadCsrfToken()
    } catch (error) {
      if (error.status === 401) setCurrentUser(null)
      showToast(error.message)
    }
  }

  const showToast = (message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }

  useEffect(() => {
    if (active === 'Users' && currentUser?.role === 'ADMIN') {
      loadUsers().catch(error => showToast(error.message))
    }
  }, [active, currentUser, csrfToken])

  const submitModal = async () => {
    if (submitting) return
    if (modal === 'advance') {
      const isEmployee = currentUser.role === 'EMPLOYEE'
      if (!apiConnected || (!isEmployee && apiEmployees.length === 0)) {
        showToast('Connect to the API and load employees before creating an advance')
        return
      }
      if (isEmployee && !currentUser.employeeId) {
        showToast('Your account is not linked to an employee record')
        return
      }
      if (!isEmployee && !apiEmployees.some(employee => employee.id === advanceEmployee)) {
        showToast('Select an employee')
        return
      }
      if (!Number.isFinite(Number(advanceAmount)) || Number(advanceAmount) <= 0) {
        showToast('Enter an advance amount greater than zero')
        return
      }
      if (!advancePurpose.trim()) {
        showToast('Enter the business purpose')
        return
      }
    }

    setSubmitting(true)
    try {
      if (modal === 'fund') {
        const response = await apiFetch('/api/wallet/funding', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: Number(fundAmount), reference: fundReference || 'UTR-MANUAL-2026' }),
        })
        await readApiResponse(response, 'Funding request failed')
      } else if (modal === 'advance') {
        const response = await apiFetch('/api/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employeeId: currentUser.role === 'EMPLOYEE' ? currentUser.employeeId : advanceEmployee,
            amount: Number(advanceAmount),
            purpose: advancePurpose.trim(),
            department: advanceDepartment,
          }),
        })
        await readApiResponse(response, 'Advance request failed')
      } else if (modal === 'user') {
        const response = await apiFetch('/api/auth/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: userEmail,
            displayName: userDisplayName,
            password: userPassword,
            role: userRole,
            employeeId: userRole === 'EMPLOYEE' ? userEmployeeId : null,
          }),
        })
        await readApiResponse(response, 'User creation failed')
        await loadUsers()
      }
      setModal(null)
      showToast(modal === 'fund' ? 'Funding request submitted' : modal === 'advance' ? 'Advance request created' : modal === 'user' ? 'User account created' : 'Settings saved')
      if (modal === 'user') {
        setUserEmail('')
        setUserDisplayName('')
        setUserPassword('')
        setUserRole('FINANCE')
        setUserEmployeeId('')
      }
      refreshData()
    } catch (error) {
      showToast(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const submitDecision = async () => {
    if (!selected) return
    const approved = selected.action === 'Approved'
    const requestId = selected.request.id
    if (!requestId || requestId.length < 30) {
      setSelected(null)
      showToast('Select a live API request to complete this action')
      return
    }
    if (!approved && !selected.comment?.trim()) {
      showToast('A rejection comment is required')
      return
    }
    try {
      const response = await apiFetch(`/api/approvals/${requestId}/${approved ? 'approve' : 'reject'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: selected.comment?.trim() || null }),
      })
      await readApiResponse(response, 'Approval decision failed')
      setSelected(null)
      showToast(approved ? 'Request approved successfully' : 'Request returned to the employee')
      refreshData()
    } catch (error) {
      setSelected(null)
      showToast(error.message)
    }
  }

  const submitResubmission = async () => {
    if (!resubmitTarget || !resubmitComment.trim()) return
    setResubmitting(true)
    try {
      const response = await apiFetch(`/api/requests/${resubmitTarget.id}/resubmit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: resubmitComment }),
      })
      const request = await readApiResponse(response, 'Request resubmission failed')
      setResubmitTarget(null)
      setResubmitComment('')
      setApiPaymentRequests(current => current.map(item => item.id === request.id ? request : item))
      showToast('Request resubmitted to the Manager')
      refreshData()
    } catch (error) {
      showToast(error.message)
    } finally {
      setResubmitting(false)
    }
  }

  const displayRequests = (apiConnected ? apiRequests : approvals).slice(0, 3).map(request => ({
    id: request.id,
    name: request.employeeName || request.name,
    initials: String(request.employeeName || request.name).split(' ').map(word => word[0]).join('').slice(0, 2),
    role: request.department || request.role,
    amount: typeof request.amount === 'number' ? `₹${Number(request.amount).toLocaleString('en-IN')}` : request.amount,
    purpose: request.purpose,
    date: request.submittedAt ? new Date(request.submittedAt).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : request.date || 'Today',
    status: approvalStatusForViewer(request, currentUser),
    approvalStage: request.approvalStage,
    approvalComments: request.approvalComments || [],
  }))

  const canAccess = (page) => rolePages[currentUser?.role]?.includes(page) || false
  const visiblePrimary = navPrimary.filter(item => canAccess(item.label))
  const visibleManage = navManage.filter(item => canAccess(item.label))

  const navItem = (item) => (
    <button
      key={item.label}
      className={`nav-item ${active === item.label ? 'active' : ''}`}
      onClick={() => { setActive(item.label); setMobileOpen(false) }}
    >
      <item.icon size={18} strokeWidth={1.8} />
      <span>{item.label}</span>
      {item.label === 'Approvals' && <b className="nav-count">{apiRequests.length}</b>}
    </button>
  )

  if (authLoading) {
    return <main className="auth-loading"><div className="brand-mark"><CircleDollarSign size={21} /></div><span>Checking your secure session…</span></main>
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onSubmit={submitLogin}
        username={loginUsername}
        setUsername={setLoginUsername}
        password={loginPassword}
        setPassword={setLoginPassword}
        error={loginError}
        submitting={loginSubmitting}
        designVersion={designVersion}
        toggleDesignVersion={toggleDesignVersion}
      />
    )
  }

  return (
    <div className={`app-shell ${designVersion === 'premium' ? 'premium-design' : ''}`} data-theme={theme}>
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><CircleDollarSign size={21} strokeWidth={2.2} /></div>
          <span>PayFlow</span>
        </div>

        <div className="workspace">
          <div className="workspace-logo">A</div>
          <div className="workspace-copy">
            <strong>Acme Corp</strong>
            <span>Finance workspace</span>
          </div>
          <ChevronDown size={15} />
        </div>

        <nav>
          {visiblePrimary.length > 0 && <div className="nav-label">Workspace</div>}
          {visiblePrimary.map(navItem)}
          {visibleManage.length > 0 && <div className="nav-label manage-label">Manage</div>}
          {visibleManage.map(navItem)}
        </nav>

        <div className="sidebar-bottom">
          <button className="nav-item"><HelpCircle size={18} /><span>Help & support</span></button>
          <div className="profile">
            <div className="avatar">RG</div>
            <div>
              <strong>{currentUser.displayName}</strong>
              <span>{roleLabels[currentUser.role] || currentUser.role}</span>
            </div>
            <button className="logout-button" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      {mobileOpen && <div className="overlay" onClick={() => setMobileOpen(false)} />}

      <main className="main">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="search">
            <Search size={17} />
            <input
              aria-label="Search"
              placeholder="Search payments, employees..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <kbd>⌘ K</kbd>
          </div>
          <button
            className={`api-status ${!apiChecked ? 'checking' : apiConnected ? 'online' : 'offline'}`}
            onClick={() => !apiConnected && refreshData()}
            title={apiConnected ? 'Backend API is connected' : 'Backend API is unavailable. Click to retry.'}
          >
            <i />
            <span>{!apiChecked ? 'Connecting' : apiConnected ? 'API connected' : 'API offline · Retry'}</span>
          </button>
          <div className="top-actions">
            <button type="button" className="design-switch" aria-label={`Switch to ${designVersion === 'premium' ? 'classic' : 'premium'} design`} title={`Switch to ${designVersion === 'premium' ? 'classic' : 'premium'} design`} onClick={toggleDesignVersion}>
              <Sparkles size={15} />
              <span>Switch to {designVersion === 'premium' ? 'classic' : 'premium'}</span>
            </button>
            <button className="icon-button theme-toggle" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} aria-pressed={theme === 'dark'} onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="notification-container">
              <button
                className="icon-button notification-button"
                aria-label={`Notifications${unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ''}`}
                aria-expanded={notificationsOpen}
                aria-controls="notification-popover"
                onClick={toggleNotifications}
              >
                <Bell size={19} />
                {unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}
              </button>
              {notificationsOpen && (
                <section className="notification-popover" id="notification-popover" aria-label="Notifications">
                  <div className="notification-popover-header">
                    <div><strong>Notifications</strong><span>{notifications.length} total</span></div>
                    <button className="more-button" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)}><X size={17} /></button>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? <p className="notification-empty">You're all caught up.</p>
                      : notifications.map(notification => (
                        <button
                          className={`notification-item ${notification.readAt ? '' : 'unread'}`}
                          key={notification.id}
                          onClick={() => {
                            setActive(currentUser.role === 'EMPLOYEE' ? 'Payment requests' : 'Approvals')
                            setNotificationsOpen(false)
                          }}
                        >
                          <span className={`notification-status-dot ${statusColorClass(notification.status.replace(/_/g, ' '))}`} />
                          <span className="notification-copy">
                            <strong>{notification.title}</strong>
                            <span>{notification.employeeName} · {notification.purpose}</span>
                            <span>₹{Number(notification.amount).toLocaleString('en-IN')} · {notification.status.replace(/_/g, ' ')}</span>
                            <span>{notification.approvalLevel === 'COMPLETED' ? 'Final approval' : `${notification.approvalLevel} approval`} · {new Date(notification.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                          </span>
                        </button>
                      ))}
                  </div>
                </section>
              )}
            </div>
            {['ADMIN', 'FINANCE'].includes(currentUser?.role) && <button className="fund-button" onClick={() => setModal('fund')}><Plus size={17} /> Add funds</button>}
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">Thursday, 26 November</p>
              <h1>{active === 'Overview' ? `Good morning, ${currentUser.displayName.split(' ')[0]}` : moduleCopy[active].title}</h1>
            </div>
            <div className="heading-actions">
              <button className="secondary-button"><Download size={16} /> Export</button>
              {canAccess('Payment requests') && active !== 'Payment requests' && <button className="primary-button" onClick={() => setModal('advance')}><Plus size={17} /> New advance</button>}
            </div>
          </div>

          {active !== 'Overview' ? (
            <ModuleView active={active} query={query} requestStatus={requestStatus} setRequestStatus={setRequestStatus} setModal={setModal} apiConnected={apiConnected} apiRequests={apiRequests} apiPaymentRequests={apiPaymentRequests} apiEmployees={apiEmployees} apiEmployeeWallets={apiEmployeeWallets} selectedWalletEmployeeId={selectedWalletEmployeeId} setSelectedWalletEmployeeId={setSelectedWalletEmployeeId} apiUsers={apiUsers} dashboardData={dashboardData} currentUser={currentUser} setSelected={setSelected} setCommentHistory={setCommentHistory} setResubmitTarget={setResubmitTarget} csrfToken={csrfToken} refreshData={refreshData} showToast={showToast} />
          ) : (
            <>
          <section className="metrics">
            <article className="metric-card balance-card">
              <div className="metric-top">
                <div className="metric-icon wallet"><WalletCards size={19} /></div>
                <button className="more-button"><MoreHorizontal size={18} /></button>
              </div>
              <p>Available wallet balance</p>
              <h2>{dashboardData ? `₹${Number(dashboardData.availableBalance).toLocaleString('en-IN')}` : '₹12,48,750'}</h2>
              <div className="metric-foot">
                <span>Reserved <b>₹2,16,400</b></span>
                <span className="healthy"><i /> Healthy</span>
              </div>
            </article>

            <article className="metric-card">
              <div className="metric-top">
                <div className="metric-icon approvals"><ClipboardCheck size={19} /></div>
                <span className="trend neutral">{dashboardData?.pendingApprovals ?? 6} pending</span>
              </div>
              <p>Awaiting approval</p>
              <h2>{dashboardData ? `₹${Number(dashboardData.pendingAmount).toLocaleString('en-IN')}` : '₹1,42,300'}</h2>
              <div className="metric-foot"><span>Across {dashboardData?.pendingApprovals ?? 6} requests</span></div>
            </article>

            <article className="metric-card">
              <div className="metric-top">
                <div className="metric-icon payout"><IndianRupee size={19} /></div>
                <span className="trend positive"><TrendingUp size={13} /> 8.4%</span>
              </div>
              <p>Paid this month</p>
              <h2>{dashboardData ? `₹${Number(dashboardData.paidThisMonth).toLocaleString('en-IN')}` : '₹8,64,500'}</h2>
              <div className="metric-foot"><span>vs ₹7,97,500 last month</span></div>
            </article>

            <article className="metric-card">
              <div className="metric-top">
                <div className="metric-icon settlement"><ReceiptText size={19} /></div>
                <span className="trend warning">4 due</span>
              </div>
              <p>Unsettled advances</p>
              <h2>{dashboardData ? `₹${Number(dashboardData.unsettledAmount).toLocaleString('en-IN')}` : '₹96,800'}</h2>
              <div className="metric-foot"><span>12 employees</span></div>
            </article>
          </section>

          <section className="dashboard-grid">
            <article className="panel cash-flow">
              <div className="panel-header">
                <div>
                  <h3>Cash flow</h3>
                  <p>Wallet movement overview</p>
                </div>
                <button className="period-button" onClick={() => setPeriod(period === 'This month' ? 'Last month' : 'This month')}>
                  {period} <ChevronDown size={14} />
                </button>
              </div>
              <div className="chart-summary">
                <div><span><i className="legend paid" /> Paid</span><strong>₹8.64L</strong></div>
                <div><span><i className="legend funded" /> Funded</span><strong>₹12.50L</strong></div>
              </div>
              <div className="chart">
                <div className="y-axis"><span>₹10L</span><span>₹7L</span><span>₹4L</span><span>₹1L</span><span>₹0</span></div>
                <div className="plot">
                  <div className="grid-line l1" /><div className="grid-line l2" /><div className="grid-line l3" /><div className="grid-line l4" />
                  <div className="bars">
                    {[
                      [46, 65], [58, 82], [42, 71], [74, 92], [64, 84], [88, 68], [76, 96]
                    ].map((pair, i) => (
                      <div className="bar-group" key={i}>
                        <div className="bar paid-bar" style={{height: `${pair[0]}%`}} />
                        <div className="bar funded-bar" style={{height: `${pair[1]}%`}} />
                      </div>
                    ))}
                  </div>
                  <div className="x-axis"><span>1 Nov</span><span>5 Nov</span><span>10 Nov</span><span>15 Nov</span><span>20 Nov</span><span>25 Nov</span><span>30 Nov</span></div>
                </div>
              </div>
            </article>

            <article className="panel activity-panel">
              <div className="panel-header">
                <div><h3>Recent activity</h3><p>Latest wallet events</p></div>
                <button className="text-button">View all</button>
              </div>
              <div className="activity-list">
                {transactions.map((tx, i) => (
                  <div className="activity" key={i}>
                    <div className={`activity-icon ${tx.type}`}><tx.icon size={17} /></div>
                    <div className="activity-copy"><strong>{tx.title}</strong><span>{tx.meta}</span></div>
                    <b className={tx.type}>{tx.amount}</b>
                  </div>
                ))}
              </div>
            </article>
          </section>

          {canAccess('Approvals') && <section className="panel approvals-panel">
            <div className="panel-header approvals-header">
              <div><h3>Pending approvals <span>{dashboardData?.pendingApprovals ?? 6}</span></h3><p>Requests that need your action</p></div>
              <div className="table-actions">
                <button className="filter-button"><SlidersHorizontal size={15} /> Filter</button>
                <button className="text-button">View all</button>
              </div>
            </div>
            <div className="request-table">
              <div className="table-head">
                <span>Employee</span><span>Purpose</span><span>Amount</span><span>Submitted</span><span>Stage</span><span />
              </div>
              {displayRequests.map((request) => (
                <div className="table-row" key={request.id}>
                  <div className="employee-cell">
                    <div className="employee-avatar">{request.initials}</div>
                    <div><strong>{request.name}</strong><span>{request.role}</span></div>
                  </div>
                  <div className="purpose-cell"><strong>{request.purpose}</strong><span>{request.id}</span></div>
                  <strong className="amount-cell">{request.amount}</strong>
                  <span className="date-cell">{request.date}</span>
                  {request.status && <span className={`stage-pill ${statusColorClass(request.status)}`}>{request.status}</span>}
                  <div className="row-actions">
                    <button className="comment-icon-button" aria-label={`View all comments for ${request.id}`} title="View all approval comments" onClick={() => setCommentHistory({ requestId: request.id, comments: request.approvalComments })}><MessageSquareText size={14} /></button>
                    <button className="reject-button" aria-label={`Reject ${request.id}`} onClick={() => setSelected({request, action: 'Returned', comment: ''})}><X size={16} /></button>
                    <button className="approve-button" aria-label={`Approve ${request.id}`} onClick={() => setSelected({request, action: 'Approved', comment: ''})}><Check size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>}
          </>
          )}
        </div>
      </main>

      {selected && (
        <div className="modal-backdrop approval-dialog-backdrop" onClick={() => setSelected(null)}>
          <div className="modal approval-decision-modal" role="dialog" aria-modal="true" aria-labelledby="approval-dialog-title" onClick={(e) => e.stopPropagation()}>
            <header className="approval-dialog-header">
              <div className={`approval-dialog-icon ${selected.action === 'Approved' ? 'success' : 'danger'}`}>
                {selected.action === 'Approved' ? <Check size={20} /> : <X size={20} />}
              </div>
              <div className="approval-dialog-heading">
                <span className={`approval-dialog-kicker ${selected.action === 'Approved' ? 'success' : 'danger'}`}>
                  {selected.request.approvalStage || 'Current'} approval level
                </span>
                <h3 id="approval-dialog-title">{selected.action === 'Approved' ? 'Approve payment request' : 'Return request to employee'}</h3>
              </div>
              <button className="approval-dialog-close" aria-label="Close dialog" onClick={() => setSelected(null)}><X size={18} /></button>
            </header>
            <section className="approval-request-summary" aria-label="Request summary">
              <div className="approval-request-person">
                <div className="approval-request-avatar">{String(selected.request.name || '').split(' ').map(word => word[0]).join('').slice(0, 2)}</div>
                <div><span>Requested by</span><strong>{selected.request.name}</strong></div>
              </div>
              <div className="approval-request-amount">
                <span>Amount</span>
                <strong>{selected.request.amount}</strong>
              </div>
              <div className="approval-request-purpose">
                <span>Purpose</span>
                <p>{selected.request.purpose}</p>
              </div>
            </section>
            {selected.action !== 'Approved' && (
              <p className="approval-return-note">The employee can review your feedback and resubmit the request.</p>
            )}
            <label className="rejection-comment-field approval-comment-field">
                <span className="approval-comment-label">
                  {selected.action === 'Approved' ? 'Approval comment' : 'Rejection comment'}
                  <b className={selected.action === 'Approved' ? 'optional' : ''}>{selected.action === 'Approved' ? 'Optional' : 'Required'}</b>
                </span>
                <textarea
                  autoFocus={selected.action !== 'Approved'}
                  maxLength={2000}
                  rows={4}
                  value={selected.comment || ''}
                  onChange={event => setSelected(current => ({ ...current, comment: event.target.value }))}
                  placeholder={selected.action === 'Approved' ? 'Add an optional note for the request history' : 'Explain what needs to be changed'}
                />
                <span className="approval-comment-hint">{selected.action === 'Approved' ? 'Leave blank to approve without a comment.' : 'This comment will be saved in the approval history.'}</span>
            </label>
            <footer className="approval-dialog-footer">
              <button className="secondary-button" onClick={() => setSelected(null)}>Cancel</button>
              <button className={selected.action === 'Approved' ? 'primary-button' : 'danger-button'} onClick={submitDecision} disabled={selected.action !== 'Approved' && !selected.comment?.trim()}>
                {selected.action === 'Approved' ? <><Check size={15} /> Confirm approval</> : <><X size={15} /> Return request</>}
              </button>
            </footer>
          </div>
        </div>
      )}

      {commentHistory && (
        <div className="modal-backdrop" onClick={() => setCommentHistory(null)}>
          <section className="modal comment-history-modal" role="dialog" aria-modal="true" aria-labelledby="comment-history-title" onClick={event => event.stopPropagation()}>
            <button className="more-button comment-history-close" aria-label="Close comments" onClick={() => setCommentHistory(null)}><X size={18} /></button>
            <p className="comment-history-eyebrow">Approval history · {commentHistory.requestId}</p>
            <h3 id="comment-history-title">Approval comments</h3>
            <div className="approval-comment-list">
              {commentHistory.comments.length === 0 ? (
                <p className="no-approval-comments">No approval comments yet.</p>
              ) : [...commentHistory.comments]
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((comment, index) => (
                <article className={`approval-comment ${comment.rejection ? 'rejection-comment' : ''}`} key={`${comment.approvalLevel}-${comment.createdAt}-${index}`}>
                  <header><strong>{comment.approvalLevel === 'EMPLOYEE' ? 'Employee resubmission' : `${comment.approvalLevel} level${comment.rejection ? ' · Rejected' : ' · Approved'}`}</strong><time>{new Date(comment.createdAt).toLocaleString()}</time></header>
                  <p>{comment.comment}</p>
                  <span>{comment.approverName}</span>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {resubmitTarget && (
        <div className="modal-backdrop" onClick={() => {
          if (!resubmitting) {
            setResubmitTarget(null)
            setResubmitComment('')
          }
        }}>
          <section className="modal resubmit-modal" role="dialog" aria-modal="true" aria-labelledby="resubmit-title" onClick={event => event.stopPropagation()}>
            <header className="resubmit-modal-header">
              <div className="approval-dialog-icon success"><ArrowRight size={19} /></div>
              <div><span>Employee response</span><h3 id="resubmit-title">Resubmit request</h3></div>
            </header>
            <div className="resubmit-request-summary">
              <strong>{resubmitTarget.name} · {resubmitTarget.amount}</strong>
              <span>{resubmitTarget.purpose}</span>
            </div>
            <label className="rejection-comment-field approval-comment-field">
              <span className="approval-comment-label">Comment <b>Required</b></span>
              <textarea
                autoFocus
                required
                maxLength={2000}
                rows={4}
                value={resubmitComment}
                onChange={event => setResubmitComment(event.target.value)}
                placeholder="Add a note for the approver"
              />
              <span className="approval-comment-hint">This comment will be added to the request’s comment history.</span>
            </label>
            <footer className="approval-dialog-footer">
              <button className="secondary-button" disabled={resubmitting} onClick={() => {
                setResubmitTarget(null)
                setResubmitComment('')
              }}>Cancel</button>
              <button className="primary-button" disabled={resubmitting || !resubmitComment.trim()} onClick={submitResubmission}>
                {resubmitting ? 'Resubmitting…' : 'Submit and resubmit'}
              </button>
            </footer>
          </section>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal form-modal" onClick={(event) => event.stopPropagation()}>
            <div className="form-modal-header">
              <div>
                <p>{modal === 'fund' ? 'Wallet funding' : modal === 'advance' ? 'Create request' : modal === 'user' ? 'Access control' : 'Administration'}</p>
                <h3>{modal === 'fund' ? 'Add funds to wallet' : modal === 'advance' ? 'New advance payment' : modal === 'user' ? 'Create user account' : 'Organization settings'}</h3>
              </div>
              <button className="more-button" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            {modal === 'fund' ? (
              <div className="form-grid">
                <label>Funding amount<div className="amount-input"><span>₹</span><input type="number" value={fundAmount} onChange={event => setFundAmount(event.target.value)} placeholder="500000" /></div></label>
                <label>Funding source<select><option>HDFC Corporate Current ·· 4582</option><option>ICICI Corporate Account ·· 9014</option></select></label>
                <label>Reference number<input value={fundReference} onChange={event => setFundReference(event.target.value)} placeholder="UTR or bank reference" /></label>
              </div>
            ) : modal === 'advance' ? (
              <>
                <div className="form-grid">
                  {currentUser.role === 'EMPLOYEE'
                    ? <label>Employee<input value={`${currentUser.displayName}${currentUser.employeeDepartment ? ` · ${currentUser.employeeDepartment}` : ''}`} readOnly /></label>
                    : <label>Employee<select required value={advanceEmployee} onChange={event => setAdvanceEmployee(event.target.value)} disabled={!apiConnected || apiEmployees.length === 0}><option value="" disabled>{apiChecked ? 'No employees available' : 'Loading employees...'}</option>{apiEmployees.map(employee => <option key={employee.id} value={employee.id}>{employee.name} · {employee.employeeCode}</option>)}</select></label>}
                  <label>Advance amount<div className="amount-input"><span>₹</span><input type="number" min="0.01" step="0.01" value={advanceAmount} onChange={event => setAdvanceAmount(event.target.value)} placeholder="25000" required /></div></label>
                  <label>Business purpose<textarea value={advancePurpose} onChange={event => setAdvancePurpose(event.target.value)} placeholder="Enter the business purpose" rows="3" required /></label>
                  <label>Department<select value={advanceDepartment} onChange={event => setAdvanceDepartment(event.target.value)}><option>Sales</option><option>Marketing</option><option>Engineering</option><option>Finance</option></select></label>
                </div>
                {currentUser.role !== 'EMPLOYEE' && (!apiConnected || apiEmployees.length === 0) && <p className="form-hint">{apiChecked ? 'The API is unavailable or has no employees. Retry the API connection before creating an advance.' : 'Connecting to the API and loading employees...'}</p>}
              </>
            ) : modal === 'user' ? (
              <div className="form-grid">
                <label>Full name<input value={userDisplayName} onChange={event => setUserDisplayName(event.target.value)} autoComplete="name" required /></label>
                <label>Work email<input type="email" value={userEmail} onChange={event => setUserEmail(event.target.value)} autoComplete="email" required /></label>
                <label>Temporary password<input type="password" minLength="10" maxLength="72" value={userPassword} onChange={event => setUserPassword(event.target.value)} autoComplete="new-password" required /></label>
                <label>Role<select value={userRole} onChange={event => { setUserRole(event.target.value); setUserEmployeeId('') }}><option value="FINANCE">Finance</option><option value="MANAGER">Manager</option><option value="EMPLOYEE">Employee</option><option value="ADMIN">Administrator</option></select></label>
                {userRole === 'EMPLOYEE' && <label>Employee record<select required value={userEmployeeId} onChange={event => setUserEmployeeId(event.target.value)}><option value="" disabled>Select an employee</option>{apiEmployees.map(employee => <option key={employee.id} value={employee.id}>{employee.name} · {employee.employeeCode}</option>)}</select></label>}
              </div>
            ) : (
              <div className="form-grid">
                <label>Policy name<input placeholder="Standard approval policy" /></label>
                <label>Approval mode<select><option>Sequential approval</option><option>Parallel approval</option></select></label>
              </div>
            )}
            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setModal(null)}>Cancel</button>
              <button className="primary-button" onClick={submitModal} disabled={submitting || (modal === 'advance' && currentUser.role !== 'EMPLOYEE' && (!apiConnected || apiEmployees.length === 0))}>
                {submitting ? 'Submitting...' : modal === 'fund' ? 'Submit funding request' : modal === 'advance' ? 'Create request' : modal === 'user' ? 'Create user' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast"><Check size={16} /> {toast}</div>}
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
