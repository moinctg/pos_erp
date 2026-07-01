import { test, expect } from '@playwright/test'

test.describe('Member Login Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
  })

  test('displays login form', async ({ page }) => {
    await expect(page.getByText(/member login/i)).toBeVisible()
    await expect(page.getByPlaceholder(/phone/i)).toBeVisible()
    await expect(page.getByPlaceholder(/membership/i)).toBeVisible()
  })

  test('has link to register page', async ({ page }) => {
    await expect(page.getByRole('link', { name: /register/i })).toBeVisible()
  })

  test('redirects to home after successful login', async ({ page }) => {
    await page.route('**/api/v1/members/login', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'member-token',
          member: { id: 1, name: 'Test Member', phone: '01712345678' },
        }),
      })
    })
    await page.getByPlaceholder(/phone/i).fill('01712345678')
    await page.getByPlaceholder(/membership/i).fill('MEM001')
    await page.getByRole('button', { name: /login/i }).click()
    await expect(page).toHaveURL(/^\//, { timeout: 10000 })
  })
})
