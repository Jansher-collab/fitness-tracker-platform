import { test, expect } from '@playwright/test';

test.describe('Platform Public Pages E2E', () => {
  test('Home Page renders header and hero', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('header')).toContainText('FitnessTracker');
    await expect(page.locator('h1')).toContainText('Elevate Movement');
  });

  test('About Page renders story and mission', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('h1')).toContainText('Grounded in Science');
    await expect(page.locator('text=Our Mission')).toBeVisible();
  });

  test('Features Page renders categories and capabilities', async ({ page }) => {
    await page.goto('/features');
    await expect(page.locator('h1')).toContainText('23 Precision Disciplines');
    await expect(page.locator('text=Training & Movement Science')).toBeVisible();
  });

  test('Pricing Page renders 4 plans and comparison', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.locator('h1')).toContainText('Simple Plans for Every Stage');
    await expect(page.locator('text=Free').first()).toBeVisible();
    await expect(page.locator('text=Basic').first()).toBeVisible();
    await expect(page.locator('text=Premium').first()).toBeVisible();
    await expect(page.locator('text=Pro').first()).toBeVisible();
  });

  test('Contact Page renders interactive inquiry form', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('h1')).toContainText('Get in Touch with Our');
    await expect(page.locator('input#fullName')).toBeVisible();
    await expect(page.locator('input#email')).toBeVisible();
    await expect(page.locator('textarea#message')).toBeVisible();
  });
});
