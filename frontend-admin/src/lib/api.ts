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

export const backupsAPI = {
  list: () => api.get('/backups'),
  status: () => api.get('/backups/status'),
  create: (data: any) => api.post('/backups', data),
  restore: (filename: string) => api.post('/backups/restore', { filename }),
  cleanup: () => api.post('/backups/cleanup'),
  delete: (name: string) => api.delete(`/backups/${encodeURIComponent(name)}`),
  download: async (name: string) => {
    const response = await api.get(`/backups/${encodeURIComponent(name)}/download`, {
      responseType: 'blob',
    })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },
}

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
  addPoints: (id: string, params: any) => api.post(`/members/${id}/points`, null, { params }),
  getPointsLogs: (id: string, params?: any) => api.get(`/members/${id}/points/logs`, { params }),
  updateCredit: (id: string, params: any) => api.put(`/members/${id}/credit`, null, { params }),
  getCreditLogs: (id: string, params?: any) => api.get(`/members/${id}/credit/logs`, { params }),
  listDues: (params?: any) => api.get('/members/dues', { params }),
  getDues: (id: string) => api.get(`/members/${id}/dues`),
  payDue: (id: string, data: any) => api.post(`/members/${id}/dues/pay`, data),
}

export const customersAPI = {
  list: (params?: any) => api.get('/customers/', { params }),
  get: (id: string) => api.get(`/customers/${id}`),
  create: (data: any) => api.post('/customers/', data),
}

export const permissionsAPI = {
  listModules: () => api.get('/permissions/modules'),
  listRoles: () => api.get('/permissions/roles'),
  getRole: (role: string) => api.get(`/permissions/roles/${role}`),
  updateRole: (role: string, permissions: any) => api.put(`/permissions/roles/${role}`, permissions),
  resetRole: (role: string) => api.delete(`/permissions/roles/${role}`),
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
  listVariants: (productId: string) => api.get(`/products/${productId}/variants`),
  deleteVariant: (variantId: string) => api.delete(`/products/variants/${variantId}`),
  bulkCreateVariants: (productId: string, data: any) => api.post(`/products/${productId}/variants/bulk`, data),
  uoms: {
    list: (productId: string) => api.get(`/products/${productId}/uoms`),
    create: (productId: string, data: any) => api.post(`/products/${productId}/uoms`, data),
    delete: (uomId: string) => api.delete(`/products/uoms/${uomId}`),
  },
  convertUom: (params: any) => api.get('/products/convert-uom', { params }),
  bulkPriceUpdate: (data: any) => api.post('/products/bulk-price-update', data),
  bom: {
    list: (productId: string) => api.get(`/products/${productId}/bom`),
    create: (productId: string, data: any) => api.post(`/products/${productId}/bom`, data),
    delete: (bomId: string) => api.delete(`/products/bom/${bomId}`),
    check: (productId: string, quantity: number) => api.get(`/products/${productId}/bom/check`, { params: { quantity } }),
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
    hold: (data: any) => api.post('/pos/orders/hold', data),
    held: () => api.get('/pos/orders/held'),
    deleteHeld: (id: string) => api.delete(`/pos/orders/held/${id}`),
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
  serialNumbers: {
    list: (params?: any) => api.get('/inventory/serial-numbers', { params }),
    register: (data: any) => api.post('/inventory/serial-numbers', data),
    bulkRegister: (data: any) => api.post('/inventory/serial-numbers/bulk', data),
    updateStatus: (id: string, params: any) => api.put(`/inventory/serial-numbers/${id}/status`, { params }),
    check: (serialNumber: string) => api.get('/inventory/serial-numbers/check', { params: { serial_number: serialNumber } }),
  },
  cycleCounts: {
    list: (params?: any) => api.get('/inventory/cycle-counts', { params }),
    get: (id: string) => api.get(`/inventory/cycle-counts/${id}`),
    create: (data: any) => api.post('/inventory/cycle-counts', data),
    start: (id: string) => api.post(`/inventory/cycle-counts/${id}/start`),
    complete: (id: string) => api.post(`/inventory/cycle-counts/${id}/complete`),
    updateItem: (ccId: string, itemId: string, data: any) => api.put(`/inventory/cycle-counts/${ccId}/items/${itemId}`, data),
  },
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
  dashboard: () => api.get('/purchases/dashboard'),
  receipts: (poId: string) => api.get(`/purchases/${poId}/receipts`),
}

export const deliveryAPI = {
  dashboard: () => api.get('/delivery/dashboard'),
  boys: () => api.get('/delivery/boys'),
  orders: (params?: any) => api.get('/delivery/orders', { params }),
  assign: (data: any) => api.post('/delivery/assign', data),
  batchAssign: (data: any) => api.post('/delivery/batch-assign', data),
  updateStatus: (data: any) => api.post('/delivery/status', data),
  calculateCharge: (data: any) => api.post('/delivery/calculate-charge', data),
  myDeliveries: (params?: any) => api.get('/delivery/my-deliveries', { params }),
  tracking: (orderId: string) => api.get(`/delivery/tracking/${orderId}`),
  zones: {
    list: () => api.get('/delivery/zones'),
    create: (data: any) => api.post('/delivery/zones', data),
    update: (id: string, data: any) => api.put(`/delivery/zones/${id}`, data),
    delete: (id: string) => api.delete(`/delivery/zones/${id}`),
  },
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
  ltv: () => api.get('/crm/ltv'),
  churnRisk: () => api.get('/crm/churn-risk'),
  segmentsAdvanced: () => api.get('/crm/segments/advanced'),
  autoResponders: () => api.get('/crm/auto-responders'),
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
  // Accounts
  accounts: (params?: any) => api.get('/accounting/accounts', { params }),
  getAccount: (id: string) => api.get(`/accounting/accounts/${id}`),
  createAccount: (data: any) => api.post('/accounting/accounts', data),
  updateAccount: (id: string, data: any) => api.put(`/accounting/accounts/${id}`, data),
  deleteAccount: (id: string) => api.delete(`/accounting/accounts/${id}`),
  // Journal Entries
  journalEntries: (params?: any) => api.get('/accounting/journal-entries', { params }),
  getJournalEntry: (id: string) => api.get(`/accounting/journal-entries/${id}`),
  createJournalEntry: (data: any) => api.post('/accounting/journal-entries', data),
  updateJournalEntry: (id: string, data: any) => api.put(`/accounting/journal-entries/${id}`, data),
  deleteJournalEntry: (id: string) => api.delete(`/accounting/journal-entries/${id}`),
  reverseJournalEntry: (id: string) => api.post(`/accounting/journal-entries/${id}/reverse`),
  // Reports
  trialBalance: (params?: any) => api.get('/accounting/trial-balance', { params }),
  ledger: (accountId: string, params?: any) => api.get(`/accounting/ledger/${accountId}`, { params }),
  profitLoss: (params?: any) => api.get('/accounting/profit-loss', { params }),
  balanceSheet: (params?: any) => api.get('/accounting/balance-sheet', { params }),
  cashBook: (params?: any) => api.get('/accounting/cash-book', { params }),
  cashFlow: (params?: any) => api.get('/accounting/cash-flow', { params }),
  salesLedger: (params?: any) => api.get('/accounting/sales-ledger', { params }),
  purchaseLedger: (params?: any) => api.get('/accounting/purchase-ledger', { params }),
  agingReceivables: () => api.get('/accounting/aging-receivables'),
  agingPayables: () => api.get('/accounting/aging-payables'),
  financialRatios: () => api.get('/accounting/financial-ratios'),
  // Fiscal Years
  fiscalYears: (params?: any) => api.get('/accounting/fiscal-years', { params }),
  createFiscalYear: (data: any) => api.post('/accounting/fiscal-years', data),
  updateFiscalYear: (id: string, data: any) => api.put(`/accounting/fiscal-years/${id}`, data),
  closeFiscalYear: (id: string) => api.post(`/accounting/fiscal-years/${id}/close`),
  openFiscalYear: (id: string) => api.post(`/accounting/fiscal-years/${id}/open`),
  // Periods
  periods: (params?: any) => api.get('/accounting/periods', { params }),
  closePeriod: (id: string) => api.post(`/accounting/periods/${id}/close`),
  // Tax Rates
  taxRates: (params?: any) => api.get('/accounting/tax-rates', { params }),
  createTaxRate: (data: any) => api.post('/accounting/tax-rates', data),
  updateTaxRate: (id: string, data: any) => api.put(`/accounting/tax-rates/${id}`, data),
  deleteTaxRate: (id: string) => api.delete(`/accounting/tax-rates/${id}`),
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
  fakeSimulate: (orderId: string, gateway: string) =>
    api.post('/payments/fake-simulate', { order_id: orderId, gateway }),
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

export const promotionsAPI = {
  list: (params?: any) => api.get('/promotions/', { params }),
  get: (id: string) => api.get(`/promotions/${id}`),
  create: (data: any) => api.post('/promotions/', data),
  update: (id: string, data: any) => api.put(`/promotions/${id}`, data),
  delete: (id: string) => api.delete(`/promotions/${id}`),
  toggle: (id: string) => api.post(`/promotions/${id}/toggle`),
  validate: (cartTotal: number) => api.post('/promotions/validate', null, { params: { cart_total: cartTotal } }),
  active: () => api.get('/promotions/active'),
  tieredPricing: {
    list: (params?: any) => api.get('/promotions/tiered-pricing', { params }),
    create: (data: any) => api.post('/promotions/tiered-pricing', data),
    update: (id: string, data: any) => api.put(`/promotions/tiered-pricing/${id}`, data),
    delete: (id: string) => api.delete(`/promotions/tiered-pricing/${id}`),
  },
}

export const storefrontAPI = {
  banners: {
    list: (params?: any) => api.get('/storefront/banners', { params }),
    create: (data: any) => api.post('/storefront/banners', data),
    update: (id: string, data: any) => api.put(`/storefront/banners/${id}`, data),
    delete: (id: string) => api.delete(`/storefront/banners/${id}`),
  },
  flashSale: {
    get: () => api.get('/storefront/flash-sale'),
    create: (data: any) => api.post('/storefront/flash-sale', data),
    update: (id: string, data: any) => api.put(`/storefront/flash-sale/${id}`, data),
    delete: (id: string) => api.delete(`/storefront/flash-sale/${id}`),
    addItem: (configId: string, data: any) => api.post(`/storefront/flash-sale/${configId}/items`, data),
    updateItem: (itemId: string, data: any) => api.put(`/storefront/flash-sale/items/${itemId}`, data),
    deleteItem: (itemId: string) => api.delete(`/storefront/flash-sale/items/${itemId}`),
  },
}

export const hrAPI = {
  dashboard: () => api.get('/hr/dashboard'),
  // Departments
  departments: {
    list: (params?: any) => api.get('/hr/departments', { params }),
    get: (id: string) => api.get(`/hr/departments/${id}`),
    create: (data: any) => api.post('/hr/departments', data),
    update: (id: string, data: any) => api.put(`/hr/departments/${id}`, data),
    delete: (id: string) => api.delete(`/hr/departments/${id}`),
  },
  // Designations
  designations: {
    list: (params?: any) => api.get('/hr/designations', { params }),
    create: (data: any) => api.post('/hr/designations', data),
    update: (id: string, data: any) => api.put(`/hr/designations/${id}`, data),
    delete: (id: string) => api.delete(`/hr/designations/${id}`),
  },
  // Shifts
  shifts: {
    list: () => api.get('/hr/shifts'),
    create: (data: any) => api.post('/hr/shifts', data),
    update: (id: string, data: any) => api.put(`/hr/shifts/${id}`, data),
    delete: (id: string) => api.delete(`/hr/shifts/${id}`),
  },
  // Holidays
  holidays: {
    list: (params?: any) => api.get('/hr/holidays', { params }),
    create: (data: any) => api.post('/hr/holidays', data),
    delete: (id: string) => api.delete(`/hr/holidays/${id}`),
  },
  // Attendance Devices
  attendanceDevices: {
    list: (params?: any) => api.get('/hr/attendance-devices', { params }),
    create: (data: any) => api.post('/hr/attendance-devices', data),
    update: (id: string, data: any) => api.put(`/hr/attendance-devices/${id}`, data),
    delete: (id: string) => api.delete(`/hr/attendance-devices/${id}`),
    sync: (id: string) => api.post(`/hr/attendance-devices/${id}/sync`),
  },
  // Employees
  employees: {
    list: (params?: any) => api.get('/hr/employees', { params }),
    get: (id: string) => api.get(`/hr/employees/${id}`),
    create: (data: any) => api.post('/hr/employees', data),
    update: (id: string, data: any) => api.put(`/hr/employees/${id}`, data),
    delete: (id: string) => api.delete(`/hr/employees/${id}`),
  },
  // Attendance
  attendance: {
    list: (params?: any) => api.get('/hr/attendance', { params }),
    create: (data: any) => api.post('/hr/attendance', data),
    update: (id: string, data: any) => api.put(`/hr/attendance/${id}`, data),
    bulk: (data: any) => api.post('/hr/attendance/bulk', data),
    summary: (params?: any) => api.get('/hr/attendance/summary', { params }),
  },
  // Leave Types
  leaveTypes: {
    list: () => api.get('/hr/leave-types'),
    create: (data: any) => api.post('/hr/leave-types', data),
    update: (id: string, data: any) => api.put(`/hr/leave-types/${id}`, data),
    delete: (id: string) => api.delete(`/hr/leave-types/${id}`),
  },
  // Leave Applications
  leaveApplications: {
    list: (params?: any) => api.get('/hr/leave-applications', { params }),
    create: (data: any) => api.post('/hr/leave-applications', data),
    update: (id: string, data: any) => api.put(`/hr/leave-applications/${id}`, data),
    delete: (id: string) => api.delete(`/hr/leave-applications/${id}`),
  },
  // Salary Components
  salaryComponents: {
    list: (params?: any) => api.get('/hr/salary-components', { params }),
    create: (data: any) => api.post('/hr/salary-components', data),
    update: (id: string, data: any) => api.put(`/hr/salary-components/${id}`, data),
  },
  // Salary Structures
  salaryStructures: {
    list: (params?: any) => api.get('/hr/salary-structures', { params }),
    create: (data: any) => api.post('/hr/salary-structures', data),
    update: (id: string, data: any) => api.put(`/hr/salary-structures/${id}`, data),
    delete: (id: string) => api.delete(`/hr/salary-structures/${id}`),
  },
  // Payslips
  payslips: {
    list: (params?: any) => api.get('/hr/payslips', { params }),
    get: (id: string) => api.get(`/hr/payslips/${id}`),
    generate: (data: any) => api.post('/hr/payslips/generate', data),
    update: (id: string, data: any) => api.put(`/hr/payslips/${id}`, data),
  },
}
