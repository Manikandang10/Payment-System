import React from 'react'
import { ArrowRight, Check, Clock3, MessageSquareText, X } from 'lucide-react'

export function ApprovalDialog({ decision, onChange, onClose, onConfirm, busy }) {
  if (!decision) return null
  const isApproval = decision.action === 'approve'
  const request = decision.request
  const initials = String(request.employeeName || '').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div className="premium-overlay" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="premium-dialog" role="dialog" aria-modal="true" aria-labelledby="decision-title">
        <header className="premium-dialog-header">
          <span className={`dialog-symbol ${isApproval ? 'success' : 'danger'}`}>{isApproval ? <Check size={19} /> : <X size={19} />}</span>
          <div><small>{request.approvalStage || 'Manager'} approval level</small><h2 id="decision-title">{isApproval ? 'Approve request' : 'Return to employee'}</h2></div>
          <button type="button" className="premium-icon-button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button>
        </header>
        <div className="decision-summary">
          <span className="premium-user-avatar">{initials}</span>
          <div className="decision-owner"><small>REQUESTED BY</small><strong>{request.employeeName}</strong></div>
          <div className="decision-amount"><small>AMOUNT</small><strong>{formatCurrency(request.amount)}</strong></div>
          <div className="decision-purpose"><small>BUSINESS PURPOSE</small><p>{request.purpose}</p></div>
        </div>
        {!isApproval && <p className="dialog-guidance">The employee will be asked to review your comment and resubmit the request.</p>}
        <label className="premium-field">
          <span>{isApproval ? 'Approval comment' : 'Rejection comment'} <em>{isApproval ? 'Optional' : 'Required'}</em></span>
          <textarea rows={4} maxLength={2000} value={decision.comment} onChange={event => onChange(event.target.value)} placeholder={isApproval ? 'Add an optional note to the approval history' : 'Explain what needs to be changed'} />
          <small>{isApproval ? 'You can approve without adding a comment.' : 'This comment will be saved in the approval history.'}</small>
        </label>
        <footer className="premium-dialog-actions">
          <button type="button" className="premium-button button-quiet" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={`premium-button ${isApproval ? 'button-primary' : 'button-danger'}`} onClick={onConfirm} disabled={busy || (!isApproval && !decision.comment.trim())}>
            {isApproval ? <Check size={16} /> : <ArrowRight size={16} />}{busy ? 'Saving…' : isApproval ? 'Confirm approval' : 'Return request'}
          </button>
        </footer>
      </section>
    </div>
  )
}

export function ResubmitDialog({ request, comment, onComment, onClose, onSubmit, busy }) {
  if (!request) return null
  return (
    <div className="premium-overlay" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <section className="premium-dialog" role="dialog" aria-modal="true" aria-labelledby="resubmit-title">
        <header className="premium-dialog-header">
          <span className="dialog-symbol success"><ArrowRight size={19} /></span>
          <div><small>EMPLOYEE RESPONSE</small><h2 id="resubmit-title">Resubmit request</h2></div>
          <button type="button" className="premium-icon-button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button>
        </header>
        <div className="resubmit-summary"><strong>{request.employeeName} · {formatCurrency(request.amount)}</strong><span>{request.purpose}</span></div>
        <label className="premium-field">
          <span>Comment <em>Required</em></span>
          <textarea rows={4} maxLength={2000} value={comment} onChange={event => onComment(event.target.value)} placeholder="Add a note for the approver" />
          <small>This note will appear in the request comment history.</small>
        </label>
        <footer className="premium-dialog-actions">
          <button type="button" className="premium-button button-quiet" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="premium-button button-primary" onClick={onSubmit} disabled={busy || !comment.trim()}>{busy ? 'Resubmitting…' : 'Submit and resubmit'}</button>
        </footer>
      </section>
    </div>
  )
}

export function CommentDialog({ request, onClose }) {
  if (!request) return null
  const comments = [...(request.approvalComments || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return (
    <div className="premium-overlay" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="premium-dialog premium-comments-dialog" role="dialog" aria-modal="true" aria-labelledby="comments-title">
        <header className="premium-dialog-header">
          <span className="dialog-symbol neutral"><MessageSquareText size={18} /></span>
          <div><small>REQUEST · {request.id}</small><h2 id="comments-title">Approval history</h2></div>
          <button type="button" className="premium-icon-button" onClick={onClose} aria-label="Close history"><X size={17} /></button>
        </header>
        <div className="approval-timeline">
          {comments.length === 0 ? <p className="premium-empty">No comments have been recorded for this request.</p> : comments.map((comment, index) => (
            <article className={`timeline-event ${comment.rejection ? 'event-rejected' : ''}`} key={`${comment.approvalLevel}-${comment.createdAt}-${index}`}>
              <span className="timeline-node">{comment.rejection ? <X size={13} /> : <Check size={13} />}</span>
              <div className="timeline-card">
                <header><strong>{comment.approvalLevel === 'EMPLOYEE' ? 'Employee resubmission' : `${comment.approvalLevel} · ${comment.rejection ? 'Returned' : 'Approved'}`}</strong><time><Clock3 size={12} />{new Date(comment.createdAt).toLocaleString()}</time></header>
                <p>{comment.comment}</p>
                <small>{comment.approverName}</small>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export function FundingDialog({ onClose, onSubmit, busy }) {
  const [amount, setAmount] = React.useState('')
  const [reference, setReference] = React.useState('')
  const [error, setError] = React.useState('')
  const submit = async event => {
    event.preventDefault()
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    setError('')
    await onSubmit({ amount: Number(amount), reference: reference.trim() || 'MANUAL-FUNDING' })
  }
  return (
    <div className="premium-overlay" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <form className="premium-dialog" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="funding-title">
        <header className="premium-dialog-header">
          <span className="dialog-symbol success"><ArrowRight size={19} /></span>
          <div><small>WALLET OPERATIONS</small><h2 id="funding-title">Add organization funds</h2></div>
          <button type="button" className="premium-icon-button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button>
        </header>
        <label className="premium-field"><span>Funding amount <em>Required</em></span><div className="premium-amount-input"><span>₹</span><input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} placeholder="0.00" required /></div></label>
        <label className="premium-field"><span>Bank reference</span><input value={reference} onChange={event => setReference(event.target.value)} placeholder="UTR or transfer reference" /></label>
        {error && <p className="premium-form-error">{error}</p>}
        <footer className="premium-dialog-actions">
          <button type="button" className="premium-button button-quiet" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="premium-button button-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit funding'}</button>
        </footer>
      </form>
    </div>
  )
}

export function formatCurrency(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}
