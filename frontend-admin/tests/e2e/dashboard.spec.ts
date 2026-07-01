import { test, expect } from '@playwright/test'

test.describe('Dashboard', () => {
  test.use({
    storageState: { cookies: [], origins: [
      { origin: 'http://localhost:3000', localStorage: [{ name: 'access_token', value: 'mock-token' }] },
    ]},
  })

  test('redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 })
  })
})
