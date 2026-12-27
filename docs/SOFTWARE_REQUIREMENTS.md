# Software Requirements Specification (SRS)
## Fitness Tracker & Management Platform

### 1. Introduction
The Fitness Tracker & Management Platform is a full-featured MERN (MongoDB, Express, React, Node.js) and TypeScript platform designed for comprehensive fitness tracking, nutritional planning, trainer consultation, and administrative governance.

### 2. User Roles & Management Panels
The system features exactly three management panels:
1. **User Panel (30 pages):** Daily logging, workouts, nutrition, hydration, sleep, progress photos, goal setting, social community, challenges, and trainer bookings.
2. **Trainer Panel (12 pages):** Client roster management, custom workout plan design, diet plan assignment, appointment scheduling, and progress tracking.
3. **Admin Panel (21 pages):** Complete platform management, user/trainer management, trainer certification verification, subscription tiers, simulated revenue analytics, content CMS, and audit logs. Exactly one authorized Admin account exists. No Super Admin role.

### 3. Functional Requirements
- **Public Website (5 pages):** Landing page, About Us, Features, Pricing Tiers, and Contact Form.
- **Authentication Gateway (6 pages):** User Registration, User Login, Forgot Password, Reset Password, Trainer Login, and Admin Login.
- **Rule-Based Engine:** Nutrition, calorie recommendations, and workout volume use deterministic rule-based algorithms (e.g. Mifflin-St Jeor) without paid AI APIs.
- **Simulated Payments:** Academic demonstration payment ledger with mock checkout and transaction logs.
