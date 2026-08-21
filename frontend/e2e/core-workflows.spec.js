import { expect, test } from '@playwright/test';

test('landing page remains usable on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.locator('.landing-wrapper')).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasHorizontalOverflow).toBe(false);
});

test('a configured citizen can log in and submit a report', async ({ page }) => {
  test.skip(!process.env.E2E_CITIZEN_EMAIL || !process.env.E2E_CITIZEN_PASSWORD,
    'Set E2E_CITIZEN_EMAIL and E2E_CITIZEN_PASSWORD to run this test.');

  await page.goto('/login');
  await page.locator('input[type="email"]').fill(process.env.E2E_CITIZEN_EMAIL);
  await page.locator('input[type="password"]').fill(process.env.E2E_CITIZEN_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/home$/);

  await page.getByRole('button', { name: /new pin/i }).click();
  await page.locator('input[placeholder*="Overflowing"]').fill('E2E waste report');
  await page.locator('input[placeholder*="household waste"]').fill('Household waste');
  await page.getByRole('button', { name: /drop marker now/i }).click();
  await expect(page.getByText(/pin dropped successfully/i)).toBeVisible();
});

test('an administrator can suspend and reactivate a configured user', async ({ page }) => {
  test.skip(
    !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD || !process.env.E2E_SUSPEND_EMAIL,
    'Set E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, and E2E_SUSPEND_EMAIL to run this test.'
  );

  await page.goto('/login');
  await page.locator('input[type="email"]').fill(process.env.E2E_ADMIN_EMAIL);
  await page.locator('input[type="password"]').fill(process.env.E2E_ADMIN_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.goto('/admin');
  await page.getByRole('button', { name: /community users/i }).click();

  const userRow = page.locator('tr', { hasText: process.env.E2E_SUSPEND_EMAIL });
  await expect(userRow).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await userRow.getByRole('button', { name: /suspend user/i }).click();
  await expect(userRow.getByText('Suspended')).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await userRow.getByRole('button', { name: /reactivate/i }).click();
  await expect(userRow.getByText('Suspended')).toHaveCount(0);
});
