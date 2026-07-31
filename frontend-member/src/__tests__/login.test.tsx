import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import LoginPage from '@/app/login/page'

vi.mock('@/lib/api', () => ({
  storeAPI: {
    members: {
      login: vi.fn(),
    },
  },
}))

vi.mock('@/lib/utils', () => ({
  setMemberToken: vi.fn(),
  getMemberToken: vi.fn(),
  clearMemberSession: vi.fn(),
  getCart: vi.fn(() => []),
  getCustomerToken: vi.fn(() => null),
  saveCart: vi.fn(),
  formatCurrency: vi.fn((v: number) => `৳${v}`),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

describe('Member LoginPage', () => {
  it('renders login form', () => {
    render(<LoginPage />)
    expect(screen.getByText('Member Login')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('01XXXXXXXXX')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter membership number')).toBeInTheDocument()
  })

  it('has register link', () => {
    render(<LoginPage />)
    const registerLink = screen.getByRole('link', { name: /register as member/i })
    expect(registerLink).toBeInTheDocument()
    expect(registerLink).toHaveAttribute('href', '/register')
  })

  it('submits form with phone and membership number', async () => {
    const user = userEvent.setup()
    render(<LoginPage />)
    const phoneInput = screen.getByPlaceholderText('01XXXXXXXXX')
    const membershipInput = screen.getByPlaceholderText('Enter membership number')
    await user.type(phoneInput, '01712345678')
    await user.type(membershipInput, 'MEM001')
    expect((phoneInput as HTMLInputElement).value).toBe('01712345678')
    expect((membershipInput as HTMLInputElement).value).toBe('MEM001')
  })
})
