# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: core-workflows.spec.js >> an administrator can suspend and reactivate a configured user
- Location: e2e\core-workflows.spec.js:28:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /community users/i })

```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - navigation [ref=f1e4]:
    - link "🌱 Eco-Tracker" [ref=f1e6] [cursor=pointer]:
      - /url: /
  - main [ref=f1e7]:
    - generic [ref=f1e10]:
      - heading "System Login" [level=1] [ref=f1e11]
      - generic [ref=f1e12]: Good Morning, Citizen.
      - generic [ref=f1e13]:
        - generic [ref=f1e14]:
          - generic [ref=f1e15]: Registered Email Address
          - textbox "name@example.com" [ref=f1e16]
        - generic [ref=f1e17]:
          - generic [ref=f1e18]: Secure Password
          - generic [ref=f1e19]:
            - textbox "Enter authorization key" [ref=f1e20]
            - button "👁️" [ref=f1e21] [cursor=pointer]
        - button "Authorize Access" [ref=f1e22] [cursor=pointer]
      - generic [ref=f1e23]:
        - text: Require portal access?
        - link "Register Profile" [ref=f1e24] [cursor=pointer]:
          - /url: /register
  - contentinfo [ref=f1e25]:
    - paragraph [ref=f1e26]: © 2026 Local Eco-Tracker — Crowdsourced Neighborhood Environmental Action
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | 
  3  | test('landing page remains usable on a mobile viewport', async ({ page }) => {
  4  |   await page.setViewportSize({ width: 375, height: 812 });
  5  |   await page.goto('/');
  6  |   await expect(page.locator('.landing-wrapper')).toBeVisible();
  7  |   const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  8  |   expect(hasHorizontalOverflow).toBe(false);
  9  | });
  10 | 
  11 | test('a configured citizen can log in and submit a report', async ({ page }) => {
  12 |   test.skip(!process.env.E2E_CITIZEN_EMAIL || !process.env.E2E_CITIZEN_PASSWORD,
  13 |     'Set E2E_CITIZEN_EMAIL and E2E_CITIZEN_PASSWORD to run this test.');
  14 | 
  15 |   await page.goto('/login');
  16 |   await page.locator('input[type="email"]').fill(process.env.E2E_CITIZEN_EMAIL);
  17 |   await page.locator('input[type="password"]').fill(process.env.E2E_CITIZEN_PASSWORD);
  18 |   await page.locator('button[type="submit"]').click();
  19 |   await expect(page).toHaveURL(/\/home$/);
  20 | 
  21 |   await page.getByRole('button', { name: /new pin/i }).click();
  22 |   await page.locator('input[placeholder*="Overflowing"]').fill('E2E waste report');
  23 |   await page.locator('input[placeholder*="household waste"]').fill('Household waste');
  24 |   await page.getByRole('button', { name: /drop marker now/i }).click();
  25 |   await expect(page.getByText(/pin dropped successfully/i)).toBeVisible();
  26 | });
  27 | 
  28 | test('an administrator can suspend and reactivate a configured user', async ({ page }) => {
  29 |   test.skip(
  30 |     !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD || !process.env.E2E_SUSPEND_EMAIL,
  31 |     'Set E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, and E2E_SUSPEND_EMAIL to run this test.'
  32 |   );
  33 | 
  34 |   await page.goto('/login');
  35 |   await page.locator('input[type="email"]').fill(process.env.E2E_ADMIN_EMAIL);
  36 |   await page.locator('input[type="password"]').fill(process.env.E2E_ADMIN_PASSWORD);
  37 |   await page.locator('button[type="submit"]').click();
  38 |   await page.goto('/admin');
> 39 |   await page.getByRole('button', { name: /community users/i }).click();
     |                                                                ^ Error: locator.click: Test timeout of 30000ms exceeded.
  40 | 
  41 |   const userRow = page.locator('tr', { hasText: process.env.E2E_SUSPEND_EMAIL });
  42 |   await expect(userRow).toBeVisible();
  43 |   page.once('dialog', (dialog) => dialog.accept());
  44 |   await userRow.getByRole('button', { name: /suspend user/i }).click();
  45 |   await expect(userRow.getByText('Suspended')).toBeVisible();
  46 | 
  47 |   page.once('dialog', (dialog) => dialog.accept());
  48 |   await userRow.getByRole('button', { name: /reactivate/i }).click();
  49 |   await expect(userRow.getByText('Suspended')).toHaveCount(0);
  50 | });
  51 | 
```