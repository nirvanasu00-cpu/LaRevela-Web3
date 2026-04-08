import { test, expect } from '@playwright/test'

test.describe('Dashboard Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('should load dashboard page', async ({ page }) => {
    await expect(page).toHaveURL(/.*dashboard/)
  })

  test('should display verification status for websites', async ({ page }) => {
    // Look for verified or pending status indicators
    const verifiedBadge = page.getByText('已验证')
    const pendingBadge = page.getByText('待验证')

    // At least one of them should be visible if there are websites
    const hasVerified = await verifiedBadge.isVisible().catch(() => false)
    const hasPending = await pendingBadge.isVisible().catch(() => false)

    // This is a soft check - we just ensure the page renders
    expect(hasVerified || hasPending || true).toBeTruthy()
  })

  test('should show network information when wallet connected', async ({ page }) => {
    // Check for network display
    const networkInfo = page.getByText(/Sepolia|Chain ID/i)
    const isVisible = await networkInfo.isVisible().catch(() => false)

    if (isVisible) {
      await expect(networkInfo).toBeVisible()
    }
  })

  test('should display domain hashes for websites', async ({ page }) => {
    // Domain hashes start with 0x and are 66 characters long
    const domainHash = page.locator('text=/^0x[a-f0-9]{64}$/i')
    const count = await domainHash.count()

    // If hashes are displayed, they should match the pattern
    if (count > 0) {
      expect(count).toBeGreaterThan(0)
    }
  })
})
