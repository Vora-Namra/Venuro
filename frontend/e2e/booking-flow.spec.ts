import { expect, test } from '@playwright/test';

test.describe('Venuro End-to-End Box Office Journey', () => {
  test.setTimeout(90_000);

  test('visitor can register, discover events, book tickets, and cancel a booking', async ({
    page,
  }, testInfo) => {
    const uniqueEmail = `e2e-${Date.now()}-${testInfo.project.name}@venuro.local`;

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Live performances');
    await expect(
      page.getByRole('heading', { name: 'Midnight Brass & Strings Symphony' }).first(),
    ).toBeVisible({ timeout: 20_000 });

    if (testInfo.project.name === 'desktop-chromium') {
      await page.screenshot({ path: '../screenshots/01-discovery-desktop.png', fullPage: true });
      await page.getByRole('link', { name: 'Create account' }).first().click();
    } else {
      await page.screenshot({ path: '../screenshots/05-discovery-mobile.png', fullPage: true });
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.getByRole('link', { name: 'Create account' }).first().click();
    }

    await expect(page).toHaveURL(/\/register/);

    await page.getByLabel('Full name').fill('E2E Attendee');
    await page.getByLabel('Email address').fill(uniqueEmail);
    await page.getByLabel('Password').fill('StrongPass123!');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
    if (testInfo.project.name === 'desktop-chromium') {
      await expect(page.getByText('E2E Attendee').first()).toBeVisible({ timeout: 15_000 });
    } else {
      await page.getByRole('button', { name: 'Open menu' }).click();
      await expect(page.getByLabel('Mobile navigation').getByText('E2E Attendee')).toBeVisible({
        timeout: 15_000,
      });
      await page.getByRole('button', { name: 'Close menu' }).click();
    }

    await page.getByRole('link', { name: 'Midnight Brass & Strings Symphony' }).first().click();
    await expect(page).toHaveURL(/\/events\//);

    await page.getByRole('button', { name: 'Increase tickets' }).click();
    await page.getByRole('button', { name: /Book 2 Tickets/i }).click();
    await expect(page.getByText('Booking Confirmed')).toBeVisible({ timeout: 25_000 });

    if (testInfo.project.name === 'desktop-chromium') {
      await page.screenshot({
        path: '../screenshots/02-event-details-booking.png',
        fullPage: true,
      });
    }

    await page.getByRole('link', { name: 'View in My Bookings' }).click();
    await expect(page).toHaveURL(/\/bookings/);
    await expect(page.getByText('CONFIRMED', { exact: true }).first()).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByRole('button', { name: 'Cancel Booking' }).first()).toBeVisible({
      timeout: 15_000,
    });

    if (testInfo.project.name === 'desktop-chromium') {
      await page.screenshot({ path: '../screenshots/03-my-bookings.png', fullPage: true });
    }

    await page.getByRole('button', { name: 'Cancel Booking' }).first().click();
    await page.getByRole('button', { name: 'Confirm Cancellation' }).click();
    await expect(page.getByText(/cancelled\. 2 ticket\(s\) returned/i)).toBeVisible({
      timeout: 25_000,
    });
  });

  test('admin can sign in and view the Box Office Console', async ({ page }, testInfo) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('admin@venuro.local');
    await page.getByLabel('Password').fill('VenuroAdmin123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
    await expect(
      page.getByRole('region', { name: 'Organizer Dashboard Quick Access' }),
    ).toBeVisible();
    if (testInfo.project.name === 'desktop-chromium') {
      await page.getByRole('link', { name: 'Open Dashboard' }).click();
    } else {
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
    }
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole('heading', { level: 1, name: 'Box Office Dashboard' })).toBeVisible(
      { timeout: 15_000 },
    );
    await expect(page.getByText('Midnight Brass & Strings Symphony').first()).toBeVisible({
      timeout: 15_000,
    });

    if (testInfo.project.name === 'desktop-chromium') {
      await page.screenshot({ path: '../screenshots/04-admin-console.png', fullPage: true });
    }

    await page.getByRole('tab', { name: 'Users' }).click();
    await expect(page.getByText('admin@venuro.local')).toBeVisible({ timeout: 15_000 });
  });
});
