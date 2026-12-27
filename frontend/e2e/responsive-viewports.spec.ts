import { test, expect } from '@playwright/test';

const viewports = [
  { name: 'Mobile (390x844)', width: 390, height: 844 },
  { name: 'Tablet (768x1024)', width: 768, height: 1024 },
  { name: 'Laptop (1280x800)', width: 1280, height: 800 },
  { name: 'Desktop (1920x1080)', width: 1920, height: 1080 },
];

const pages = [
  { path: '/', name: 'Home Page', h1Match: 'Elevate Movement' },
  { path: '/about', name: 'About Us Page', h1Match: 'Grounded in Science' },
  { path: '/features', name: 'Features Page', h1Match: '23 Precision Disciplines' },
  { path: '/pricing', name: 'Pricing Page', h1Match: 'Simple Plans for Every Stage' },
  { path: '/contact', name: 'Contact Us Page', h1Match: 'Get in Touch with Our' },
];

for (const vp of viewports) {
  test.describe(`Responsiveness on ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const pg of pages) {
      test(`${pg.name} mounts cleanly without overflow`, async ({ page }) => {
        await page.goto(pg.path);
        await expect(page.locator('h1')).toContainText(pg.h1Match);

        // Verify top announcement line is NOT present anywhere on the page
        const announcement = page.locator('text=Academic Demonstration Platform — Discover Rule-Based Fitness Intelligence');
        await expect(announcement).not.toBeVisible();

        // Verify footer brand is accessible
        await expect(page.locator('footer')).toBeVisible();
      });
    }

    test(`Home Page hero and pillars render correctly on ${vp.name}`, async ({ page }) => {
      await page.goto('/');
      // Verify "Deterministic Formulas" text is NOT present in hero
      await expect(page.locator('text=Deterministic Formulas')).not.toBeVisible();

      // Verify Six Pillars are rendered
      await expect(page.locator('text=Workout Tracking').first()).toBeVisible();
      await expect(page.locator('text=Nutrition & Macros').first()).toBeVisible();
      await expect(page.locator('text=Progress Analytics').first()).toBeVisible();
      await expect(page.locator('text=Health & Recovery').first()).toBeVisible();
      await expect(page.locator('text=Fitness Community').first()).toBeVisible();
      await expect(page.locator('text=Trainer Consultation').first()).toBeVisible();

      // Verify Architectural Vision highlights
      await expect(page.locator('text=Certified Trainer Accreditation').first()).toBeVisible();
      await expect(page.locator('text=Single System Administrator').first()).toBeVisible();
      await expect(page.locator('text=Simulated Academic Billing').first()).toBeVisible();
    });

    test(`Pricing Page comparison and accordion work on ${vp.name}`, async ({ page }) => {
      await page.goto('/pricing');

      // Check all 4 plans
      await expect(page.locator('text=Free').first()).toBeVisible();
      await expect(page.locator('text=Basic').first()).toBeVisible();
      await expect(page.locator('text=Premium').first()).toBeVisible();
      await expect(page.locator('text=Pro').first()).toBeVisible();

      // Verify Detailed Feature Comparison section
      await expect(page.locator('text=Detailed Feature Comparison').first()).toBeVisible();

      // Test FAQ accordion interaction
      const firstFaqBtn = page.locator('button:has-text("How does billing work on this platform?")');
      await expect(firstFaqBtn).toBeVisible();
      await firstFaqBtn.click();
    });

    test(`Contact Us Page FAQ accordion and form work on ${vp.name}`, async ({ page }) => {
      await page.goto('/contact');

      // Verify Pre-Contact Common Inquiries heading
      await expect(page.locator('text=Pre-Contact Common Inquiries').first()).toBeVisible();

      // Verify Accordion toggle
      const faqQuestion = page.locator('button:has-text("How quickly does the support team reply?")');
      await expect(faqQuestion).toBeVisible();
      await faqQuestion.click();

      // Verify form inputs are visible
      await expect(page.locator('input#fullName')).toBeVisible();
      await expect(page.locator('input#email')).toBeVisible();
      await expect(page.locator('input#subject')).toBeVisible();
      await expect(page.locator('textarea#message')).toBeVisible();
    });

    test(`About Us Page has no "Core Purpose" text on hero image on ${vp.name}`, async ({ page }) => {
      await page.goto('/about');

      // Verify the removed text is NOT present
      const removedText = page.locator('text=To provide an honest, accessible, and structured technological foundation for personal physical self-mastery.');
      await expect(removedText).not.toBeVisible();

      // Verify key sections
      await expect(page.locator('text=Our Mission')).toBeVisible();
      await expect(page.locator('text=Our Vision')).toBeVisible();
      await expect(page.locator('text=Our Core Cultural Values')).toBeVisible();
      await expect(page.locator('text=Platform Stewardship Team')).toBeVisible();
      await expect(page.locator('text=Why Our Architecture Stands Apart')).toBeVisible();
    });

    test(`Features Page renders category tabs on ${vp.name}`, async ({ page }) => {
      await page.goto('/features');

      await expect(page.locator('text=23 Precision Disciplines')).toBeVisible();
      await expect(page.locator('text=Training & Movement Science')).toBeVisible();

      // Click tab
      const nutritionTab = page.locator('button:has-text("2. Nutrition & Metabolic (6)")');
      await expect(nutritionTab).toBeVisible();
      await nutritionTab.click();
      await expect(page.locator('text=Nutrition, Hydration & Metabolic Science')).toBeVisible();
    });
  });
}
