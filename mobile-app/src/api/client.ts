import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000/api/v1'

const api = axios.create({ baseURL: API_URL, headers: { 'Content-Type': 'application/json' } })

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('auth_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api

export const memberAPI = {
  login: (phone: string, membershipNumber: string) =>
    api.post('/members/login', { phone, membership_number: membershipNumber }),
  profile: () => api.get('/members/me'),
  contributions: () => api.get('/members/me/contributions'),
}

export const storeAPI = {
  products: {
    list: (params?: any) => api.get('/products/', { params }),
    get: (id: string) => api.get(`/products/${id}`),
    categories: () => api.get('/products/categories'),
  },
  orders: {
    list: (params?: any) => api.get('/orders/', { params }),
    create: (data: any) => api.post('/orders/', data),
  },
}

export const deliveryAPI = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  availableOrders: () => api.get('/delivery/orders/available'),
  myDeliveries: () => api.get('/delivery/orders/my'),
  acceptOrder: (orderId: string) => api.post(`/delivery/orders/${orderId}/accept`),
  updateStatus: (orderId: string, status: string) =>
    api.put(`/delivery/orders/${orderId}/status`, { status }),
  profile: () => api.get('/delivery/boy/me'),
}
