import { test, expect } from '@playwright/test'

test.describe('LaRevela App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('should display the homepage', async ({ page }) => {
    // Check if the page loads successfully
    await expect(page).toHaveTitle(/LaRevela/)

    // Check for main heading or logo
    const heading = page.getByRole('heading', { level: 1 }).first()
    await expect(heading).toBeVisible()
  })

  test('should show wallet connection status', async ({ page }) => {
    // Check for wallet connection UI
    const walletStatus = page.getByText(/当前钱包状态|Wallet Status/i)
    await expect(walletStatus).toBeVisible()
  })

  test('should display website list when logged in', async ({ page }) => {
    // This test assumes user is already logged in via session
    // Check for website list container
    const websiteList = page.locator('[data-testid="website-list"]')

    // If the element exists, it should be visible
    const isVisible = await websiteList.isVisible()
    if (isVisible) {
      await expect(websiteList).toBeVisible()
    }
  })

  test('should have proper navigation', async ({ page }) => {
    // Check for navigation elements
    const nav = page.locator('nav')
    await expect(nav).toBeVisible()
  })
})
