import { expect, test } from '@playwright/test';

test.describe('Venuro End-to-End Box Office Journey', () => {
  test('visitor can browse discovery page and navigate to login/register cleanly', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Live performances');

    await page.getByRole('link', { name: 'Create account' }).first().click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
  });
});
