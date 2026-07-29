import axios from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      if (typeof window !== 'undefined') {
        // Only bounce to login if we're not already there (avoid hijacking
        // post-login SPA navigation with a hard reload).
        if (!window.location.pathname.startsWith('/auth/')) {
          window.location.href = '/auth/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api

export const authAPI = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  loginMFA: (username: string, password: string, totpCode: string) =>
    api.post('/auth/login/mfa', { username, password, totp_code: totpCode }),
  register: (data: any) => api.post('/auth/register', data),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refresh_token: refreshToken }),
  mfa: {
    setup: (password: string) =>
      api.post('/auth/mfa/setup', null, { params: { password } }),
    enable: (totpCode: string) =>
      api.post('/auth/mfa/enable', { totp_code: totpCode }),
    disable: (totpCode: string) =>
      api.post('/auth/mfa/disable', { totp_code: totpCode }),
    status: () => api.get('/auth/mfa/status'),
    qrcode: () => api.get('/auth/mfa/qrcode', { responseType: 'blob' }),
  },
}

export const membersAPI = {
  list: (params?: any) => api.get('/members/', { params }),
  get: (id: string) => api.get(`/members/${id}`),
  create: (data: any) => api.post('/members/', data),
  update: (id: string, data: any) => api.put(`/members/${id}`, data),
  approve: (id: string) => api.post(`/members/${id}/approve`),
  addFamily: (id: string, data: any) => api.post(`/members/${id}/family`, data),
  addContribution: (id: string, data: any) =>
    api.post(`/members/${id}/contributions`, data),
  getCard: (id: string) => api.get(`/members/${id}/card`),
}

export const productsAPI = {
  list: (params?: any) => api.get('/products/', { params }),
  get: (id: string) => api.get(`/products/${id}`),
  getByBarcode: (barcode: string) => api.get(`/products/barcode/${barcode}`),
  create: (data: any) => api.post('/products/', data),
  update: (id: string, data: any) => api.put(`/products/${id}`, data),
  delete: (id: string) => api.delete(`/products/${id}`),
  uploadCSV: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/products/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  categories: {
    list: () => api.get('/products/categories'),
    create: (data: any) => api.post('/products/categories', data),
    update: (id: string, data: any) => api.put(`/products/categories/${id}`, data),
    delete: (id: string) => api.delete(`/products/categories/${id}`),
    uploadCSV: (file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      return api.post('/products/categories/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
  },
  brands: {
    list: () => api.get('/products/brands'),
    create: (data: any) => api.post('/products/brands', data),
  },
  units: {
    list: () => api.get('/products/units'),
    create: (data: any) => api.post('/products/units', data),
  },
}

export const posAPI = {
  sessions: {
    list: () => api.get('/pos/sessions'),
    create: (data: any) => api.post('/pos/sessions', data),
    close: (id: string, data: any) => api.post(`/pos/sessions/${id}/close`, data),
  },
  orders: {
    list: (params?: any) => api.get('/pos/orders', { params }),
    get: (id: string) => api.get(`/pos/orders/${id}`),
    create: (data: any) => api.post('/pos/orders', data),
    cancel: (id: string) => api.post(`/pos/orders/${id}/cancel`),
    boucher: (id: string) => api.get(`/pos/orders/${id}/boucher`),
  },
  todaySummary: () => api.get('/pos/today/summary'),
}

export const vendorsAPI = {
  list: (params?: any) => api.get('/vendors/', { params }),
  get: (id: string) => api.get(`/vendors/${id}`),
  create: (data: any) => api.post('/vendors/', data),
  update: (id: string, data: any) => api.put(`/vendors/${id}`, data),
  delete: (id: string) => api.delete(`/vendors/${id}`),
}

export const inventoryAPI = {
  warehouses: {
    list: () => api.get('/inventory/warehouses'),
    create: (data: any) => api.post('/inventory/warehouses', data),
    update: (id: string, data: any) => api.put(`/inventory/warehouses/${id}`, data),
  },
  stock: {
    list: (params?: any) => api.get('/inventory/stock', { params }),
    get: (productId: string) => api.get(`/inventory/stock/${productId}`),
  },
  stockIn: (data: any) => api.post('/inventory/stock-in', data),
  stockOut: (data: any) => api.post('/inventory/stock-out', data),
  transfer: (data: any) => api.post('/inventory/transfer', data),
  adjust: (data: any) => api.post('/inventory/adjust', data),
  reorderLevel: (data: any) => api.post('/inventory/reorder-level', data),
  movements: (params?: any) => api.get('/inventory/movements', { params }),
  batches: {
    list: (params?: any) => api.get('/inventory/batches', { params }),
    create: (data: any) => api.post('/inventory/batches', data),
  },
  lowStockAlerts: () => api.get('/inventory/low-stock-alerts'),
}

export const purchasesAPI = {
  list: (params?: any) => api.get('/purchases/', { params }),
  get: (id: string) => api.get(`/purchases/${id}`),
  create: (data: any) => api.post('/purchases/', data),
  update: (id: string, data: any) => api.put(`/purchases/${id}`, data),
  delete: (id: string) => api.delete(`/purchases/${id}`),
  submit: (id: string) => api.post(`/purchases/${id}/submit`),
  approve: (id: string) => api.post(`/purchases/${id}/approve`),
  receive: (id: string, data: any) => api.post(`/purchases/${id}/receive`, data),
  cancel: (id: string) => api.post(`/purchases/${id}/cancel`),
  vendorPerformance: () => api.get('/purchases/vendors/performance'),
  supplierComparison: (params: any) => api.get('/purchases/comparison/suppliers', { params }),
}

export const deliveryAPI = {
  dashboard: () => api.get('/delivery/dashboard'),
  boys: () => api.get('/delivery/boys'),
  orders: (params?: any) => api.get('/delivery/orders', { params }),
  assign: (data: any) => api.post('/delivery/assign', data),
  updateStatus: (data: any) => api.post('/delivery/status', data),
  calculateCharge: (data: any) => api.post('/delivery/calculate-charge', data),
  myDeliveries: (params?: any) => api.get('/delivery/my-deliveries', { params }),
}

export const crmAPI = {
  segments: () => api.get('/crm/segments'),
  campaigns: {
    list: (params?: any) => api.get('/crm/campaigns', { params }),
    create: (data: any) => api.post('/crm/campaigns', data),
    update: (id: string, data: any) => api.put(`/crm/campaigns/${id}`, data),
    send: (id: string) => api.post(`/crm/campaigns/${id}/send`),
    delete: (id: string) => api.delete(`/crm/campaigns/${id}`),
  },
  notifications: {
    list: (params?: any) => api.get('/crm/notifications', { params }),
    send: (data: any) => api.post('/crm/notifications', data),
  },
  birthdays: () => api.get('/crm/birthdays'),
  renewals: () => api.get('/crm/renewals'),
}

export const dashboardAPI = {
  summary: () => api.get('/dashboard/summary'),
  topProducts: (params?: any) => api.get('/dashboard/top-products', { params }),
  revenueChart: (params?: any) => api.get('/dashboard/revenue-chart', { params }),
  aiAsk: (query: string) => api.get('/dashboard/ai-ask', { params: { query } }),
  aiInventoryAlerts: () => api.get('/dashboard/ai/inventory-alerts'),
  aiSupplierRecs: (params?: any) => api.get('/dashboard/ai/supplier-recommendations', { params }),
  aiTrends: () => api.get('/dashboard/ai/trends'),
  aiForecast: (productId: string) => api.get(`/dashboard/ai/forecast/${productId}`),
}

export const accountingAPI = {
  seed: () => api.post('/accounting/seed'),
  accounts: (params?: any) => api.get('/accounting/accounts', { params }),
  createAccount: (data: any) => api.post('/accounting/accounts', data),
  updateAccount: (id: string, data: any) => api.put(`/accounting/accounts/${id}`, data),
  journalEntries: (params?: any) => api.get('/accounting/journal-entries', { params }),
  createJournalEntry: (data: any) => api.post('/accounting/journal-entries', data),
  trialBalance: (params?: any) => api.get('/accounting/trial-balance', { params }),
  ledger: (accountId: string, params?: any) => api.get(`/accounting/ledger/${accountId}`, { params }),
  profitLoss: (params?: any) => api.get('/accounting/profit-loss', { params }),
  balanceSheet: (params?: any) => api.get('/accounting/balance-sheet', { params }),
  cashBook: (params?: any) => api.get('/accounting/cash-book', { params }),
  salesLedger: (params?: any) => api.get('/accounting/sales-ledger', { params }),
  purchaseLedger: (params?: any) => api.get('/accounting/purchase-ledger', { params }),
}

export const usersAPI = {
  list: (params?: any) => api.get('/users/', { params }),
  get: (id: string) => api.get(`/users/${id}`),
  create: (data: any) => api.post('/users/', data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
  roles: () => api.get('/users/roles/list'),
}

export const paymentsAPI = {
  initiate: (orderId: string, gateway: string) =>
    api.post('/payments/initiate', { order_id: orderId, gateway }),
  gateways: () => api.get('/payments/gateways'),
  transactions: (params?: any) => api.get('/payments/transactions', { params }),
  banglaQR: {
    initiate: (orderId: string) =>
      api.post('/payments/bangla-qr/initiate', { order_id: orderId, gateway: 'bangla_qr' }),
    status: (trxId: string) => api.get(`/payments/bangla-qr/status/${trxId}`),
  },
  paymentStatus: (trxId: string) => api.get(`/payments/status/${trxId}`),
}

export const reportsAPI = {
  salesSummary: (params?: any) => api.get('/reports/sales/summary', { params }),
  salesByPayment: (params?: any) => api.get('/reports/sales/by-payment', { params }),
  salesDateWise: (params: any) => api.get('/reports/sales/date-wise', { params }),
  salesHourly: (params?: any) => api.get('/reports/sales/hourly', { params }),
  topSellingProducts: (params?: any) => api.get('/reports/products/top-selling', { params }),
  productSales: (params: any) => api.get('/reports/products/sales', { params }),
  productsByCategory: () => api.get('/reports/products/by-category'),
  categorySales: (params: any) => api.get('/reports/categories/sales', { params }),
  memberPurchases: (params?: any) => api.get('/reports/members/purchases', { params }),
  memberSummary: () => api.get('/reports/members/summary'),
  topMembers: (params?: any) => api.get('/reports/members/top', { params }),
  inventorySummary: () => api.get('/reports/inventory/summary'),
  stockMovements: (params?: any) => api.get('/reports/inventory/stock-movements', { params }),
  lowStockProducts: (params?: any) => api.get('/reports/products/low-stock', { params }),
  expiringProducts: (params?: any) => api.get('/reports/products/expiring', { params }),
  purchaseSummary: (params?: any) => api.get('/reports/purchases/summary', { params }),
  purchasesByVendor: (params?: any) => api.get('/reports/purchases/by-vendor', { params }),
  profitLoss: (params: any) => api.get('/reports/profit-loss', { params }),
  cashierPerformance: (params?: any) => api.get('/reports/cashier/performance', { params }),
  dailyComparison: () => api.get('/reports/daily-comparison'),
}

export const companiesAPI = {
  list: () => api.get('/companies/'),
  getDefault: () => api.get('/companies/default'),
  create: (data: any) => api.post('/companies/', data),
  update: (id: string, data: any) => api.put(`/companies/${id}`, data),
  uploadLogo: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/companies/${id}/logo`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  seed: () => api.post('/companies/seed'),
}

export const settingsAPI = {
  list: (group?: string) => api.get('/settings/', { params: group ? { group } : {} }),
  groups: () => api.get('/settings/groups'),
  create: (data: any) => api.post('/settings/', data),
  update: (key: string, data: any) => api.put(`/settings/${key}`, data),
  printers: {
    list: () => api.get('/settings/printers'),
    create: (data: any) => api.post('/settings/printers', data),
    update: (id: string, data: any) => api.put(`/settings/printers/${id}`, data),
    delete: (id: string) => api.delete(`/settings/printers/${id}`),
  },
}

export const couponsAPI = {
  list: (params?: any) => api.get('/coupons/', { params }),
  create: (data: any) => api.post('/coupons/', data),
  validate: (code: string, cartTotal?: number) =>
    api.get('/coupons/validate', { params: { code, cart_total: cartTotal || 0 } }),
  toggle: (id: string) => api.post(`/coupons/${id}/toggle`),
  delete: (id: string) => api.delete(`/coupons/${id}`),
}

export const subscriptionsAPI = {
  list: (params?: any) => api.get('/subscriptions/', { params }),
  create: (data: any) => api.post('/subscriptions/', data),
  cancel: (id: string) => api.post(`/subscriptions/${id}/cancel`),
}

export const budgetsAPI = {
  list: (params?: any) => api.get('/budgets/', { params }),
  create: (data: any) => api.post('/budgets/', data),
  variance: (fiscalYear: number, month?: number) =>
    api.get('/budgets/variance', { params: { fiscal_year: fiscalYear, month } }),
  scenarios: {
    list: () => api.get('/budgets/scenarios'),
    create: (data: any) => api.post('/budgets/scenarios', data),
    compare: (scenarioIds: string[]) =>
      api.post('/budgets/scenarios/compare', { scenario_ids: scenarioIds }),
  },
}

export const marketingAPI = {
  drips: {
    list: () => api.get('/marketing/drips'),
    create: (data: any) => api.post('/marketing/drips', data),
    delete: (id: string) => api.delete(`/marketing/drips/${id}`),
  },
}

export const currencyAPI = {
  rates: {
    list: (base?: string) => api.get('/currency/rates', { params: { base: base || 'BDT' } }),
    create: (data: any) => api.post('/currency/rates', data),
    refresh: () => api.post('/currency/rates/refresh'),
  },
  convert: (from: string, to: string, amount: number) =>
    api.get('/currency/convert', { params: { from, to, amount } }),
}

export const ediAPI = {
  parse: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/edi/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  list: () => api.get('/edi/documents'),
  get: (id: string) => api.get(`/edi/${id}`),
}

export const soc2API = {
  checklist: () => api.get('/soc2/checklist'),
  controls: (category?: string) => api.get('/soc2/controls', { params: category ? { category } : {} }),
  updateControl: (id: string, data: any) => api.put(`/soc2/controls/${id}`, data),
}

export const trackingAPI = {
  get: (orderId: string) => api.get(`/tracking/${orderId}`),
  history: (orderId: string) => api.get(`/tracking/${orderId}/history`),
}

export const insightsAPI = {
  customer360: (memberId: string) => api.get(`/insights/customer-360/${memberId}`),
  salesTrends: (params?: any) => api.get('/insights/sales-trends', { params }),
  memberSegments: () => api.get('/insights/member-segments'),
  topProducts: (params?: any) => api.get('/insights/top-products', { params }),
}
