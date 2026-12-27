import { test, expect } from '@playwright/test';

test.describe('Phase 1: Authentication & RBAC Protection E2E', () => {
  test('User Login page renders cleanly in approved theme', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('h1')).toContainText('Sign In to Your Account');
    await expect(page.locator('#user-email')).toBeVisible();
    await expect(page.locator('#user-password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Register new account' })).toBeVisible();
  });

  test('User Registration multi-step page renders with step tracker', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('text=Step 1 of 3')).toBeVisible();
    await expect(page.locator('text=Account Credentials')).toBeVisible();
    await expect(page.locator('input[placeholder="e.g. Sarah Jenkins"]')).toBeVisible();
    await expect(page.locator('input[placeholder="sarah@example.com"]')).toBeVisible();
  });

  test('Admin Login portal renders with single administrator policy', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page.locator('h2')).toContainText('Administrative Management Console');
    await expect(page.locator('text=Single Administrator Policy')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Authenticate Admin' })).toBeVisible();
  });

  test('Trainer Login portal renders coaching station', async ({ page }) => {
    await page.goto('/trainer/login');
    await expect(page.locator('h1')).toContainText('Trainer Portal Sign In');
    await expect(page.locator('#trainer-email')).toBeVisible();
    await expect(page.locator('#trainer-password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In as Trainer' })).toBeVisible();
  });

  test('Forgot Password page renders reset dispatcher', async ({ page }) => {
    await page.goto('/forgot-password');
    await expect(page.locator('h1')).toContainText('Forgot Password');
    await expect(page.locator('#forgot-email')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send Reset Link' })).toBeVisible();
  });

  test('Unauthenticated user route access redirects to /login', async ({ page }) => {
    await page.goto('/user/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('Unauthenticated admin route access redirects to /admin/login', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('Unauthenticated trainer route access redirects to /trainer/login', async ({ page }) => {
    await page.goto('/trainer/dashboard');
    await expect(page).toHaveURL(/\/trainer\/login/);
  });
});
