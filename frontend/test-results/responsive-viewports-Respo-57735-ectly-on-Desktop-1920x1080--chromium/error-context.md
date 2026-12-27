# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: responsive-viewports.spec.ts >> Responsiveness on Desktop (1920x1080) >> Home Page hero and pillars render correctly on Desktop (1920x1080)
- Location: e2e\responsive-viewports.spec.ts:36:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Simulated Academic Billing').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('text=Simulated Academic Billing').first() with timeout 5000ms
  - waiting for locator('text=Simulated Academic Billing').first()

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
  - text: Empower Your Performance & Physique
  - heading "Transform Your Body With Precision Data & Elite Coaching" [level=1]
  - paragraph: Science-backed workout protocols, biometric meal tracking, and accredited coaching in one unified platform.
  - link "Start Your Free Trial":
    - /url: /register
  - link "Explore Features":
    - /url: /features
  - text: Rule-Based
  - paragraph: Mifflin-St Jeor math
  - text: 3 Portals
  - paragraph: User, Trainer, Admin
  - text: Certified
  - paragraph: Verified trainer roster
  - img "Active athlete engaged in strength training"
  - paragraph: Daily Calorie Burn Target
  - paragraph: 2,480 kcal • 100% On Track
  - text: Optimal Architectural Vision
  - heading "A Unified Ecosystem for Disciplined, Sustainable Health." [level=2]
  - paragraph: "Traditional fitness apps often force users to juggle three separate tools: one for lifting logs, another for barcode food scanning, and third-party chat tools for personal trainers. Most rely on unreliable predictive AI models that invent arbitrary caloric targets."
  - paragraph: Our platform delivers a coherent, rule-based approach. We combine comprehensive workout tracking, transparent macronutrient calculation, recovery sleep monitoring, and accredited trainer collaboration under a single, highly performant MERN architecture.
  - heading "Certified Trainer Accreditation" [level=3]
  - paragraph: Administrator-vetted credentials & license verification.
  - heading "Single System Administrator" [level=3]
  - paragraph: Centralized curation of verified foods & trainer rosters.
  - heading "Membership Billing Ledger" [level=3]
  - paragraph: Plan changes create persisted subscriptions and payment records.
  - text: Pillar I
  - heading "Holistic Data Interoperability" [level=3]
  - paragraph: Workout strain directly informs your daily hydration and calorie recovery targets, creating a unified feedback loop.
  - text: Pillar II
  - heading "Trainer Accountability Hub" [level=3]
  - paragraph: Trainers design custom exercise and meal blueprints, inspect client logs with consent, and hold structured consultations.
  - text: Pillar III
  - heading "Verified Community Energy" [level=3]
  - paragraph: Participate in monthly community challenges, follow peers, and earn tangible achievements without commercial algorithms.
  - text: Core Capabilities
  - heading "Six Comprehensive Wellness Pillars" [level=2]
  - paragraph: Engineered with depth and purpose to support both self-directed athletes and coached clients.
  - img "Athlete performing barbell lift with precise biomechanics"
  - text: Movement Sets • Reps • RPE • Timers Pillar 01
  - heading "Workout Tracking" [level=3]
  - paragraph: Log strength sets, reps, resistance, and cardio metrics with integrated rest timers and scheduled routine calendars.
  - text: Includes Periodization & Stopwatch
  - link "Explore Details":
    - /url: /features
  - img "Nutrient dense fresh food bowl"
  - text: Fuel Macro Precision Pillar 02
  - heading "Nutrition & Macros" [level=3]
  - paragraph: Accurately monitor caloric intake, protein ratios, and micronutrients backed by a structured food ingredient library.
  - text: Mifflin-St Jeor Engine Zero AI Guesswork Admin Curated DB
  - link "Details":
    - /url: /features
  - text: Growth Pillar 03
  - heading "Progress Analytics" [level=3]
  - paragraph: Visual volume progression, weekly weigh-ins, transformation photo timelines, and automated summary reports.
  - text: Recharts Volume Progression +14.2% Strength Index jsPDF & CSV Exports
  - link "Explore Details":
    - /url: /features
  - img "Restorative breathing and yoga recovery"
  - text: Vitality Circadian Balance Pillar 04
  - heading "Health & Recovery" [level=3]
  - paragraph: Track daily hydration levels, sleep cycle quality, and compute precise rule-based metabolic rates (BMR/TDEE).
  - text: Circadian Sleep Latency
  - link "Explore Details":
    - /url: /features
  - img "Two athletes encouraging each other during workout"
  - text: Culture Peer Encouragement Pillar 05
  - heading "Fitness Community" [level=3]
  - paragraph: Engage in motivational challenges, celebrate milestone badges, and exchange verified training tips with peers.
  - text: Ad-Free Social Space
  - link "Details":
    - /url: /features
  - img "Professional trainer reviewing client training log"
  - text: Guidance Accredited Vetted Professionals Pillar 06
  - heading "Trainer Consultation" [level=3]
  - paragraph: Collaborate with vetted fitness professionals for bespoke workout splits, customized meal protocols, and 1-on-1 reviews.
  - text: Socket.IO Duplex Messaging
  - link "Explore Details":
    - /url: /features
  - text: Structured Methodology
  - heading "How the Platform Guides Your Progress" [level=2]
  - paragraph: From day one baseline calculations to long-term milestone achievements.
  - img "Define Your Physical Profile"
  - text: 01 Phase 1 • Intake & Baseline Deterministic Math
  - heading "Define Your Physical Profile" [level=3]
  - paragraph: Input biometric markers, activity levels, and personal health goals. Our rule-based engine calculates baseline caloric and expenditure requirements without guesswork.
  - text: Phase 1 Calibrated
  - img "Adopt Tailored Routines"
  - text: 02 Phase 2 • Routine Architecture Periodization Splits
  - heading "Adopt Tailored Routines" [level=3]
  - paragraph: Select verified workout splits and nutritional targets designed for strength, endurance, or recomposition, or follow a trainer-assigned plan.
  - text: Phase 2 Calibrated
  - img "Log Daily Movement & Fuel"
  - text: 03 Phase 3 • Active Execution Live Telemetry
  - heading "Log Daily Movement & Fuel" [level=3]
  - paragraph: Record exercises with live timers, track hydration and sleep, and log meals with precise macronutrient breakdowns and immediate feedback.
  - text: Phase 3 Calibrated
  - img "Analyze & Refine Progress"
  - text: 04 Phase 4 • Systematic Review Accredited Review
  - heading "Analyze & Refine Progress" [level=3]
  - paragraph: Review weekly trendlines, celebrate milestone badges, and export comprehensive PDF health digests for self-review or trainer consultations.
  - text: Phase 4 Calibrated Why It Matters
  - heading "Built Around Principles, Not Gimmicks." [level=2]
  - paragraph: We believe health transformation requires reliable measurement, transparent feedback, and human expertise. Discover the structural benefits that set our platform apart.
  - link "Learn more about our wellness philosophy":
    - /url: /about
  - heading "100% Deterministic Science" [level=3]
  - paragraph: Zero generative AI guesswork. All caloric calculations, heart-rate zones, and volume loads use proven scientific formulas such as Mifflin-St Jeor and progressive overload principles.
  - heading "Unified Holistic Dashboard" [level=3]
  - paragraph: Eliminate fragmented apps. Your workouts, meal plans, water intake, sleep quality, and body metrics reside in one integrated, responsive workspace.
  - heading "Certified Trainer Connection" [level=3]
  - paragraph: Access authenticated, certified trainers with verified credentials. Receive customized training plans and real-time guidance directly within the platform.
  - heading "Privacy & Data Portability" [level=3]
  - paragraph: Your physical health metrics belong to you. Export comprehensive PDF reports and CSV logs anytime without proprietary platform lock-in.
  - paragraph: "23"
  - paragraph: Feature Disciplines
  - paragraph: Covering training, diet, recovery & community
  - paragraph: 100%
  - paragraph: Rule-Based Calculations
  - paragraph: Zero hallucinated AI formulas or paid APIs
  - paragraph: "3"
  - paragraph: Dedicated Portals
  - paragraph: Tailored for Users, Trainers, and Administration
  - paragraph: "4"
  - paragraph: Membership Tiers
  - paragraph: Flexible progression from Free to Pro Coaching
  - text: Ready for Immediate Onboarding
  - heading "Start Your Structured Wellness Journey Today." [level=2]
  - paragraph: Gain immediate access to custom workout logs, rule-based nutrition trackers, health calculators, and our supportive community.
  - link "Create Free Account":
    - /url: /register
  - link "View Membership Tiers":
    - /url: /pricing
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
> 52  |       await expect(page.locator('text=Simulated Academic Billing').first()).toBeVisible();
      |                                                                             ^ Error: expect(locator).toBeVisible() failed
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