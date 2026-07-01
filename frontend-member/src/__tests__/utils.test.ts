import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockLocalStorage: Record<string, string> = {}
const localStorageMock = {
  getItem: (key: string) => mockLocalStorage[key] ?? null,
  setItem: (key: string, value: string) => { mockLocalStorage[key] = value },
  removeItem: (key: string) => { delete mockLocalStorage[key] },
  clear: () => { Object.keys(mockLocalStorage).forEach(k => delete mockLocalStorage[k]) },
  get length() { return Object.keys(mockLocalStorage).length },
  key: (i: number) => Object.keys(mockLocalStorage)[i] ?? null,
}
Object.defineProperty(window, 'localStorage', { value: localStorageMock })

import { formatCurrency, getCart, saveCart, getMemberToken, setMemberToken, clearMemberSession } from '@/lib/utils'

describe('utils', () => {
  beforeEach(() => {
    localStorageMock.clear()
  })

  describe('formatCurrency', () => {
    it('formats amount in BDT', () => {
      expect(formatCurrency(100)).toMatch(/৳/)
      expect(formatCurrency(100)).toContain('100')
    })

    it('handles zero', () => {
      expect(formatCurrency(0)).toMatch(/৳/)
    })
  })

  describe('cart helpers', () => {
    it('returns empty array for empty cart', () => {
      expect(getCart()).toEqual([])
    })

    it('saves and retrieves cart', () => {
      const items = [{ productId: 1, quantity: 2 }]
      saveCart(items)
      expect(getCart()).toEqual(items)
    })
  })

  describe('auth token helpers', () => {
    it('returns null when no token', () => {
      expect(getMemberToken()).toBeNull()
    })

    it('sets and gets token', () => {
      setMemberToken('test-token')
      expect(getMemberToken()).toBe('test-token')
    })

    it('clears session', () => {
      setMemberToken('test-token')
      clearMemberSession()
      expect(getMemberToken()).toBeNull()
    })
  })
})
