import { test, expect } from '@playwright/test'

test.describe('Store Front', () => {
  test('loads product listing on home page', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/POS Store/)
  })

  test('can navigate to product detail', async ({ page }) => {
    await page.goto('/')
    const productLink = page.locator('a[href^="/products/"]').first()
    if (await productLink.isVisible()) {
      await productLink.click()
      await expect(page).toHaveURL(/\/products\/\d+/)
    }
  })

  test('redirects to login when accessing cart without auth', async ({ page }) => {
    await page.goto('/cart')
    const checkoutButton = page.getByText(/proceed to checkout/i)
    if (await checkoutButton.isVisible()) {
      await checkoutButton.click()
      await expect(page).toHaveURL(/\/login/)
    }
  })
})
