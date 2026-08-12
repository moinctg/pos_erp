import axios from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const memberToken = localStorage.getItem('member_token')
    const customerToken = localStorage.getItem('customer_token')
    const token = memberToken || customerToken
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 500) {
      console.error('Server error:', error.response?.data || error.message)
    }
    return Promise.reject(error)
  }
)

export default api

export const storeAPI = {
  products: {
    list: (params?: any) => api.get('/ecommerce/products', { params }),
    get: (id: string) => api.get(`/ecommerce/products/${id}`),
    categories: () => api.get('/ecommerce/categories'),
    related: (id: string) => api.get(`/ecommerce/products/${id}/related`),
    reviews: (id: string) => api.get(`/ecommerce/reviews/${id}`),
    suggest: (q: string) => api.get('/ecommerce/products/suggest', { params: { q, limit: 8 } }),
    backInStock: (productId: string, email?: string) =>
      api.post(`/ecommerce/back-in-stock/${productId}`, null, { params: { email } }),
  },
  cart: {
    checkout: (data: any) => api.post('/ecommerce/checkout', data),
    validateCoupon: (code: string, total: number) =>
      api.get('/coupons/validate', { params: { code, cart_total: total } }),
  },
  orders: {
    list: (params?: any) => api.get('/orders/', { params }),
    get: (id: string) => api.get(`/orders/${id}`),
    track: (orderNumber: string, phone: string) =>
      api.get(`/orders/track`, { params: { order_number: orderNumber, phone } }),
    cancel: (id: string) => api.post(`/orders/${id}/cancel`),
    reorder: (id: string) => api.post(`/orders/${id}/reorder`),
  },
  members: {
    login: (phone: string, membershipNumber: string) =>
      api.post('/members/login', { phone, membership_number: membershipNumber }),
    profile: () => api.get('/members/me'),
    contributions: () => api.get('/members/me/contributions'),
    updateProfile: (data: any) => api.put('/members/me', data),
    obligation: (memberId: string, year?: number, month?: number) =>
      api.get(`/members/monthly-obligation/check/${memberId}`, { params: { year, month } }),
    dashboard: () => api.get('/members/me/dashboard'),
    referralCode: () => api.get('/members/me/referral-code'),
    referrals: () => api.get('/members/me/referrals'),
    toggleAutoRenewal: (enabled: boolean) =>
      api.put('/members/me/auto-renewal', { enabled }),
  },
  customers: {
    register: (data: any) => api.post('/auth/register', { ...data, role: 'customer' }),
    login: (username: string, password: string) =>
      api.post('/auth/login', { username, password }),
    refresh: (refreshToken: string) =>
      api.post('/auth/refresh', { refresh_token: refreshToken }),
    me: () => api.get('/auth/me'),
  },
  wishlist: {
    list: () => api.get('/ecommerce/my/wishlist'),
    add: (productId: string) => api.post(`/ecommerce/my/wishlist/${productId}`),
    remove: (productId: string) => api.delete(`/ecommerce/my/wishlist/${productId}`),
    check: (productId: string) => api.get('/ecommerce/my/wishlist').then(r =>
      r.data?.some((w: any) => w.product_id === productId) ?? false
    ),
  },
  reviews: {
    list: () => api.get('/ecommerce/my/reviews'),
    create: (productId: string, rating: number, title?: string, comment?: string) =>
      api.post(`/ecommerce/my/reviews/${productId}`, null, { params: { rating, title, comment } }),
    productReviews: (productId: string) => api.get(`/ecommerce/reviews/${productId}`),
  },
  recommendations: (memberId: string) =>
    api.get(`/ecommerce/member/${memberId}/recommendations`),
  addresses: {
    list: () => api.get('/addresses/'),
    get: (id: string) => api.get(`/addresses/${id}`),
    create: (data: any) => api.post('/addresses/', data),
    update: (id: string, data: any) => api.put(`/addresses/${id}`, data),
    delete: (id: string) => api.delete(`/addresses/${id}`),
  },
  monthlyObligation: {
    report: (year?: number, month?: number) =>
      api.get('/members/monthly-obligation/report', { params: { year, month } }),
    summary: () => api.get('/members/monthly-obligation/summary'),
    nonCompliant: (year?: number, month?: number) =>
      api.get('/members/monthly-obligation/non-compliant', { params: { year, month } }),
  },
  categories: {
    list: (params?: any) => api.get('/products/categories', { params }),
  },
  storefront: {
    banners: () => api.get('/ecommerce/banners'),
    flashSale: () => api.get('/ecommerce/flash-sale'),
  },
  coupons: {
    list: () => api.get('/coupons/', { params: { is_active: true } }),
    validate: (code: string, cartTotal?: number) =>
      api.get('/coupons/validate', { params: { code, cart_total: cartTotal || 0 } }),
  },
  payments: {
    initiate: (orderId: string, gateway: string) =>
      api.post('/payments/initiate', { order_id: orderId, gateway }),
    fakeSimulate: (orderId: string, gateway: string) =>
      api.post('/payments/fake-simulate', { order_id: orderId, gateway }),
    gateways: () => api.get('/payments/gateways'),
    getTransaction: (trxId: string) => api.get(`/payments/transactions/${trxId}`),
    getInvoice: (orderId: string) => api.get(`/payments/${orderId}/invoice`),
    getInvoicePdf: (orderId: string) => api.get(`/payments/${orderId}/invoice/pdf`, { responseType: 'blob' }),
    banglaQR: {
      initiate: (orderId: string) =>
        api.post('/payments/bangla-qr/initiate', { order_id: orderId, gateway: 'bangla_qr' }),
      status: (trxId: string) => api.get(`/payments/bangla-qr/status/${trxId}`),
    },
    paymentStatus: (trxId: string) => api.get(`/payments/status/${trxId}`),
  },
  notifications: {
    list: (params?: any) => api.get('/crm/notifications', { params }),
    markRead: (id: string) => api.put(`/crm/notifications/${id}/read`),
    unreadCount: () => api.get('/crm/notifications/unread-count'),
  },
}

export interface Product {
  id: string
  sku: string
  barcode?: string
  name: string
  description?: string
  category_id?: string
  category_name?: string
  subcategory_name?: string
  brand_name?: string
  unit_name?: string
  purchase_price: number
  selling_price: number
  member_price?: number
  wholesale_price?: number
  has_expiry: boolean
  is_active: boolean
  current_stock?: number
  image_url?: string
  created_at: string
  average_rating?: number
  review_count?: number
}

export interface Category {
  id: string
  name: string
  slug: string
  image_url?: string
  subcategories?: { id: string; name: string }[]
}

export interface CartItem {
  product: Product
  quantity: number
}
