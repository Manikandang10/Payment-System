async function parseResponse(response, fallback) {
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(body.message || body.error || `${fallback} (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }
  return body
}

export function createApiClient() {
  let csrfToken = ''

  const loadCsrfToken = async () => {
    const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' })
    const result = await parseResponse(response, 'Security token request failed')
    csrfToken = result.token
    return csrfToken
  }

  const request = async (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase()
    if (method !== 'GET' && !csrfToken) await loadCsrfToken()
    const response = await fetch(url, {
      ...options,
      credentials: 'same-origin',
      headers: {
        ...options.headers,
        ...(method !== 'GET' && csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {}),
      },
    })
    return parseResponse(response, 'PayFlow request failed')
  }

  return {
    loadCsrfToken,
    currentUser: () => request('/api/auth/me'),
    login: async (username, password) => {
      if (!csrfToken) await loadCsrfToken()
      return request('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
    },
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    dashboard: () => request('/api/dashboard'),
    requests: () => request('/api/requests'),
    pendingApprovals: () => request('/api/approvals/pending'),
    employees: () => request('/api/employees'),
    organizations: () => request('/api/organizations'),
    settlements: () => request('/api/settlements'),
    mySettlements: () => request('/api/settlements/mine'),
    wallets: () => request('/api/wallet/employee-wallets'),
    managedEmployeeWallets: () => request('/api/wallet/managed-employee-wallets'),
    notifications: () => request('/api/notifications'),
    markNotificationsRead: () => request('/api/notifications/read', { method: 'POST' }),
    resolveQr: payload => request('/api/qr/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload }),
    }),
    createRequest: payload => request('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    decide: (requestId, decision, comment) => request(`/api/approvals/${requestId}/${decision}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment: comment || null }),
    }),
    resubmit: (requestId, comment) => request(`/api/requests/${requestId}/resubmit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment }),
    }),
    users: () => request('/api/auth/users'),
    createUser: payload => request('/api/auth/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    updateUser: (id, payload) => request(`/api/auth/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    createEmployee: payload => request('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    createSettlement: payload => request('/api/settlements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    createMySettlement: ({ requestId, actualAmount, file }) => {
      const body = new FormData()
      body.append('requestId', requestId)
      body.append('actualAmount', String(actualAmount))
      body.append('file', file)
      return request('/api/settlements/mine', { method: 'POST', body })
    },
    uploadSettlementDocument: (settlementId, file) => {
      const body = new FormData()
      body.append('file', file)
      return request(`/api/settlements/${settlementId}/documents`, { method: 'POST', body })
    },
    verifySettlement: settlementId => request(`/api/settlements/${settlementId}/verify`, { method: 'POST' }),
    fundWallet: payload => request('/api/wallet/funding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  }
}
