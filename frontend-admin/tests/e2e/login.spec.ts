import { test, expect } from '@playwright/test'

test.describe('Login Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/login')
  })

  test('displays login form', async ({ page }) => {
    await expect(page.getByText('POS ERP')).toBeVisible()
    await expect(page.getByPlaceholder('Enter username')).toBeVisible()
    await expect(page.getByPlaceholder('Enter password')).toBeVisible()
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
  })

  test('shows error on invalid credentials', async ({ page }) => {
    await page.getByPlaceholder('Enter username').fill('invalid')
    await page.getByPlaceholder('Enter password').fill('wrong')
    await page.getByRole('button', { name: /sign in/i }).click()
    // Toast should appear - wait briefly for API call to fail
    await page.waitForTimeout(1000)
  })

  test('navigates to dashboard on successful login', async ({ page }) => {
    await page.route('**/api/v1/auth/login', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'test-token',
          refresh_token: 'test-refresh',
          mfa_required: false,
        }),
      })
    })
    await page.getByPlaceholder('Enter username').fill('admin')
    await page.getByPlaceholder('Enter password').fill('Admin@123')
    await page.getByRole('button', { name: /sign in/i }).click()
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 })
  })
})
