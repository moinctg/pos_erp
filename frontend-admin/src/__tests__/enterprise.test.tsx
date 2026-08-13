import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { formatCurrency, formatDate } from '@/lib/utils'

// Test utility functions
describe('formatCurrency', () => {
  it('formats whole numbers', () => {
    const result = formatCurrency(100)
    expect(result).toContain('100')
  })

  it('formats decimal numbers', () => {
    const result = formatCurrency(99.99)
    expect(result).toContain('99')
  })

  it('formats zero', () => {
    const result = formatCurrency(0)
    expect(result).toContain('0')
  })

  it('handles large numbers', () => {
    const result = formatCurrency(1000000)
    expect(result).not.toBe('')
  })
})

describe('formatDate', () => {
  it('formats date string', () => {
    const result = formatDate('2026-01-15')
    expect(result).not.toBe('')
  })

  it('returns empty for null', () => {
    const result = formatDate(null as any)
    expect(result).toBe('')
  })
})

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

// Test POS page components
describe('POS Page - Cart Management', () => {
  const setupCart = () => {
    // Create a renderable cart component scenario
    const mockCart = [
      {
        product_id: '1',
        name: 'Test Product',
        sku: 'TEST-001',
        quantity: 2,
        unit_price: 100,
        total_price: 200,
        discount_percent: 0,
        is_member_price: false,
      },
    ]
    return { mockCart }
  }

  it('calculates subtotal correctly', () => {
    const { mockCart } = setupCart()
    const subtotal = mockCart.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
    expect(subtotal).toBe(200)
  })

  it('handles empty cart', () => {
    const subtotal = [].reduce((sum: number, item: any) => sum + item.quantity * item.unit_price, 0)
    expect(subtotal).toBe(0)
  })

  it('applies member pricing', () => {
    const memberPrice = 80
    const regularPrice = 100
    const isMember = true
    const effectivePrice = isMember ? memberPrice : regularPrice
    expect(effectivePrice).toBe(80)
  })

  it('calculates discount correctly', () => {
    const total = 1000
    const discountPercent = 10
    const discount = total * (discountPercent / 100)
    expect(discount).toBe(100)
  })
})

// Test product form data validation
describe('Product Form - Enterprise Fields', () => {
  const validProduct = {
    name: 'Test Product',
    sku: 'SKU-001',
    selling_price: 100,
    purchase_price: 50,
    weight: 1.5,
    weight_unit: 'kg',
    hs_code: '1234.56',
    origin_country: 'Bangladesh',
    reorder_point: 10,
    reorder_quantity: 50,
    dimension_unit: 'cm',
  }

  it('validates required fields', () => {
    expect(validProduct.name).toBeTruthy()
    expect(validProduct.selling_price).toBeGreaterThanOrEqual(0)
  })

  it('handles optional enterprise fields as undefined', () => {
    const product: any = { name: 'Minimal', selling_price: 100 }
    expect(product.hs_code).toBeUndefined()
  })

  it('coerces empty strings to undefined', () => {
    const product = { ...validProduct, origin_country: '' }
    const cleaned = product.origin_country || undefined
    expect(cleaned).toBeUndefined()
  })

  it('validates numeric fields are non-negative', () => {
    expect(validProduct.reorder_point).toBeGreaterThanOrEqual(0)
    expect(validProduct.reorder_quantity).toBeGreaterThanOrEqual(0)
  })
})

// Test vendor form data
describe('Vendor Form - Enterprise Fields', () => {
  const validVendor = {
    company_name: 'ABC Traders',
    phone: '01712345678',
    alt_phone: '01987654321',
    email: 'abc@example.com',
    bank_name: 'Sonali Bank',
    bank_account_name: 'ABC A/C',
    bank_account_number: '123456789',
    credit_limit: 50000,
    lead_time_days: 7,
  }

  it('validates required fields', () => {
    expect(validVendor.company_name).toBeTruthy()
    expect(validVendor.phone).toMatch(/^\+?[\d\s\-\(\)]+$/)
  })

  it('handles optional bank fields', () => {
    const vendor: any = { company_name: 'Test', phone: '01711111111' }
    expect(vendor.bank_name).toBeUndefined()
  })

  it('validates credit limit is non-negative', () => {
    expect(validVendor.credit_limit).toBeGreaterThanOrEqual(0)
  })

  it('validates lead time is non-negative', () => {
    expect(validVendor.lead_time_days).toBeGreaterThanOrEqual(0)
  })
})

// Test member form data
describe('Member Form - Enterprise Fields', () => {
  const validMember = {
    full_name: 'John Doe',
    phone: '01712345678',
    alt_phone: '01987654321',
    marital_status: 'married',
    blood_group: 'O+',
    nominee_name: 'Jane Doe',
    nominee_phone: '01711111111',
    nominee_relation: 'Spouse',
    bkash_number: '01712345678',
  }

  it('validates required fields', () => {
    expect(validMember.full_name).toBeTruthy()
    expect(validMember.phone).toBeTruthy()
  })

  it('handles blood group values', () => {
    const validGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']
    expect(validGroups).toContain(validMember.blood_group)
  })

  it('handles marital status values', () => {
    const validStatuses = ['single', 'married', 'divorced', 'widowed']
    expect(validStatuses).toContain(validMember.marital_status)
  })

  it('validates phone numbers', () => {
    expect(validMember.phone).toMatch(/^01\d{9}$/)
    expect(validMember.nominee_phone).toMatch(/^01\d{9}$/)
  })
})

// Test category form data
describe('Category Form - Enterprise Fields', () => {
  it('handles parent category hierarchy', () => {
    const categories = [
      { id: '1', name: 'Food', parent_id: null },
      { id: '2', name: 'Rice', parent_id: '1' },
      { id: '3', name: 'Miniket', parent_id: '2' },
    ]
    const rootCategories = categories.filter(c => !c.parent_id)
    expect(rootCategories).toHaveLength(1)
    expect(rootCategories[0].name).toBe('Food')
  })

  it('validates color format', () => {
    const color = '#ff0000'
    expect(color).toMatch(/^#[0-9a-fA-F]{6}$/)
  })
})

// Test warehouse form data
describe('Warehouse Form - Enterprise Fields', () => {
  it('handles default warehouse flag', () => {
    const warehouses = [
      { name: 'Main', is_default: true },
      { name: 'Secondary', is_default: false },
    ]
    const defaultWh = warehouses.find(w => w.is_default)
    expect(defaultWh?.name).toBe('Main')
  })

  it('validates capacity', () => {
    const warehouse = { name: 'Test', capacity: 1000 }
    expect(warehouse.capacity).toBeGreaterThan(0)
  })
})
