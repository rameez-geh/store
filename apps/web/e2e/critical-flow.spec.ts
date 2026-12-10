import { expect, test, type Page } from '@playwright/test';
import { SUPERADMIN } from './accounts';

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function changePassword(page: Page, current: string, next: string) {
  await expect(page).toHaveURL(/\/change-password$/);
  await page.getByLabel('Current password').fill(current);
  await page.getByLabel('New password', { exact: true }).fill(next);
  await page.getByLabel('Repeat new password').fill(next);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('heading', { name: /^Welcome/ })).toBeVisible();
}

test('first sign-in, forced password change, adding an admin who then signs in', async ({
  page,
}) => {
  await signIn(page, SUPERADMIN.email, SUPERADMIN.password);
  await changePassword(page, SUPERADMIN.password, 'E2e-superadmin-changed-1');

  await page.getByRole('link', { name: 'Users' }).click();
  await page.getByRole('button', { name: 'Add user' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name').fill('E2E Admin');
  await dialog.getByLabel('Email').fill('e2e-admin@geh.test');
  await dialog.getByRole('combobox', { name: 'Role' }).click();
  await page.getByRole('option', { name: 'Admin', exact: true }).click();
  await dialog.getByLabel('Temporary password').fill('E2e-admin-temp-1');
  await dialog.getByRole('button', { name: 'Add user' }).click();
  await expect(page.getByRole('row', { name: /E2E Admin/ })).toContainText('Temporary password');

  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Sign out', exact: true }).click();
  // No page reload needed: signing out takes the person straight to the sign-in page.
  await expect(page).toHaveURL(/\/sign-in$/);

  await signIn(page, 'e2e-admin@geh.test', 'E2e-admin-temp-1');
  await changePassword(page, 'E2e-admin-temp-1', 'E2e-admin-own-1');

  // The session survives a page reload through the refresh cookie.
  await page.goto('/users');
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
  await expect(page.getByRole('row', { name: /E2E Admin/ })).not.toContainText(
    'Temporary password',
  );

  // The Super admin is invisible to an admin, and so are the role and permission screens.
  await expect(page.getByRole('cell', { name: 'E2E Super Admin' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Roles' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Permissions' })).toHaveCount(0);
  await page.goto('/permissions');
  await expect(page.getByRole('heading', { name: /^Welcome/ })).toBeVisible();
});
