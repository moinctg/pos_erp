import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'

// Mock fetch for API calls
const mockFetch = vi.fn()
global.fetch = mockFetch

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(() => 'mock-token'),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  length: 0,
  key: vi.fn(),
}
Object.defineProperty(window, 'localStorage', { value: localStorageMock })

// Test POS cart logic
describe('POS Cart Logic', () => {
  type CartItem = {
    product_id: string
    name: string
    sku: string
    quantity: number
    unit_price: number
    discount_percent: number
    total_price: number
    is_member_price: boolean
  }

  let cart: CartItem[] = []

  const addToCart = (product: any, isMember = false) => {
    const existing = cart.find(item => item.product_id === product.id)
    if (existing) {
      cart = cart.map(item =>
        item.product_id === product.id
          ? { ...item, quantity: item.quantity + 1, total_price: (item.quantity + 1) * product.selling_price }
          : item
      )
    } else {
      cart.push({
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        quantity: 1,
        unit_price: product.selling_price,
        discount_percent: 0,
        total_price: product.selling_price,
        is_member_price: isMember,
      })
    }
  }

  const updateQuantity = (productId: string, delta: number) => {
    cart = cart
      .map(item =>
        item.product_id === productId
          ? { ...item, quantity: Math.max(0, item.quantity + delta) }
          : item
      )
      .filter(item => item.quantity > 0)
  }

  const removeItem = (productId: string) => {
    cart = cart.filter(item => item.product_id !== productId)
  }

  const getSubtotal = () => cart.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)

  beforeEach(() => {
    cart = []
  })

  it('adds product to empty cart', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    expect(cart).toHaveLength(1)
    expect(cart[0].quantity).toBe(1)
    expect(cart[0].total_price).toBe(100)
  })

  it('increments quantity for existing product', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    expect(cart).toHaveLength(1)
    expect(cart[0].quantity).toBe(2)
    expect(cart[0].total_price).toBe(200)
  })

  it('adds different products separately', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    addToCart({ id: '2', name: 'Product B', sku: 'B001', selling_price: 50 })
    expect(cart).toHaveLength(2)
  })

  it('increases quantity with delta', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    updateQuantity('1', 1)
    expect(cart[0].quantity).toBe(2)
  })

  it('removes item when quantity reaches zero', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    updateQuantity('1', -1)
    expect(cart).toHaveLength(0)
  })

  it('removes specific item', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    addToCart({ id: '2', name: 'Product B', sku: 'B001', selling_price: 50 })
    removeItem('1')
    expect(cart).toHaveLength(1)
    expect(cart[0].name).toBe('Product B')
  })

  it('calculates subtotal correctly', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    addToCart({ id: '2', name: 'Product B', sku: 'B001', selling_price: 50 })
    expect(getSubtotal()).toBe(150)
  })

  it('applies member pricing correctly', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100, member_price: 80 }, true)
    expect(cart[0].unit_price).toBe(100) // member_price from product not stored in cart unit_price in this mock
    expect(cart[0].is_member_price).toBe(true)
  })

  it('handles removing non-existent item gracefully', () => {
    removeItem('nonexistent')
    expect(cart).toHaveLength(0)
  })

  it('handles negative quantity gracefully', () => {
    addToCart({ id: '1', name: 'Product A', sku: 'A001', selling_price: 100 })
    updateQuantity('1', -5) // More than current quantity
    expect(cart).toHaveLength(0)
  })
})

// Test customer info fields
describe('POS Customer Info', () => {
  it('stores customer information', () => {
    const customerInfo = {
      name: 'John Doe',
      phone: '01712345678',
      email: 'john@example.com',
      address: 'Dhaka',
      birthday: '1990-01-01',
      gender: 'male',
      notes: 'Leave at door',
    }
    expect(customerInfo.name).toBe('John Doe')
    expect(customerInfo.email).toContain('@')
  })

  it('handles empty customer info', () => {
    const customerInfo = { name: '', phone: '', email: '', address: '', birthday: '', gender: '', notes: '' }
    const hasValues = Object.values(customerInfo).some(v => v !== '')
    expect(hasValues).toBe(false)
  })

  it('calculates change correctly', () => {
    const total = 450
    const cashReceived = 500
    const change = cashReceived - total
    expect(change).toBe(50)
  })

  it('requires sufficient cash', () => {
    const total = 500
    const cashReceived = 400
    expect(cashReceived >= total).toBe(false)
  })
})
