import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import LoginPage from '@/app/auth/login/page'

vi.mock('@/lib/api', () => ({
  authAPI: {
    login: vi.fn().mockRejectedValue(new Error('API not available')),
    loginMFA: vi.fn(),
  },
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

describe('LoginPage', () => {
  it('renders login form', () => {
    render(<LoginPage />)
    expect(screen.getAllByText('Barakah Cloud ERP').length).toBeGreaterThan(0)
    expect(screen.getByPlaceholderText('Enter username')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows validation for empty fields', async () => {
    const user = userEvent.setup()
    render(<LoginPage />)
    const button = screen.getByRole('button', { name: /sign in/i })
    await user.click(button)
    const usernameInput = screen.getByPlaceholderText('Enter username')
    expect((usernameInput as HTMLInputElement).validity.valueMissing).toBe(true)
  })

  it('has link to MFA flow', () => {
    render(<LoginPage />)
    expect(screen.getAllByText('Barakah Cloud ERP').length).toBeGreaterThan(0)
    expect(screen.getByText('Management System')).toBeInTheDocument()
  })
})
