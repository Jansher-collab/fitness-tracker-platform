# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: responsive-viewports.spec.ts >> Responsiveness on Desktop (1920x1080) >> Pricing Page comparison and accordion work on Desktop (1920x1080)
- Location: e2e\responsive-viewports.spec.ts:55:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Premium').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('text=Premium').first() with timeout 5000ms
  - waiting for locator('text=Premium').first()

```

```yaml
- link "Skip to main content":
  - /url: "#public-main-content"
- banner:
  - link "FitnessTracker home":
    - /url: /
    - text: FitnessTracker Pro Wellness Platform
  - navigation "Primary":
    - link "Home":
      - /url: /
    - link "About Us":
      - /url: /about
    - link "Features":
      - /url: /features
    - link "Tutorials":
      - /url: /tutorials
    - link "Pricing":
      - /url: /pricing
    - link "Contact Us":
      - /url: /contact
  - link "Sign In":
    - /url: /login
  - link "Get Started":
    - /url: /register
- main:
  - text: Transparent Membership Architecture
  - heading "Simple Plans for Every Stage of Your Fitness Evolution." [level=1]
  - paragraph: Choose the level of guidance and telemetry that matches your goals. All available tiers are published directly from the platform catalog.
  - text: Monthly Billing
  - button "Toggle billing cycle"
  - text: Annual Billing elite
  - heading "Elite Coaching" [level=3]
  - paragraph: Includes 1-on-1 certified personal trainer matching, weekly consultation video calls, and custom diet programming.
  - text: $49.99 / mo
  - paragraph: Monthly billing cycle
  - paragraph: Catalog features
  - list:
    - listitem: Dedicated Certified Personal Trainer
    - listitem: Direct Trainer Messaging 24/7
    - listitem: Weekly Live Video Consultations
    - listitem: Custom Periodized Workout Plans
    - listitem: Tailored Nutrition & Macro Coaching
  - link "Get Started":
    - /url: /register
  - text: Popular pro
  - heading "Pro Athlete" [level=3]
  - paragraph: Complete workout programming, advanced biometrics, macro analytics, and unlimited progress tracking.
  - text: $19.99 / mo
  - paragraph: Monthly billing cycle
  - paragraph: Catalog features
  - list:
    - listitem: Unlimited Custom Workouts
    - listitem: Full Micronutrient Breakdown
    - listitem: Sleep & Recovery Analytics
    - listitem: Offline Mobile Sync
    - listitem: Exportable Health Reports
  - link "Get Started":
    - /url: /register
  - text: starter
  - heading "Starter Plan" [level=3]
  - paragraph: Basic access to workout tracking, food database, and community discussion boards.
  - text: $0.00 / mo
  - paragraph: Monthly billing cycle
  - paragraph: Catalog features
  - list:
    - listitem: Standard Workout Logging
    - listitem: Basic Nutrition Database
    - listitem: Community Discussions
    - listitem: Activity History (30 Days)
  - link "Get Started":
    - /url: /register
  - text: Live Tier Comparison
  - heading "Compare published inclusions" [level=2]
  - paragraph: This matrix is generated from the same catalog records used by the administrator and member portal.
  - button "Elite Coaching"
  - button "Pro Athlete"
  - button "Starter Plan"
  - heading "Elite Coaching" [level=3]
  - paragraph: elite
  - text: $49.99/ mo Dedicated Certified Personal Trainer Direct Trainer Messaging 24/7 Weekly Live Video Consultations Custom Periodized Workout Plans Tailored Nutrition & Macro Coaching
  - heading "Catalog-driven pricing" [level=3]
  - paragraph: Prices and features come from MongoDB, so published admin changes appear here after refresh.
  - heading "Instant plan transitions" [level=3]
  - paragraph: Members can switch tiers in the user portal, where the membership and receipt are both recorded.
  - heading "Transparent ledger" [level=3]
  - paragraph: Every membership activation creates a transaction record visible in the user receipt history.
  - text: Honest Explanations
  - heading "Frequently Asked Pricing Questions" [level=2]
  - paragraph: Everything you need to know about the live catalog, billing cycles, and plan transitions.
  - button "Live Catalog Where do these plan prices come from?" [expanded]:
    - text: Live Catalog
    - heading "Where do these plan prices come from?" [level=3]
  - paragraph: Every tier, price and feature list on this page is read from the live subscription catalog maintained by the administrator. No placeholder prices are shown.
  - button "Plan Flexibility Can I change or cancel my plan?":
    - text: Plan Flexibility
    - heading "Can I change or cancel my plan?" [level=3]
  - button "Trainer Rates Are trainer consultation fees included?":
    - text: Trainer Rates
    - heading "Are trainer consultation fees included?" [level=3]
  - button "Data Portability Do you charge extra for exporting health records?":
    - text: Data Portability
    - heading "Do you charge extra for exporting health records?" [level=3]
  - heading "Ready to begin your wellness transformation?" [level=2]
  - paragraph: Create your account to explore the complete fitness and nutrition tracking suite.
  - link "Create Free Account":
    - /url: /register
  - link "Have Questions? Contact Us":
    - /url: /contact
- contentinfo:
  - link "FitnessTracker home":
    - /url: /
    - text: FitnessTracker Pro
  - paragraph: A modern, science-backed wellness platform engineered to harmonize daily workouts, caloric intake, restful recovery, and personal coaching without complex AI dependencies.
  - text: 100 Innovation Boulevard, Suite 400, San Francisco, CA support@fitnesstracker.local +1 (800) 555-FITNESS
  - heading "Explore" [level=3]
  - list:
    - listitem:
      - link "Home":
        - /url: /
    - listitem:
      - link "About Us":
        - /url: /about
    - listitem:
      - link "Features":
        - /url: /features
    - listitem:
      - link "Video Tutorials":
        - /url: /tutorials
    - listitem:
      - link "Pricing Plans":
        - /url: /pricing
    - listitem:
      - link "Contact Us":
        - /url: /contact
  - heading "Platform Pillars" [level=3]
  - list:
    - listitem:
      - link "Workout Management":
        - /url: /features
    - listitem:
      - link "Nutrition & Macros":
        - /url: /features
    - listitem:
      - link "Health Calculators":
        - /url: /features
    - listitem:
      - link "Circadian Sleep Tracking":
        - /url: /features
    - listitem:
      - link "Certified Trainer Hub":
        - /url: /features
  - heading "Portals & Auth" [level=3]
  - list:
    - listitem:
      - link "User Portal Login":
        - /url: /login
    - listitem:
      - link "Create User Account":
        - /url: /register
    - listitem:
      - link "Trainer Access":
        - /url: /trainer/login
    - listitem:
      - link "Admin Console Login":
        - /url: /admin/login
  - paragraph: © 2026 FitnessTracker Pro & Management Platform.
  - link "Instagram":
    - /url: https://instagram.com/fitnesstracker
  - link "X / Twitter":
    - /url: https://x.com/fitnesstracker
  - button "Privacy Guidelines"
  - button "Terms of Service"
- button "Open Fitness Tracker assistant": Ask Assistant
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
  25  |         await expect(page.locator('h1')).toContainText(pg.h1Match);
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
> 61  |       await expect(page.locator('text=Premium').first()).toBeVisible();
      |                                                          ^ Error: expect(locator).toBeVisible() failed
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