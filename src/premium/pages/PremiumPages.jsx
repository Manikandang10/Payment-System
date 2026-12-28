import React from 'react'
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness, Check, CheckCircle2,
  CircleDollarSign, Clock3, Download, FileClock, Filter, Paperclip, Plus, RefreshCw, Upload,
  Search, ShieldCheck, WalletCards, X,
} from 'lucide-react'
import { roleLabel } from '../components/PremiumShell.jsx'
import { formatCurrency } from '../components/Dialogs.jsx'
import { PremiumSelect } from '../components/PremiumSelect.jsx'
import { PREMIUM_UI_CHANGELOG, PREMIUM_UI_VERSION } from '../version.js'

const money = formatCurrency

export function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <header className="premium-page-heading">
      <div><span className="premium-eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {actions && <div className="premium-heading-actions">{actions}</div>}
    </header>
  )
}

function StatusTag({ value }) {
  const status = String(value || 'Pending').toLowerCase()
  const kind = status.includes('approved') || status === 'settled' || status === 'verified'
    ? 'approved'
    : status.includes('return') || status.includes('reject') ? 'rejected' : 'pending'
  return <span className={`premium-status status-${kind}`}><i />{String(value || 'Pending').replace(/_/g, ' ')}</span>
}

function Initials({ name }) {
  return <span className="premium-user-avatar">{String(name || 'PF').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span>
}

function isFinalSettlement(settlement) {
  return ['VERIFIED', 'SETTLED', 'APPROVED', 'FINAL_APPROVED']
    .includes(String(settlement.status || '').toUpperCase())
}

function SettlementDocumentLinks({ settlement, onUpload, uploading, error }) {
  const documents = settlement.documents || []
  const canUpload = Boolean(onUpload) && !isFinalSettlement(settlement)
  const [dialogMode, setDialogMode] = React.useState('')
  const [selectedFile, setSelectedFile] = React.useState(null)
  const [uploadError, setUploadError] = React.useState('')
  const submitUpload = async event => {
    event.preventDefault()
    if (!selectedFile) {
      setUploadError('Choose a document to upload.')
      return
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setUploadError('Documents must be 10 MB or smaller.')
      return
    }
    setUploadError('')
    try {
      await onUpload(settlement.id, selectedFile)
      setSelectedFile(null)
      setDialogMode('documents')
    } catch (failure) {
      setUploadError(failure.message || 'Unable to upload the document. Please try again.')
    }
  }
  return (
    <>
      <div className="settlement-documents">
        <button type="button" className="table-icon-action settlement-document-download"
          title="View and download claim documents" aria-label={`View and download documents for claim ${settlement.id}`}
          onClick={() => setDialogMode('documents')}>
          <Download size={14} />
        </button>
        {canUpload && <button type="button" className="table-icon-action settlement-upload-icon"
          title="Add document" aria-label={`Add document to claim ${settlement.id}`} disabled={uploading}
          onClick={() => { setUploadError(''); setDialogMode('upload') }}>
          <Upload size={14} />
        </button>}
        {error && <small className="verification-error" role="alert">{error}</small>}
      </div>
      {dialogMode === 'documents' && <div className="premium-overlay" onMouseDown={event => {
        if (event.target === event.currentTarget) setDialogMode('')
      }}>
        <section className="premium-dialog settlement-documents-dialog" role="dialog" aria-modal="true" aria-labelledby={`settlement-documents-title-${settlement.id}`}>
          <header className="premium-dialog-header">
            <span className="dialog-symbol neutral"><Download size={18} /></span>
            <div><small>EXPENSE CLAIM · {settlement.id}</small><h2 id={`settlement-documents-title-${settlement.id}`}>Claim documents</h2></div>
            <button type="button" className="premium-icon-button" onClick={() => setDialogMode('')} aria-label="Close documents dialog"><X size={17} /></button>
          </header>
          {!documents.length ? <div className="premium-empty-state settlement-documents-empty"><Paperclip size={21} /><strong>No documents uploaded</strong><span>Documents attached to this claim will appear here.</span></div> :
            <div className="settlement-document-list">{documents.map(document => <div className="settlement-document-row" key={document.id}>
              <span className="settlement-document-symbol"><Paperclip size={16} /></span>
              <span className="settlement-document-details"><strong title={document.fileName}>{document.fileName}</strong><small>{document.uploadedBy || 'Uploaded'}{document.uploadedAt ? ` · ${new Date(document.uploadedAt).toLocaleString()}` : ''}</small></span>
              <a className="table-icon-action settlement-row-download" href={`/api/settlements/${settlement.id}/documents/${document.id}`} download={document.fileName}
                title={`Download ${document.fileName}`} aria-label={`Download ${document.fileName}`}><Download size={14} /></a>
            </div>)}</div>}
        </section>
      </div>}
      {dialogMode === 'upload' && <div className="premium-overlay" onMouseDown={event => {
        if (event.target === event.currentTarget && !uploading) setDialogMode('')
      }}>
        <form className="premium-dialog" onSubmit={submitUpload} role="dialog" aria-modal="true" aria-labelledby={`settlement-upload-title-${settlement.id}`}>
          <header className="premium-dialog-header">
            <span className="dialog-symbol neutral"><Upload size={18} /></span>
            <div><small>SETTLEMENT · {settlement.id}</small><h2 id={`settlement-upload-title-${settlement.id}`}>Add a document</h2></div>
            <button type="button" className="premium-icon-button" onClick={() => setDialogMode('')} disabled={uploading} aria-label="Close upload dialog"><X size={17} /></button>
          </header>
          <label className="premium-field"><span>Supporting document <em>PDF, JPG, PNG · up to 10 MB</em></span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required disabled={uploading}
              onChange={event => { setSelectedFile(event.target.files?.[0] || null); setUploadError('') }} />
          </label>
          {selectedFile && <p className="settlement-selected-file"><Paperclip size={13} />{selectedFile.name}</p>}
          {uploadError && <p className="premium-form-error" role="alert">{uploadError}</p>}
          <footer className="premium-dialog-actions">
            <button type="button" className="premium-button button-quiet" onClick={() => setDialogMode('')} disabled={uploading}>Cancel</button>
            <button type="submit" className="premium-button button-primary" disabled={uploading || !selectedFile}>
              {uploading ? 'Uploading…' : 'Upload document'}
            </button>
          </footer>
        </form>
      </div>}
    </>
  )
}

function RequestTable({ requests, onComments, onApprove, onReject, onResubmit, showActions = false, history = false }) {
  if (!requests.length) return <div className="premium-empty-state"><FileClock size={23} /><strong>Nothing to show</strong><span>Requests will appear here as your workspace activity updates.</span></div>
  return (
    <div className="premium-table-wrap">
      <table className="premium-table">
        <thead><tr><th>Request</th><th>Employee</th><th>Submitted</th><th>Approval stage</th><th>Amount</th><th>Status</th><th aria-label="Actions" /></tr></thead>
        <tbody>{requests.map(request => (
          <tr key={request.id}>
            <td data-label="Request"><span className="request-purpose">{request.purpose}</span><small className="request-id">{request.id}</small></td>
            <td data-label="Employee"><span className="employee-table-cell"><Initials name={request.employeeName} /><span><strong>{request.employeeName}</strong><small>{request.department || request.employeeCode || 'Employee'}</small></span></span></td>
            <td data-label="Submitted" className="muted-cell">{request.submittedAt ? new Date(request.submittedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
            <td data-label="Approval stage"><span className="stage-label">{request.approvalStage || '—'}</span></td>
            <td data-label="Amount" className="amount-cell">{money(request.amount)}</td>
            <td data-label="Status"><StatusTag value={request.approvalStatusLabel || request.status || `Waiting for ${request.approvalStage || 'Manager'}`} /></td>
            <td data-label="Actions"><div className="table-actions-cell">
              <button type="button" className="table-icon-action" title="View all comments" aria-label={`View approval comments for ${request.id}`} onClick={() => onComments(request)}><MessageGlyph /></button>
              {showActions && <><button type="button" className="table-icon-action reject-action" title="Return request" aria-label={`Return ${request.id}`} onClick={() => onReject(request)}><X size={15} /></button><button type="button" className="table-icon-action approve-action" title="Approve request" aria-label={`Approve ${request.id}`} onClick={() => onApprove(request)}><Check size={15} /></button></>}
              {!showActions && !history && request.status === 'RETURNED_TO_EMPLOYEE' && onResubmit && <button type="button" className="premium-button button-small button-outline" onClick={() => onResubmit(request)}>Resubmit</button>}
              {!showActions && history && <span className="history-indicator"><Clock3 size={13} /> History</span>}
            </div></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

function MessageGlyph() {
  return <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></svg>
}

function MetricCard({ label, value, note, icon: Icon, tone = 'green' }) {
  return (
    <article className="premium-metric-card">
      <div className="metric-card-top"><span className={`metric-symbol tone-${tone}`}><Icon size={17} /></span><span className="metric-note">{note}</span></div>
      <span className="metric-label">{label}</span><strong className="metric-value">{value}</strong>
    </article>
  )
}

export function DashboardPage({ user, dashboard, requests, onNavigate, onComments, onApprove, onReject, loading, onFund }) {
  const pending = requests.filter(request => request.status === 'SUBMITTED')
  const recent = [...requests].sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)).slice(0, 5)
  const managerCount = pending.filter(request => request.approvalStage === 'MANAGER').length
  const financeCount = pending.filter(request => request.approvalStage === 'FINANCE').length
  const approvedCount = requests.filter(request => request.status === 'APPROVED').length
  return (
    <>
      <PageHeading eyebrow="Finance overview" title={`Good ${getGreeting()}, ${String(user.displayName || '').split(' ')[0] || 'there'}`} description="Here is the latest view of your corporate payment activity." actions={<>{['ADMIN', 'FINANCE'].includes(user.role) && <button type="button" className="premium-button button-primary" onClick={onFund}><Plus size={15} /> Add funds</button>}<span className="data-refresh"><i /> Live workspace data</span></>} />
      {loading && <div className="premium-inline-loading"><RefreshCw size={15} /> Refreshing finance data…</div>}
      <section className="premium-metrics-grid">
        <MetricCard label="Available balance" value={money(dashboard?.availableBalance)} note={`${money(dashboard?.reservedBalance)} reserved`} icon={WalletCards} tone="green" />
        <MetricCard label="Awaiting approval" value={money(dashboard?.pendingAmount)} note={`${dashboard?.pendingApprovals ?? pending.length} requests`} icon={Clock3} tone="gold" />
        <MetricCard label="Paid this month" value={money(dashboard?.paidThisMonth)} note="Current period" icon={ArrowUpRight} tone="blue" />
        <MetricCard label="Unsettled advances" value={money(dashboard?.unsettledAmount)} note="Reconciliation" icon={ArrowDownLeft} tone="rose" />
      </section>
      <section className="premium-dashboard-grid">
        <article className="premium-card analytics-card">
          <header className="card-heading"><div><span className="premium-eyebrow">WORKFLOW OVERVIEW</span><h2>Requests at a glance</h2></div><button type="button" className="premium-button button-outline" onClick={() => onNavigate('Payments')}>All requests <ArrowRight size={14} /></button></header>
          <div className="workflow-breakdown">
            <div className="workflow-stat"><span className="workflow-dot dot-manager" /><span>Manager review</span><b>{managerCount}</b></div>
            <div className="workflow-stat"><span className="workflow-dot dot-finance" /><span>Finance review</span><b>{financeCount}</b></div>
            <div className="workflow-stat"><span className="workflow-dot dot-approved" /><span>Approved</span><b>{approvedCount}</b></div>
          </div>
          <div className="workflow-bars" aria-label="Request counts by workflow stage">
            {[['Manager review', managerCount, '#171717'], ['Finance review', financeCount, '#A31C1B'], ['Approved', approvedCount, '#39C95A']].map(([label, count, color]) => (
              <div className="workflow-bar-row" key={label}><span>{label}</span><div className="workflow-bar-track"><i style={{ width: `${Math.min(100, Math.max(count > 0 ? 8 : 0, count / Math.max(1, requests.length) * 100))}%`, background: color }} /></div><b>{count}</b></div>
            ))}
          </div>
          <div className="analytics-footnote"><ShieldCheck size={14} /> Counts are calculated from the requests currently visible to your role.</div>
        </article>
        <article className="premium-card approval-stage-card">
          <header className="card-heading"><div><span className="premium-eyebrow">APPROVAL PIPELINE</span><h2>Stage distribution</h2></div><span className="premium-round-icon"><Filter size={15} /></span></header>
          <div className="stage-total"><strong>{pending.length}</strong><span>open approvals</span></div>
          <div className="stage-progress"><i style={{ width: `${pending.length ? Math.max(8, managerCount / pending.length * 100) : 0}%` }} /></div>
          <div className="stage-legend"><span><i className="dot-manager" /> Manager <b>{managerCount}</b></span><span><i className="dot-finance" /> Finance <b>{financeCount}</b></span></div>
          {user.role !== 'EMPLOYEE' && <button type="button" className="text-link" onClick={() => onNavigate('Approvals')}>Open approval queue <ArrowRight size={14} /></button>}
        </article>
      </section>
      <section className="premium-card">
        <header className="card-heading"><div><span className="premium-eyebrow">LATEST ACTIVITY</span><h2>Recent payment requests</h2></div><button type="button" className="text-link" onClick={() => onNavigate('Payments')}>View all <ArrowRight size={14} /></button></header>
        <RequestTable requests={recent.slice(0, 4)} onComments={onComments} onApprove={onApprove} onReject={onReject} showActions={false} />
      </section>
    </>
  )
}

export function PaymentsPage({ requests, search, onSearch, onNavigate, onComments, onResubmit }) {
  const [status, setStatus] = React.useState('All statuses')
  const [sort, setSort] = React.useState('newest')
  const filtered = React.useMemo(() => {
    let rows = requests.filter(request => `${request.employeeName} ${request.purpose} ${request.id} ${request.status}`.toLowerCase().includes(search.toLowerCase()))
    if (status !== 'All statuses') rows = rows.filter(request => status === 'Pending' ? request.status === 'SUBMITTED' : status === 'Returned' ? request.status === 'RETURNED_TO_EMPLOYEE' : request.status === status.toUpperCase())
    return [...rows].sort((a, b) => sort === 'amount' ? Number(b.amount) - Number(a.amount) : new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
  }, [requests, search, status, sort])
  return (
    <>
      <PageHeading eyebrow="PAYMENT OPERATIONS" title="Payment management" description="Monitor advances, payment requests, and their approval progress." actions={<button type="button" className="premium-button button-primary" onClick={() => onNavigate('Advance')}><Plus size={16} /> New request</button>} />
      <section className="premium-card">
        <div className="table-toolbar">
          <div className="table-title"><strong>Payment requests</strong><span>{filtered.length} records</span></div>
          <div className="table-filters">
            <label className="filter-search"><Search size={15} /><input value={search} onChange={event => onSearch(event.target.value)} placeholder="Find a request" /></label>
            <label className="filter-select"><Filter size={14} /><PremiumSelect aria-label="Filter requests by status" value={status} onChange={event => setStatus(event.target.value)}><option>All statuses</option><option>Pending</option><option>Approved</option><option>Returned</option></PremiumSelect></label>
            <label className="filter-select"><PremiumSelect aria-label="Sort requests" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="amount">Highest amount</option></PremiumSelect></label>
          </div>
        </div>
        <RequestTable requests={filtered} onComments={onComments} onResubmit={onResubmit} />
      </section>
    </>
  )
}

export function AdvancePage({ user, employees, busy, onSubmit, onCancel }) {
  const selfOnly = user.role !== 'ADMIN'
  const [employeeId, setEmployeeId] = React.useState(user.employeeId || '')
  const [amount, setAmount] = React.useState('')
  const [purpose, setPurpose] = React.useState('')
  const [department, setDepartment] = React.useState(user.employeeDepartment || 'Sales')
  const [error, setError] = React.useState('')
  const submit = async event => {
    event.preventDefault()
    if (!purpose.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || !employeeId) {
      setError('Confirm the employee, enter a valid amount, and provide the business purpose.')
      return
    }
    setError('')
    await onSubmit({ employeeId: selfOnly ? user.employeeId : employeeId, amount: Number(amount), purpose: purpose.trim(), department })
  }
  return (
    <>
      <PageHeading eyebrow="PAYMENT OPERATIONS / NEW REQUEST" title="New advance request" description="Submit a business advance for the appropriate approval workflow." actions={<button type="button" className="premium-button button-outline" onClick={onCancel}>Cancel</button>} />
      <div className="advance-layout">
        <form className="premium-card advance-form" onSubmit={submit}>
          <div className="form-section-heading"><span className="form-step">01</span><div><h2>Request details</h2><p>Provide the employee and business purpose.</p></div></div>
          <label className="premium-field"><span>{selfOnly ? 'Requesting employee' : 'Employee'} <em>Required</em></span>
            {selfOnly ? <input readOnly value={`${user.displayName}${user.employeeDepartment ? ` · ${user.employeeDepartment}` : ''}`} /> :
             <PremiumSelect value={employeeId} onChange={event => setEmployeeId(event.target.value)} required><option value="">Select an employee</option>{employees.map(employee => <option value={employee.id} key={employee.id}>{employee.name} · {employee.employeeCode}{String(employee.id) === String(user.employeeId) ? ' · You' : ''}</option>)}</PremiumSelect>}
          </label>
          <label className="premium-field"><span>Advance amount <em>Required</em></span><div className="premium-amount-input"><span>₹</span><input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} placeholder="0.00" required /></div></label>
          <label className="premium-field"><span>Business purpose <em>Required</em></span><textarea rows={4} maxLength={1000} value={purpose} onChange={event => setPurpose(event.target.value)} placeholder="Describe the business need for this advance" required /></label>
          <label className="premium-field"><span>Department</span>{selfOnly ? <input readOnly value={user.employeeDepartment || department} /> : <PremiumSelect value={department} onChange={event => setDepartment(event.target.value)}><option>Sales</option><option>Marketing</option><option>Engineering</option><option>Finance</option></PremiumSelect>}</label>
          {error && <p className="premium-form-error" role="alert">{error}</p>}
          <footer className="premium-form-actions"><button type="button" className="premium-button button-quiet" onClick={onCancel}>Cancel</button><button type="submit" className="premium-button button-primary" disabled={busy || !employeeId || (!selfOnly && employees.length === 0)}>{busy ? 'Submitting…' : 'Submit for approval'}<ArrowRight size={15} /></button></footer>
        </form>
        <aside className="premium-card workflow-info">
          <span className="premium-round-icon"><ShieldCheck size={17} /></span><span className="premium-eyebrow">APPROVAL WORKFLOW</span><h2>Clear. Accountable. Traceable.</h2><p>Your request is routed to the correct approver based on the configured policy. Large requests may require more than one approval level.</p>
          <div className="mini-timeline"><div><i /><span><strong>Manager review</strong><small>First approval stage</small></span></div><div><i /><span><strong>Finance review</strong><small>When required by policy</small></span></div><div><i /><span><strong>Wallet credit</strong><small>After final approval</small></span></div></div>
          <div className="workflow-callout">Wallet funds are credited only after the final approval is complete.</div>
        </aside>
      </div>
    </>
  )
}

export function ApprovalsPage({ requests, search, onSearch, onComments, onApprove, onReject }) {
  const filtered = requests.filter(request => `${request.employeeName} ${request.purpose} ${request.id}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <>
      <PageHeading eyebrow="DECISION WORKSPACE" title="Approval management" description="Review requests assigned to your role and progress them through the workflow." />
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>Assigned to me</strong><span>{filtered.length} in queue</span></div><label className="filter-search"><Search size={15} /><input value={search} onChange={event => onSearch(event.target.value)} placeholder="Search queue" /></label></div>
        {filtered.length ? <RequestTable requests={filtered} onComments={onComments} onApprove={onApprove} onReject={onReject} showActions /> : <div className="premium-empty-state"><CheckCircle2 size={24} /><strong>Queue is clear</strong><span>No requests are waiting for your approval.</span></div>}
      </section>
    </>
  )
}

export function HistoryPage({ requests, search, onSearch, onComments }) {
  const filtered = [...requests].filter(request => `${request.employeeName} ${request.purpose} ${request.id}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
  return (
    <>
      <PageHeading eyebrow="AUDIT TRAIL" title="Approval history" description="Follow decision outcomes and comments across every approval level." />
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>Request history</strong><span>{filtered.length} records</span></div><label className="filter-search"><Search size={15} /><input value={search} onChange={event => onSearch(event.target.value)} placeholder="Search history" /></label></div>
        <RequestTable requests={filtered} onComments={onComments} history />
      </section>
    </>
  )
}

export function WalletPage({ wallets, selectedWalletId, onSelectWallet, user }) {
  const wallet = wallets.find(item => String(item.employeeId) === String(selectedWalletId)) || wallets[0]
  return (
    <>
      <PageHeading eyebrow="EMPLOYEE FINANCE" title="Employee wallet" description="Balances and complete wallet activity for the selected employee." actions={wallets.length > 1 && <label className="wallet-picker"><UsersGlyph /><PremiumSelect aria-label="Select employee wallet" value={wallet?.employeeId || ''} onChange={event => onSelectWallet(event.target.value)}>{wallets.map(item => <option value={item.employeeId} key={item.employeeId}>{item.employeeName} · {item.employeeCode}</option>)}</PremiumSelect></label>} />
      {!wallet ? <div className="premium-card"><div className="premium-empty-state"><WalletCards size={24} /><strong>No wallet available</strong><span>{user.role === 'ADMIN' ? 'Wallet data is unavailable.' : 'Your account may not yet be linked to an employee wallet.'}</span></div></div> : <>
        <div className="wallet-hero">
          <div className="wallet-hero-copy"><span><CircleDollarSign size={15} /> EMPLOYEE WALLET · {wallet.employeeCode}</span><h2>{wallet.employeeName}</h2><p>Personal wallet · INR</p></div>
          <div className="wallet-balance"><small>AVAILABLE BALANCE</small><strong>{money(wallet.balance)}</strong><span><i /> Updated just now</span></div>
          <div className="wallet-watermark"><CircleDollarSign size={116} /></div>
        </div>
        <section className="premium-metrics-grid wallet-metrics-grid">
          <MetricCard label="Pending claims" value={money(wallet.pendingClaimsAmount)} note={`${wallet.pendingClaimsCount || 0} awaiting final approval`} icon={Clock3} tone="gold" />
          <MetricCard label="Total amount received" value={money(wallet.totalAmountReceived)} note="All-time wallet credits" icon={ArrowDownLeft} tone="green" />
          <MetricCard label="Total amount spent" value={money(wallet.totalAmountSpent)} note="All-time verified settlements" icon={ArrowUpRight} tone="rose" />
        </section>
        <section className="premium-card">
          <div className="table-toolbar"><div className="table-title"><strong>Wallet transactions</strong><span>{wallet.transactions?.length || 0} entries · complete history</span></div></div>
          {!wallet.transactions?.length ? <div className="premium-empty-state"><WalletCards size={23} /><strong>No transactions yet</strong><span>Credits and verified settlement debits will appear here.</span></div> :
            <div className="wallet-transaction-list">{[...wallet.transactions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(transaction => {
              const isDebit = transaction.type === 'DEBIT'
              return <article className="wallet-transaction" key={transaction.id}><span className={`transaction-type-icon ${isDebit ? 'debit' : 'credit'}`}>{isDebit ? <ArrowUpRight size={17} /> : <ArrowDownLeft size={17} />}</span><div className="transaction-description"><strong>{transaction.description}</strong><small>{transaction.requestId} · {new Date(transaction.createdAt).toLocaleString()}</small></div><span className={`transaction-amount ${isDebit ? 'debit' : 'credit'}`}>{isDebit ? '−' : '+'}{money(transaction.amount)}</span></article>
            })}</div>}
        </section>
      </>}
    </>
  )
}

export function EmployeeWalletsPage({ wallets, selectedEmployeeId, onSelectEmployee }) {
  const [query, setQuery] = React.useState('')
  const [department, setDepartment] = React.useState('All departments')
  const selectedWallet = wallets.find(wallet => String(wallet.employeeId) === String(selectedEmployeeId))
  const departments = [...new Set(wallets.map(wallet => wallet.department).filter(Boolean))].sort()
  const filteredWallets = wallets.filter(wallet => {
    const matchesText = `${wallet.employeeName} ${wallet.employeeCode} ${wallet.department || ''}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (department === 'All departments' || wallet.department === department)
  })

  if (selectedWallet) {
    return (
      <>
        <PageHeading eyebrow="MANAGER WORKSPACE / EMPLOYEE WALLETS" title={selectedWallet.employeeName} description={`Employee wallet detail · ${selectedWallet.employeeCode}`} actions={<button type="button" className="premium-button button-outline" onClick={() => onSelectEmployee('')}><ArrowRight className="back-arrow" size={14} /> All employee wallets</button>} />
        <div className="wallet-hero">
          <div className="wallet-hero-copy"><span><CircleDollarSign size={15} /> EMPLOYEE WALLET · {selectedWallet.employeeCode}</span><h2>{selectedWallet.employeeName}</h2><p>{selectedWallet.department || 'Employee'} · Read-only manager access</p></div>
          <div className="wallet-balance"><small>AVAILABLE BALANCE</small><strong>{money(selectedWallet.balance)}</strong><span><i /> Employee-specific funds</span></div>
          <div className="wallet-watermark"><CircleDollarSign size={116} /></div>
        </div>
        <section className="premium-metrics-grid wallet-metrics-grid manager-wallet-metrics">
          <MetricCard label="Pending claims" value={money(selectedWallet.pendingClaimsAmount)} note={`${selectedWallet.pendingClaimsCount || 0} awaiting final approval`} icon={Clock3} tone="gold" />
          <MetricCard label="Total amount received" value={money(selectedWallet.totalAmountReceived)} note="All-time wallet credits" icon={ArrowDownLeft} tone="green" />
          <MetricCard label="Total amount spent" value={money(selectedWallet.totalAmountSpent)} note="All-time verified settlements" icon={ArrowUpRight} tone="rose" />
        </section>
        <section className="premium-card">
          <div className="table-toolbar"><div className="table-title"><strong>Transaction history</strong><span>{selectedWallet.transactions?.length || 0} records · read-only</span></div></div>
          {!selectedWallet.transactions?.length ? <div className="premium-empty-state"><WalletCards size={23} /><strong>No transactions yet</strong><span>Wallet credits and verified settlement debits will appear here.</span></div> :
            <div className="wallet-transaction-list">{[...selectedWallet.transactions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(transaction => {
              const isDebit = transaction.type === 'DEBIT'
              return <article className="wallet-transaction" key={transaction.id}><span className={`transaction-type-icon ${isDebit ? 'debit' : 'credit'}`}>{isDebit ? <ArrowUpRight size={17} /> : <ArrowDownLeft size={17} />}</span><div className="transaction-description"><strong>{transaction.description}</strong><small>{transaction.requestId} · {new Date(transaction.createdAt).toLocaleString()}</small></div><span className={`transaction-amount ${isDebit ? 'debit' : 'credit'}`}>{isDebit ? '−' : '+'}{money(transaction.amount)}</span></article>
            })}</div>}
        </section>
      </>
    )
  }

  return (
    <>
      <PageHeading eyebrow="MANAGER WORKSPACE" title="Employee wallets" description="Read-only view of individual employee balances and claim activity." />
      <section className="premium-metrics-grid manager-wallet-overview">
        <MetricCard label="Employees" value={wallets.length.toLocaleString('en-IN')} note="In your organization" icon={UsersGlyph} tone="blue" />
        <MetricCard label="Combined available" value={money(wallets.reduce((sum, wallet) => sum + Number(wallet.balance || 0), 0))} note="Across listed wallets" icon={WalletCards} tone="green" />
        <MetricCard label="Pending claims" value={money(wallets.reduce((sum, wallet) => sum + Number(wallet.pendingClaimsAmount || 0), 0))} note="Not yet credited" icon={Clock3} tone="gold" />
        <MetricCard label="Total received" value={money(wallets.reduce((sum, wallet) => sum + Number(wallet.totalAmountReceived || 0), 0))} note="Lifetime credits" icon={ArrowDownLeft} tone="rose" />
      </section>
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>Employee directory</strong><span>{filteredWallets.length} of {wallets.length} wallets</span></div><div className="table-filters"><label className="filter-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name or employee ID" /></label><label className="filter-select"><Filter size={14} /><PremiumSelect aria-label="Filter employee wallets by department" value={department} onChange={event => setDepartment(event.target.value)}><option>All departments</option>{departments.map(item => <option key={item}>{item}</option>)}</PremiumSelect></label></div></div>
        {!wallets.length ? <div className="premium-empty-state"><WalletCards size={23} /><strong>No employee wallets found</strong><span>There are no employee wallets available in your authorized organization scope.</span></div> : !filteredWallets.length ? <div className="premium-empty-state"><Search size={23} /><strong>No matching employees</strong><span>Adjust your search or department filter.</span></div> :
          <div className="premium-table-wrap"><table className="premium-table manager-wallet-table"><thead><tr><th>Employee</th><th>Employee ID</th><th>Available balance</th><th>Pending claims</th><th>Total received</th><th>Total spent</th><th /></tr></thead><tbody>
            {filteredWallets.map(wallet => <tr key={wallet.employeeId} className="manager-wallet-row" tabIndex={0} onClick={() => onSelectEmployee(String(wallet.employeeId))} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectEmployee(String(wallet.employeeId)) } }}>
              <td data-label="Employee"><span className="employee-table-cell"><Initials name={wallet.employeeName} /><span><strong>{wallet.employeeName}</strong><small>{wallet.department || 'Employee'}</small></span></span></td>
              <td data-label="Employee ID" className="muted-cell">{wallet.employeeCode || wallet.employeeId}</td>
              <td data-label="Available balance" className="amount-cell">{money(wallet.balance)}</td>
              <td data-label="Pending claims"><span className="manager-pending-amount">{money(wallet.pendingClaimsAmount)} <small>({wallet.pendingClaimsCount || 0})</small></span></td>
              <td data-label="Total received" className="manager-credit-cell">{money(wallet.totalAmountReceived)}</td>
              <td data-label="Total spent" className="manager-debit-cell">{money(wallet.totalAmountSpent)}</td>
              <td data-label="Details"><span className="manager-wallet-open">View wallet <ArrowRight size={13} /></span></td>
            </tr>)}
          </tbody></table></div>}
      </section>
      <p className="manager-readonly-note"><ShieldCheck size={14} /> Wallets are read-only here. Employee funds are credited only after final approval and debited by verified settlements.</p>
    </>
  )
}

function UsersGlyph() {
  return <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
}

export function NotificationsPage({ notifications, unreadCount, onOpen, onMarkAllRead }) {
  const orderedNotifications = [...notifications].sort((a, b) =>
    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
  return (
    <>
      <PageHeading eyebrow="WORKSPACE UPDATES" title="Notifications" description="Your complete notification history, newest first." actions={unreadCount > 0 && <button type="button" className="premium-button button-outline notification-mark-read" onClick={onMarkAllRead}>Mark all as read</button>} />
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>All notifications</strong><span>{orderedNotifications.length} total · {unreadCount} unread</span></div></div>
        {orderedNotifications.length === 0 ? <div className="premium-empty-state"><Bell size={23} /><strong>No notifications yet</strong><span>New approval and payment updates will appear here.</span></div> :
          <div className="premium-notification-list">{orderedNotifications.map(notification => (
            <button type="button" className={`premium-notification-row ${notification.readAt ? '' : 'unread'}`} key={notification.id} onClick={() => onOpen(notification)}>
              <span className={`notification-symbol ${notification.status === 'APPROVED' ? 'approved' : notification.status === 'RETURNED_TO_EMPLOYEE' ? 'rejected' : 'pending'}`}><Bell size={16} /></span>
              <span className="notification-row-copy">
                <strong>{notification.title}</strong>
                <small className="notification-message">{notification.employeeName}: {notification.purpose}</small>
                <small>Request {notification.requestId} · {money(notification.amount)} · {String(notification.status).replace(/_/g, ' ')} · {notification.approvalLevel === 'COMPLETED' ? 'Final approval' : `${notification.approvalLevel} approval`}</small>
              </span>
              <time>{new Date(notification.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
              {!notification.readAt && <i className="unread-dot" />}
              <span className="notification-read-state">{notification.readAt ? 'Read' : 'Unread'}</span>
              <ArrowRight size={15} />
            </button>
          ))}</div>}
      </section>
    </>
  )
}

export function ProfilePage({ user }) {
  return (
    <>
      <PageHeading eyebrow="ACCOUNT" title="User profile" description="Your identity and access in the Acme Corporation workspace." />
      <div className="profile-layout">
        <section className="premium-card profile-card">
          <div className="profile-cover"><span className="profile-large-avatar">{String(user.displayName || user.username).split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span></div>
          <div className="profile-details"><span className="premium-eyebrow">WORKSPACE MEMBER</span><h2>{user.displayName}</h2><p>{user.username}</p><span className="role-pill"><ShieldCheck size={13} />{roleLabel(user.role)}</span></div>
          <div className="profile-detail-list"><div><small>Account email</small><strong>{user.username}</strong></div><div><small>Role access</small><strong>{roleLabel(user.role)}</strong></div><div><small>Employee record</small><strong>{user.employeeId || 'Workspace-wide access'}</strong></div>{user.employeeDepartment && <div><small>Department</small><strong>{user.employeeDepartment}</strong></div>}</div>
        </section>
        <aside className="premium-card profile-access-card"><span className="premium-round-icon"><ShieldCheck size={17} /></span><span className="premium-eyebrow">ACCESS CONTROL</span><h2>Role-based workspace</h2><p>Your role determines the screens, requests, and financial resources available to you. Employee wallet and request data remain scoped to your employee record.</p><div className="access-assurance"><i />Authenticated session active</div></aside>
      </div>
    </>
  )
}

export function SettingsPage({ user, users, employees, organization, onCreateUser, onCreateEmployee }) {
  const [tab, setTab] = React.useState('Workspace')
  const [showUserForm, setShowUserForm] = React.useState(false)
  const [showEmployeeForm, setShowEmployeeForm] = React.useState(false)
  const [userForm, setUserForm] = React.useState({ username: '', displayName: '', password: '', role: 'FINANCE', employeeId: '' })
  const [employeeForm, setEmployeeForm] = React.useState({ name: '', employeeCode: '', department: 'Finance' })
  const [busy, setBusy] = React.useState(false)
  const [formError, setFormError] = React.useState('')
  const submitUser = async event => {
    event.preventDefault()
    setBusy(true); setFormError('')
    try { await onCreateUser(userForm); setUserForm({ username: '', displayName: '', password: '', role: 'FINANCE', employeeId: '' }); setShowUserForm(false) }
    catch (error) { setFormError(error.message) } finally { setBusy(false) }
  }
  const submitEmployee = async event => {
    event.preventDefault()
    setBusy(true); setFormError('')
    try { await onCreateEmployee(employeeForm); setEmployeeForm({ name: '', employeeCode: '', department: 'Finance' }); setShowEmployeeForm(false) }
    catch (error) { setFormError(error.message) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeading eyebrow="ADMINISTRATION" title="Settings & access" description="Workspace overview, people, and role-based account administration." />
      <div className="settings-tabs" role="tablist">
        {['Workspace', 'Users', 'Employees'].map(item => <button type="button" role="tab" aria-selected={tab === item} className={tab === item ? 'selected' : ''} key={item} onClick={() => { setTab(item); setFormError('') }}>{item}</button>)}
      </div>
      {tab === 'Workspace' && <div className="settings-grid">
        <section className="premium-card setting-detail"><span className="premium-round-icon"><BriefcaseBusiness size={17} /></span><span className="premium-eyebrow">ORGANIZATION</span><h2>{organization?.name || 'Acme Corporation'}</h2><div className="setting-row"><span>Workspace status</span><strong className="active-state"><i />{organization?.status || 'Active'}</strong></div><div className="setting-row"><span>Registration number</span><strong>{organization?.registrationNo || '—'}</strong></div><div className="setting-row"><span>Signed in as</span><strong>{roleLabel(user.role)}</strong></div></section>
        <section className="premium-card setting-detail"><span className="premium-round-icon"><CircleDollarSign size={17} /></span><span className="premium-eyebrow">PREMIUM INTERFACE</span><h2>Premium UI v{PREMIUM_UI_VERSION}</h2><p>Independent Premium interface using the existing PayFlow authentication, API, and approval workflows.</p><div className="setting-row"><span>Application interface</span><strong>Premium</strong></div><div className="setting-row"><span>Classic interface</span><a href="/">Open Classic UI <ArrowRight size={13} /></a></div><div className="premium-feature-history"><strong>Feature history</strong>{PREMIUM_UI_CHANGELOG.map(release => <div key={release.version}><span>v{release.version}</span><span>{release.features.join(', ')}</span></div>)}</div></section>
      </div>}
      {tab === 'Users' && <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>Workspace users</strong><span>{users.length} accounts</span></div><button type="button" className="premium-button button-primary" onClick={() => { setShowUserForm(current => !current); setFormError('') }}><Plus size={15} /> Add user</button></div>
        {showUserForm && <form className="inline-admin-form" onSubmit={submitUser}>
          <label className="premium-field"><span>Full name</span><input required value={userForm.displayName} onChange={event => setUserForm({ ...userForm, displayName: event.target.value })} /></label>
          <label className="premium-field"><span>Work email</span><input required type="email" value={userForm.username} onChange={event => setUserForm({ ...userForm, username: event.target.value })} /></label>
          <label className="premium-field"><span>Temporary password</span><input required type="password" minLength={10} maxLength={72} value={userForm.password} onChange={event => setUserForm({ ...userForm, password: event.target.value })} /></label>
          <label className="premium-field"><span>Role</span><PremiumSelect value={userForm.role} onChange={event => setUserForm({ ...userForm, role: event.target.value, employeeId: '' })}><option value="FINANCE">Finance</option><option value="MANAGER">Manager</option><option value="EMPLOYEE">Employee</option><option value="ADMIN">Administrator</option></PremiumSelect></label>
          {userForm.role !== 'ADMIN' && <label className="premium-field"><span>Employee record</span><PremiumSelect required value={userForm.employeeId} onChange={event => setUserForm({ ...userForm, employeeId: event.target.value })}><option value="">Choose employee</option>{employees.map(employee => <option value={employee.id} key={employee.id}>{employee.name} · {employee.employeeCode}</option>)}</PremiumSelect></label>}
          {formError && <p className="premium-form-error" role="alert">{formError}</p>}
          <div className="inline-form-actions"><button className="premium-button button-quiet" type="button" onClick={() => setShowUserForm(false)}>Cancel</button><button className="premium-button button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create user'}</button></div>
        </form>}
        <div className="admin-people-list">{users.map(account => <div className="admin-person" key={account.id}><Initials name={account.displayName} /><span><strong>{account.displayName}</strong><small>{account.username}</small></span><span className="role-pill">{roleLabel(account.role)}</span><small>{account.employeeName || 'Workspace access'}</small></div>)}</div>
      </section>}
      {tab === 'Employees' && <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>Employee directory</strong><span>{employees.length} profiles</span></div><button type="button" className="premium-button button-primary" onClick={() => { setShowEmployeeForm(current => !current); setFormError('') }}><Plus size={15} /> Add employee</button></div>
        {showEmployeeForm && <form className="inline-admin-form" onSubmit={submitEmployee}>
          <label className="premium-field"><span>Full name</span><input required value={employeeForm.name} onChange={event => setEmployeeForm({ ...employeeForm, name: event.target.value })} /></label>
          <label className="premium-field"><span>Employee code</span><input required value={employeeForm.employeeCode} onChange={event => setEmployeeForm({ ...employeeForm, employeeCode: event.target.value })} /></label>
          <label className="premium-field"><span>Department</span><input required value={employeeForm.department} onChange={event => setEmployeeForm({ ...employeeForm, department: event.target.value })} /></label>
          {formError && <p className="premium-form-error" role="alert">{formError}</p>}
          <div className="inline-form-actions"><button className="premium-button button-quiet" type="button" onClick={() => setShowEmployeeForm(false)}>Cancel</button><button className="premium-button button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create employee'}</button></div>
        </form>}
        <div className="admin-people-list">{employees.map(employee => <div className="admin-person" key={employee.id}><Initials name={employee.name} /><span><strong>{employee.name}</strong><small>{employee.employeeCode}</small></span><span className="role-pill">{employee.department || 'Employee'}</span><small>{employee.bankStatus || 'Profile active'}</small></div>)}</div>
      </section>}
    </>
  )
}

export function EmployeesPage({ employees, canCreate, onCreate }) {
  const [showForm, setShowForm] = React.useState(false)
  const [form, setForm] = React.useState({ name: '', employeeCode: '', department: 'Finance' })
  const [error, setError] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError('')
    try { await onCreate(form); setForm({ name: '', employeeCode: '', department: 'Finance' }); setShowForm(false) }
    catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }
  return (
    <>
      <PageHeading eyebrow="PEOPLE & ACCESS" title="Employees" description="Employee directory and identity links used by requests and individual wallets." actions={canCreate && <button type="button" className="premium-button button-primary" onClick={() => setShowForm(current => !current)}><Plus size={15} /> Add employee</button>} />
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>Employee directory</strong><span>{employees.length} profiles</span></div></div>
        {showForm && <form className="inline-admin-form" onSubmit={submit}>
          <label className="premium-field"><span>Full name</span><input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
          <label className="premium-field"><span>Employee code</span><input required value={form.employeeCode} onChange={event => setForm({ ...form, employeeCode: event.target.value })} /></label>
          <label className="premium-field"><span>Department</span><input required value={form.department} onChange={event => setForm({ ...form, department: event.target.value })} /></label>
          {error && <p className="premium-form-error" role="alert">{error}</p>}
          <div className="inline-form-actions"><button type="button" className="premium-button button-quiet" onClick={() => setShowForm(false)}>Cancel</button><button className="premium-button button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create employee'}</button></div>
        </form>}
        <div className="admin-people-list">{employees.map(employee => <div className="admin-person" key={employee.id}><Initials name={employee.name} /><span><strong>{employee.name}</strong><small>{employee.employeeCode}</small></span><span className="role-pill">{employee.department || 'Employee'}</span><small>{employee.bankStatus || 'Profile active'}</small></div>)}</div>
      </section>
    </>
  )
}export function UserMasterPage({ users, employees, onCreate, onUpdate }) {
  const [showForm, setShowForm] = React.useState(false)
  const [editingId, setEditingId] = React.useState(null)
  const emptyForm = { username: '', displayName: '', password: '', role: 'FINANCE', employeeId: '' }
  const [form, setForm] = React.useState(emptyForm)
  const [error, setError] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const openCreate = () => { setEditingId(null); setForm(emptyForm); setError(''); setShowForm(true) }
  const openEdit = account => { setEditingId(account.id); setForm({ username: account.username || '', displayName: account.displayName || '', password: '', role: account.role || 'FINANCE', employeeId: account.employeeId ? String(account.employeeId) : '' }); setError(''); setShowForm(true) }
  const closeForm = () => { setShowForm(false); setEditingId(null); setError('') }
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const payload = { username: form.username.trim(), displayName: form.displayName.trim(), role: form.role, employeeId: form.role === 'ADMIN' ? null : form.employeeId || null }
      if (form.password) payload.password = form.password
      if (editingId) await onUpdate(editingId, payload)
      else await onCreate({ ...payload, password: form.password })
      closeForm()
    } catch (failure) { setError(failure.message || 'Unable to save user') } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeading eyebrow="PEOPLE & ACCESS" title="User Master" description="Create, update, and manage workspace user accounts." actions={<button type="button" className="premium-button button-primary" onClick={openCreate}><Plus size={15} /> Add user</button>} />
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>User accounts</strong><span>{users.length} users</span></div></div>
        {showForm && <form className="inline-admin-form" onSubmit={submit}>
          <label className="premium-field"><span>Full name</span><input required value={form.displayName} onChange={event => setForm({ ...form, displayName: event.target.value })} /></label>
          <label className="premium-field"><span>Work email</span><input required type="email" value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} /></label>
          <label className="premium-field"><span>{editingId ? 'New password (optional)' : 'Temporary password'}</span><input type="password" required={!editingId} minLength={10} maxLength={72} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} /></label>
          <label className="premium-field"><span>Role</span><PremiumSelect value={form.role} onChange={event => setForm({ ...form, role: event.target.value, employeeId: '' })}><option value="FINANCE">Finance</option><option value="MANAGER">Manager</option><option value="EMPLOYEE">Employee</option><option value="ADMIN">Administrator</option></PremiumSelect></label>
          {form.role !== 'ADMIN' && <label className="premium-field"><span>Employee record</span><PremiumSelect required value={form.employeeId} onChange={event => setForm({ ...form, employeeId: event.target.value })}><option value="">Choose employee</option>{employees.map(employee => <option value={employee.id} key={employee.id}>{employee.name} · {employee.employeeCode}</option>)}</PremiumSelect></label>}
          {error && <p className="premium-form-error" role="alert">{error}</p>}
          <div className="inline-form-actions"><button type="button" className="premium-button button-quiet" onClick={closeForm}>Cancel</button><button className="premium-button button-primary" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Update user' : 'Create user'}</button></div>
        </form>}
        <div className="admin-people-list">{users.map(account => <div className="admin-person user-master-row" key={account.id}><Initials name={account.displayName} /><span><strong>{account.displayName}</strong><small>{account.username}</small></span><span className="role-pill">{roleLabel(account.role)}</span><small>{account.employeeName || 'Workspace access'}</small><button type="button" className="premium-button button-outline button-small" onClick={() => openEdit(account)}>Edit</button></div>)}</div>
      </section>
    </>
  )
}export function SettlementsPage({ settlements, requests, onCreate, onVerify, onUploadDocument, canVerify, canAddDocuments, busy }) {
  const approved = requests.filter(request => request.status === 'APPROVED')
  const [selectedRequest, setSelectedRequest] = React.useState('')
  const [actualAmount, setActualAmount] = React.useState('')
  const [error, setError] = React.useState('')
  const [verifyingId, setVerifyingId] = React.useState('')
  const [verificationErrors, setVerificationErrors] = React.useState({})
  const [uploadingId, setUploadingId] = React.useState('')
  const [documentErrors, setDocumentErrors] = React.useState({})
  const submit = async event => {
    event.preventDefault()
    if (!selectedRequest || actualAmount.trim() === '' || !Number.isFinite(Number(actualAmount)) || Number(actualAmount) < 0) { setError('Select an approved request and enter a valid settlement amount.'); return }
    setError('')
    await onCreate({ requestId: selectedRequest, actualAmount: Number(actualAmount) })
    setSelectedRequest(''); setActualAmount('')
  }
  const verify = async settlementId => {
    setVerifyingId(String(settlementId))
    setVerificationErrors(current => ({ ...current, [settlementId]: '' }))
    try {
      await onVerify(settlementId)
    } catch (failure) {
      setVerificationErrors(current => ({
        ...current,
        [settlementId]: failure.message || 'Unable to verify settlement. Please try again.',
      }))
    } finally {
      setVerifyingId('')
    }
  }
  const uploadDocument = async (settlementId, file) => {
    setUploadingId(String(settlementId))
    setDocumentErrors(current => ({ ...current, [settlementId]: '' }))
    try {
      await onUploadDocument(settlementId, file)
    } catch (failure) {
      setDocumentErrors(current => ({ ...current, [settlementId]: failure.message || 'Unable to upload document.' }))
      throw failure
    } finally {
      setUploadingId('')
    }
  }
  return (
    <>
      <PageHeading eyebrow="EXPENSE RECONCILIATION" title="Settlements" description="Reconcile approved advances and record verified wallet debits." />
      {approved.length > 0 && <form className="premium-card settlement-form" onSubmit={submit}>
        <div className="table-title"><strong>Record a settlement</strong><span>Only approved advances can be reconciled.</span></div>
        <div className="settlement-fields"><label className="premium-field"><span>Approved request</span><PremiumSelect value={selectedRequest} onChange={event => setSelectedRequest(event.target.value)}><option value="">Select a request</option>{approved.map(request => <option key={request.id} value={request.id}>{request.employeeName} · {request.id} · {money(request.amount)}</option>)}</PremiumSelect></label><label className="premium-field"><span>Actual expense</span><div className="premium-amount-input"><span>₹</span><input type="number" min="0" step="0.01" value={actualAmount} onChange={event => setActualAmount(event.target.value)} placeholder="0.00" required /></div></label><button type="submit" className="premium-button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Submit settlement'}</button></div>
        {error && <p className="premium-form-error">{error}</p>}
      </form>}
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>Settlement register</strong><span>{settlements.length} records</span></div></div>
        {!settlements.length ? <div className="premium-empty-state"><FileClock size={23} /><strong>No settlements yet</strong><span>Submitted expense reconciliations will be tracked here.</span></div> :
          <div className="premium-table-wrap"><table className="premium-table"><thead><tr><th>Request</th><th>Employee</th><th>Advance</th><th>Actual expense</th><th>Submitted</th><th>Status</th><th /></tr></thead><tbody>
            {settlements.map(settlement => {
              const request = settlement.request || {}
              const settled = String(settlement.status).toLowerCase() === 'verified' || String(settlement.status).toLowerCase() === 'settled'
              return <tr key={settlement.id}><td><span className="request-purpose">{request.purpose || 'Expense settlement'}</span><small className="request-id">{request.id || settlement.id}</small></td><td><span className="employee-table-cell"><Initials name={request.employeeName} /><strong>{request.employeeName || 'Employee'}</strong></span></td><td className="amount-cell">{money(request.amount)}</td><td className="amount-cell">{money(settlement.actualAmount)}</td><td className="muted-cell">{settlement.submittedAt ? new Date(settlement.submittedAt).toLocaleDateString() : '—'}</td><td><StatusTag value={settlement.status} /></td><td><SettlementDocumentLinks settlement={settlement} onUpload={canAddDocuments ? uploadDocument : undefined} uploading={uploadingId === String(settlement.id)} error={documentErrors[settlement.id]} />{settled ? <span className="history-indicator"><Check size={13} /> Verified</span> : canVerify ? <><button type="button" className="premium-button button-small button-primary" onClick={() => verify(settlement.id)} disabled={busy || verifyingId !== ''}>{verifyingId === String(settlement.id) ? <><RefreshCw size={13} className="verification-spinner" /> Verifying…</> : 'Verify'}</button>{verificationErrors[settlement.id] && <small className="verification-error" role="alert">{verificationErrors[settlement.id]}</small>}</> : <span className="history-indicator"><Clock3 size={13} /> Finance verification required</span>}</td></tr>
            })}
          </tbody></table></div>}
      </section>
    </>
  )
}

export function MyExpenseClaimsPage({ user, requests, settlements, onCreate, onUploadDocument, busy }) {
  const [selectedRequest, setSelectedRequest] = React.useState('')
  const [actualAmount, setActualAmount] = React.useState('')
  const [file, setFile] = React.useState(null)
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false)
  const [draftFile, setDraftFile] = React.useState(null)
  const [error, setError] = React.useState('')
  const [uploadingId, setUploadingId] = React.useState('')
  const [documentErrors, setDocumentErrors] = React.useState({})
  const employeeRequests = requests.filter(request =>
    String(request.employeeId) === String(user.employeeId))
  const claimedRequestIds = new Set(settlements.map(settlement => String(settlement.request?.id)))
  const eligibleRequests = employeeRequests.filter(request =>
    request.status === 'APPROVED' && !claimedRequestIds.has(String(request.id)))

  const submit = async event => {
    event.preventDefault()
    if (!selectedRequest || !Number.isFinite(Number(actualAmount)) || Number(actualAmount) < 0) {
      setError('Select an approved advance and enter a valid expense amount.')
      return
    }
    if (!file) {
      setError('Upload a supporting document before submitting the claim.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Documents must be 10 MB or smaller.')
      return
    }
    setError('')
    try {
      await onCreate({ requestId: selectedRequest, actualAmount: Number(actualAmount), file })
      setSelectedRequest('')
      setActualAmount('')
      setFile(null)
      setDraftFile(null)
    } catch (failure) {
      setError(failure.message || 'Unable to submit the claim. Please try again.')
    }
  }

  const downloadFile = selectedFile => {
    if (!selectedFile) return
    const url = URL.createObjectURL(selectedFile)
    const link = document.createElement('a')
    link.href = url
    link.download = selectedFile.name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const uploadDocument = async (settlementId, selectedDocument) => {
    setUploadingId(String(settlementId))
    setDocumentErrors(current => ({ ...current, [settlementId]: '' }))
    try {
      await onUploadDocument(settlementId, selectedDocument)
    } catch (failure) {
      setDocumentErrors(current => ({ ...current, [settlementId]: failure.message || 'Unable to upload document.' }))
      throw failure
    } finally {
      setUploadingId('')
    }
  }

  return (
    <>
      <PageHeading eyebrow="EMPLOYEE FINANCE" title="My expense claims" description="Submit actual expenses against your approved advances and follow their verification status." />
      {!user.employeeId && <div className="premium-page-error" role="alert"><ShieldCheck size={16} /><span>Your account is not linked to an employee record. Contact your administrator to enable personal claims.</span></div>}
      {eligibleRequests.length > 0 && <form className="premium-card settlement-form my-expense-claim-form" onSubmit={submit}>
        <div className="table-title"><strong>Submit an expense claim</strong><span>Only your finally approved advances are eligible.</span></div>
        <div className="settlement-fields">
          <label className="premium-field"><span>Approved advance</span><PremiumSelect value={selectedRequest} onChange={event => setSelectedRequest(event.target.value)} required><option value="">Select an advance</option>{eligibleRequests.map(request => <option key={request.id} value={request.id}>{request.purpose} · {request.id} · {money(request.amount)}</option>)}</PremiumSelect></label>
          <label className="premium-field"><span>Actual expense</span><div className="premium-amount-input"><span>₹</span><input type="number" min="0" step="0.01" value={actualAmount} onChange={event => setActualAmount(event.target.value)} placeholder="0.00" required /></div></label>
          <div className="premium-field claim-document-field"><span>Supporting document <em>Required · PDF, JPG, PNG · up to 10 MB</em></span>
            <div className="claim-document-actions">
              <button type="button" className="table-icon-action" title="Upload supporting document" aria-label="Upload supporting document" disabled={busy}
                onClick={() => { setDraftFile(file); setUploadDialogOpen(true) }}><Upload size={15} /></button>
              <button type="button" className="table-icon-action" title={file ? `Download ${file.name}` : 'Select a document to enable download'} aria-label="Download selected document" disabled={!file}
                onClick={() => downloadFile(file)}><Download size={15} /></button>
              <span className="claim-document-name">{file?.name || 'No document selected'}</span>
            </div>
          </div>
          <button type="submit" className="premium-button button-primary" disabled={busy || !user.employeeId}>{busy ? 'Submitting…' : 'Submit claim'}</button>
        </div>
        {error && <p className="premium-form-error" role="alert">{error}</p>}
      </form>}
      <section className="premium-card">
        <div className="table-toolbar"><div className="table-title"><strong>My claim history</strong><span>{settlements.length} claims</span></div></div>
        {!settlements.length ? <div className="premium-empty-state"><FileClock size={23} /><strong>No expense claims yet</strong><span>Claims submitted for your approved advances will appear here.</span></div> :
          <div className="premium-table-wrap"><table className="premium-table"><thead><tr><th>Request</th><th>Advance amount</th><th>Actual expense</th><th>Submitted</th><th>Status</th></tr></thead><tbody>
            {settlements.map(settlement => <tr key={settlement.id}>
              <td><span className="request-purpose">{settlement.request?.purpose || 'Expense claim'}</span><small className="request-id">{settlement.request?.id || settlement.id}</small></td>
              <td className="amount-cell">{money(settlement.request?.amount)}</td>
              <td className="amount-cell">{money(settlement.actualAmount)}</td>
              <td className="muted-cell">{settlement.submittedAt ? new Date(settlement.submittedAt).toLocaleDateString() : '—'}</td>
              <td><StatusTag value={settlement.status} /><SettlementDocumentLinks settlement={settlement} onUpload={uploadDocument}
                uploading={uploadingId === String(settlement.id)} error={documentErrors[settlement.id]} /></td>
            </tr>)}
          </tbody></table></div>}
      </section>
      {uploadDialogOpen && <div className="premium-overlay" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setUploadDialogOpen(false) }}>
        <form className="premium-dialog" onSubmit={event => {
          event.preventDefault()
          if (!draftFile) return
          setFile(draftFile)
          setError('')
          setUploadDialogOpen(false)
        }} role="dialog" aria-modal="true" aria-labelledby="claim-upload-title">
          <header className="premium-dialog-header">
            <span className="dialog-symbol neutral"><Upload size={18} /></span>
            <div><small>EXPENSE CLAIM</small><h2 id="claim-upload-title">Upload supporting document</h2></div>
            <button type="button" className="premium-icon-button" onClick={() => setUploadDialogOpen(false)} disabled={busy} aria-label="Close upload dialog"><X size={17} /></button>
          </header>
          <label className="premium-field"><span>Choose a document <em>PDF, JPG, PNG · up to 10 MB</em></span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required disabled={busy}
              onChange={event => setDraftFile(event.target.files?.[0] || null)} />
          </label>
          {draftFile && <p className="settlement-selected-file"><Paperclip size={13} />{draftFile.name}</p>}
          <p className="claim-upload-note">The document will be uploaded with your claim when you submit it.</p>
          <footer className="premium-dialog-actions">
            <button type="button" className="premium-button button-quiet" onClick={() => setUploadDialogOpen(false)} disabled={busy}>Cancel</button>
            <button type="submit" className="premium-button button-primary" disabled={busy || !draftFile}>Attach document</button>
          </footer>
        </form>
      </div>}
    </>
  )
}

function getGreeting() {
  const hour = new Date().getHours()
  return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
}
