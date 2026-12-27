# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: responsive-viewports.spec.ts >> Responsiveness on Laptop (1280x800) >> Home Page mounts cleanly without overflow
- Location: e2e\responsive-viewports.spec.ts:23:7

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('h1')
Expected substring: "Elevate Movement"
Received string:    "Transform Your Body With Precision Data & Elite Coaching "
Timeout: 5000ms

Call log:
  - Expect "toContainText" locator('h1') with timeout 5000ms
  - waiting for locator('h1')
    11 × locator resolved to <h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#26332D] tracking-tight leading-[1.12] whitespace-pre-line">Transform Your Body With Precision Data & Elite C…</h1>
       - unexpected value "Transform Your Body With Precision Data & Elite Coaching "

```

```yaml
- heading "Transform Your Body With Precision Data & Elite Coaching" [level=1]
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | const viewports = [
  4   |   { name: 'Mobile (390x844)', width: 390, height: 844 },
  5   |   { name: 'Tablet (768x1024)', width: 768, height: 1024 },
  6   |   { name: 'Laptop (1280x800)', width: 1280, height: 800 },
  7   |   { name: 'Desktop (1920x1080)', width: 1920, height: 1080 },
  8   | ];
  9   | 
  10  | const pages = [
  11  |   { path: '/', name: 'Home Page', h1Match: 'Elevate Movement' },
  12  |   { path: '/about', name: 'About Us Page', h1Match: 'Grounded in Science' },
  13  |   { path: '/features', name: 'Features Page', h1Match: '23 Precision Disciplines' },
  14  |   { path: '/pricing', name: 'Pricing Page', h1Match: 'Simple Plans for Every Stage' },
  15  |   { path: '/contact', name: 'Contact Us Page', h1Match: 'Get in Touch with Our' },
  16  | ];
  17  | 
  18  | for (const vp of viewports) {
  19  |   test.describe(`Responsiveness on ${vp.name}`, () => {
  20  |     test.use({ viewport: { width: vp.width, height: vp.height } });
  21  | 
  22  |     for (const pg of pages) {
  23  |       test(`${pg.name} mounts cleanly without overflow`, async ({ page }) => {
  24  |         await page.goto(pg.path);
> 25  |         await expect(page.locator('h1')).toContainText(pg.h1Match);
      |                                          ^ Error: expect(locator).toContainText(expected) failed
  26  | 
  27  |         // Verify top announcement line is NOT present anywhere on the page
  28  |         const announcement = page.locator('text=Academic Demonstration Platform — Discover Rule-Based Fitness Intelligence');
  29  |         await expect(announcement).not.toBeVisible();
  30  | 
  31  |         // Verify footer brand is accessible
  32  |         await expect(page.locator('footer')).toBeVisible();
  33  |       });
  34  |     }
  35  | 
  36  |     test(`Home Page hero and pillars render correctly on ${vp.name}`, async ({ page }) => {
  37  |       await page.goto('/');
  38  |       // Verify "Deterministic Formulas" text is NOT present in hero
  39  |       await expect(page.locator('text=Deterministic Formulas')).not.toBeVisible();
  40  | 
  41  |       // Verify Six Pillars are rendered
  42  |       await expect(page.locator('text=Workout Tracking').first()).toBeVisible();
  43  |       await expect(page.locator('text=Nutrition & Macros').first()).toBeVisible();
  44  |       await expect(page.locator('text=Progress Analytics').first()).toBeVisible();
  45  |       await expect(page.locator('text=Health & Recovery').first()).toBeVisible();
  46  |       await expect(page.locator('text=Fitness Community').first()).toBeVisible();
  47  |       await expect(page.locator('text=Trainer Consultation').first()).toBeVisible();
  48  | 
  49  |       // Verify Architectural Vision highlights
  50  |       await expect(page.locator('text=Certified Trainer Accreditation').first()).toBeVisible();
  51  |       await expect(page.locator('text=Single System Administrator').first()).toBeVisible();
  52  |       await expect(page.locator('text=Simulated Academic Billing').first()).toBeVisible();
  53  |     });
  54  | 
  55  |     test(`Pricing Page comparison and accordion work on ${vp.name}`, async ({ page }) => {
  56  |       await page.goto('/pricing');
  57  | 
  58  |       // Check all 4 plans
  59  |       await expect(page.locator('text=Free').first()).toBeVisible();
  60  |       await expect(page.locator('text=Basic').first()).toBeVisible();
  61  |       await expect(page.locator('text=Premium').first()).toBeVisible();
  62  |       await expect(page.locator('text=Pro').first()).toBeVisible();
  63  | 
  64  |       // Verify Detailed Feature Comparison section
  65  |       await expect(page.locator('text=Detailed Feature Comparison').first()).toBeVisible();
  66  | 
  67  |       // Test FAQ accordion interaction
  68  |       const firstFaqBtn = page.locator('button:has-text("How does billing work on this platform?")');
  69  |       await expect(firstFaqBtn).toBeVisible();
  70  |       await firstFaqBtn.click();
  71  |     });
  72  | 
  73  |     test(`Contact Us Page FAQ accordion and form work on ${vp.name}`, async ({ page }) => {
  74  |       await page.goto('/contact');
  75  | 
  76  |       // Verify Pre-Contact Common Inquiries heading
  77  |       await expect(page.locator('text=Pre-Contact Common Inquiries').first()).toBeVisible();
  78  | 
  79  |       // Verify Accordion toggle
  80  |       const faqQuestion = page.locator('button:has-text("How quickly does the support team reply?")');
  81  |       await expect(faqQuestion).toBeVisible();
  82  |       await faqQuestion.click();
  83  | 
  84  |       // Verify form inputs are visible
  85  |       await expect(page.locator('input#fullName')).toBeVisible();
  86  |       await expect(page.locator('input#email')).toBeVisible();
  87  |       await expect(page.locator('input#subject')).toBeVisible();
  88  |       await expect(page.locator('textarea#message')).toBeVisible();
  89  |     });
  90  | 
  91  |     test(`About Us Page has no "Core Purpose" text on hero image on ${vp.name}`, async ({ page }) => {
  92  |       await page.goto('/about');
  93  | 
  94  |       // Verify the removed text is NOT present
  95  |       const removedText = page.locator('text=To provide an honest, accessible, and structured technological foundation for personal physical self-mastery.');
  96  |       await expect(removedText).not.toBeVisible();
  97  | 
  98  |       // Verify key sections
  99  |       await expect(page.locator('text=Our Mission')).toBeVisible();
  100 |       await expect(page.locator('text=Our Vision')).toBeVisible();
  101 |       await expect(page.locator('text=Our Core Cultural Values')).toBeVisible();
  102 |       await expect(page.locator('text=Platform Stewardship Team')).toBeVisible();
  103 |       await expect(page.locator('text=Why Our Architecture Stands Apart')).toBeVisible();
  104 |     });
  105 | 
  106 |     test(`Features Page renders category tabs on ${vp.name}`, async ({ page }) => {
  107 |       await page.goto('/features');
  108 | 
  109 |       await expect(page.locator('text=23 Precision Disciplines')).toBeVisible();
  110 |       await expect(page.locator('text=Training & Movement Science')).toBeVisible();
  111 | 
  112 |       // Click tab
  113 |       const nutritionTab = page.locator('button:has-text("2. Nutrition & Metabolic (6)")');
  114 |       await expect(nutritionTab).toBeVisible();
  115 |       await nutritionTab.click();
  116 |       await expect(page.locator('text=Nutrition, Hydration & Metabolic Science')).toBeVisible();
  117 |     });
  118 |   });
  119 | }
  120 | 
```