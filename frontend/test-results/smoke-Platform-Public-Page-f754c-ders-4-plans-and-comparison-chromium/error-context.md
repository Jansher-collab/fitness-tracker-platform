# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.ts >> Platform Public Pages E2E >> Pricing Page renders 4 plans and comparison
- Location: e2e\smoke.spec.ts:22:3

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
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Platform Public Pages E2E', () => {
  4  |   test('Home Page renders header and hero', async ({ page }) => {
  5  |     await page.goto('/');
  6  |     await expect(page.locator('header')).toContainText('FitnessTracker');
  7  |     await expect(page.locator('h1')).toContainText('Elevate Movement');
  8  |   });
  9  | 
  10 |   test('About Page renders story and mission', async ({ page }) => {
  11 |     await page.goto('/about');
  12 |     await expect(page.locator('h1')).toContainText('Grounded in Science');
  13 |     await expect(page.locator('text=Our Mission')).toBeVisible();
  14 |   });
  15 | 
  16 |   test('Features Page renders categories and capabilities', async ({ page }) => {
  17 |     await page.goto('/features');
  18 |     await expect(page.locator('h1')).toContainText('23 Precision Disciplines');
  19 |     await expect(page.locator('text=Training & Movement Science')).toBeVisible();
  20 |   });
  21 | 
  22 |   test('Pricing Page renders 4 plans and comparison', async ({ page }) => {
  23 |     await page.goto('/pricing');
  24 |     await expect(page.locator('h1')).toContainText('Simple Plans for Every Stage');
  25 |     await expect(page.locator('text=Free').first()).toBeVisible();
  26 |     await expect(page.locator('text=Basic').first()).toBeVisible();
> 27 |     await expect(page.locator('text=Premium').first()).toBeVisible();
     |                                                        ^ Error: expect(locator).toBeVisible() failed
  28 |     await expect(page.locator('text=Pro').first()).toBeVisible();
  29 |   });
  30 | 
  31 |   test('Contact Page renders interactive inquiry form', async ({ page }) => {
  32 |     await page.goto('/contact');
  33 |     await expect(page.locator('h1')).toContainText('Get in Touch with Our');
  34 |     await expect(page.locator('input#fullName')).toBeVisible();
  35 |     await expect(page.locator('input#email')).toBeVisible();
  36 |     await expect(page.locator('textarea#message')).toBeVisible();
  37 |   });
  38 | });
  39 | 
```