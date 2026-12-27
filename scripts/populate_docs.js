const fs = require('fs');

const docs = {
  'docs/SOFTWARE_REQUIREMENTS.md': `# Software Requirements Specification (SRS)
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
`,

  'docs/PROJECT_OVERVIEW.md': `# Project Overview
## Fitness Tracker & Management Platform

The platform delivers an end-to-end fitness ecosystem with 74 pages and 35 backend modules:
- **Frontend:** React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + React Router v7 + Zustand + Recharts + FullCalendar + jsPDF + PapaParse.
- **Backend:** Node.js + Express 5 + TypeScript + MongoDB + Mongoose 9 + Socket.IO 4 + JWT + bcrypt.
- **Testing:** Vitest + React Testing Library + Jest + Supertest + Playwright (Chromium, Firefox, WebKit).
`,

  'docs/SYSTEM_ARCHITECTURE.md': `# System Architecture

The platform follows a layered client-server architecture:
1. **Presentation Layer:** React SPA with Vite, modular layout system (Public, Auth, User, Trainer, Admin), and client-side routing.
2. **API & Communication Layer:** Express REST API under \`/api/v1\` with Socket.IO real-time duplex communications.
3. **Domain Layer:** 35 independent feature modules each containing Models, Controllers, Services, Routes, Validation, and Types.
4. **Data Persistence Layer:** MongoDB with Mongoose ODM schemas, indexes, and referential integrity.
`,

  'docs/FRONTEND_ARCHITECTURE.md': `# Frontend Architecture

- **Entry Point:** \`src/main.tsx\` -> \`src/App.tsx\` -> \`src/app/providers/AppProviders.tsx\`
- **Routing:** React Router v7 with 74 routes mapped in \`src/app/router/index.tsx\` and constants in \`src/app/router/routePaths.ts\`.
- **Layouts:**
  - \`PublicLayout\`
  - \`AuthLayout\`
  - \`UserLayout\`
  - \`TrainerLayout\`
  - \`AdminLayout\`
- **Guards:** \`ProtectedRoute\` (authentication state) and \`RoleGuard\` (User, Trainer, Admin).
- **Styling:** Tailwind CSS v4 via \`@tailwindcss/vite\` and \`src/styles/globals.css\`.
`,

  'docs/BACKEND_ARCHITECTURE.md': `# Backend Architecture

- **Entry Points:** \`src/server.ts\` (HTTP & WebSocket listener) and \`src/app.ts\` (Express application).
- **Middlewares:**
  - \`authenticate\`: JWT Bearer token validation
  - \`requireRole\`: Role-based access control (User, Trainer, Admin)
  - \`validate\`: Zod request body validation
  - \`errorHandler\`: Centralized operational error formatting
  - \`generalRateLimiter\` & \`authRateLimiter\`: Express-rate-limit protection
  - \`upload\`: Multer file attachment handler
- **Modules (35 total):** Each module self-contained with typed models, services, controllers, and validation.
`,

  'docs/DATABASE_DESIGN.md': `# Database Design

The MongoDB database (\`fitness_tracker\`) stores 40 collections across 35 feature modules:
- Users & Profiles (\`users\`)
- Trainers & Credentials (\`trainers\`)
- Admin Authority (\`admins\`)
- RBAC (\`roles\`, \`permissions\`)
- Workouts & Exercises (\`workouts\`, \`exercises\`, \`workout_plans\`)
- Nutrition & Meals (\`nutrition_logs\`, \`food_items\`, \`meal_plans\`)
- Wellness Logs (\`water_logs\`, \`sleep_logs\`, \`progress_records\`, \`fitness_goals\`)
- Social Community (\`posts\`, \`challenges\`, \`achievements\`)
- Commerce & Billing (\`subscriptions\`, \`payments\`, \`coupons\`, \`referrals\`)
- Operations (\`appointments\`, \`messages\`, \`reviews\`, \`support_tickets\`, \`activity_logs\`, \`audit_logs\`, \`system_settings\`, \`backup_records\`)
`,

  'docs/DATABASE_RELATIONSHIPS.md': `# Database Relationships

- **User -> Workouts / Nutrition / Progress:** 1-to-many relationship referenced by \`userId\`.
- **Trainer -> Clients:** 1-to-many relationship with user reference.
- **Trainer -> Workout Plans / Diet Plans:** 1-to-many relationship with client reference.
- **Appointments:** Many-to-many linkage between \`userId\` and \`trainerId\`.
- **Messages:** Threaded bi-directional records between users and trainers.
`,

  'docs/API_DOCUMENTATION.md': `# API Documentation

Base URL: \`/api/v1\`

### Endpoints Overview
Each of the 35 feature modules exposes RESTful endpoints:
- \`GET /api/v1/<module>\`: Retrieve paginated list
- \`GET /api/v1/<module>/:id\`: Retrieve record by ID
- \`POST /api/v1/<module>\`: Create new record (validated with Zod)
- \`PATCH /api/v1/<module>/:id\`: Update record (validated with Zod)
- \`DELETE /api/v1/<module>/:id\`: Remove record

### Health Check
- \`GET /health\`: System health and status endpoint
`,

  'docs/AUTHENTICATION_AND_RBAC.md': `# Authentication & Role-Based Access Control (RBAC)

### Rules
1. **Three Roles:** \`user\`, \`trainer\`, \`admin\`.
2. **Single Admin:** Only one provisioned administrator account. No public admin registration endpoint.
3. **No Super Admin:** Admin holds all platform governance permissions.
4. **JWT Flow:** Access tokens (15m expiry) and Refresh tokens (7d expiry).
`,

  'docs/SECURITY_GUIDELINES.md': `# Security Guidelines

- **Password Storage:** bcrypt with salt rounds >= 10.
- **HTTP Headers:** Helmet integration for Content-Security-Policy and header hardening.
- **CORS:** Restricted origin to registered client URLs.
- **Rate Limiting:** IP-based request throttling on authentication endpoints (max 20 req/15m) and general API (max 200 req/15m).
- **Input Sanitization:** Strict Zod schema parsing on all mutating endpoints.
`,

  'docs/DEVELOPMENT_ROADMAP.md': `# Development Roadmap

- **Phase 1: Project Blueprint & Dependency Audit:** [COMPLETED]
- **Phase 2: Authentication & Core Models:** Seed single admin, register/login workflows.
- **Phase 3: User Panel Core Features:** Workout logging, nutrition calculation, progress tracking.
- **Phase 4: Trainer Panel Features:** Client assignment, plan creation, appointment scheduling.
- **Phase 5: Admin Panel Features:** Platform oversight, trainer approval, audit logs.
`,

  'docs/TESTING_STRATEGY.md': `# Testing Strategy

- **Frontend Unit Testing:** Vitest + React Testing Library for component rendering and hooks.
- **Frontend E2E Testing:** Playwright across Chromium, Firefox, and WebKit browser engines.
- **Backend Unit & Integration Testing:** Jest + Supertest for REST API contracts and middleware validation.
`,

  'docs/DEPLOYMENT_GUIDE.md': `# Deployment Guide

### Frontend
- Build command: \`npm run build\` inside \`/frontend\`.
- Output: \`/frontend/dist\` static assets ready for Nginx/Vercel/Cloudflare Pages.

### Backend
- Build command: \`npm run build\` inside \`/backend\`.
- Production start: \`npm start\` (\`node dist/server.js\`).
`,

  'docs/BACKUP_AND_RECOVERY.md': `# Backup and Recovery

- **Database Backup:** \`mongodump\` scheduled snapshot routines recorded in \`backup_records\` collection.
- **File Backups:** Upload directory snapshotting for user progress photos and trainer certificates.
`,

  'docs/USER_MANUAL.md': `# User Manual

Guide for general users navigating the 30 user panel pages, tracking workouts, logging meals, monitoring hydration, and scheduling trainer consultations.
`,

  'docs/TRAINER_MANUAL.md': `# Trainer Manual

Guide for certified trainers managing their client roster, building custom workout and nutrition plans, and holding appointments.
`,

  'docs/ADMIN_MANUAL.md': `# Admin Manual

Guide for the sole system administrator managing users, reviewing trainer verification documents, inspecting financial analytics, and overseeing platform security.
`
};

for (const [file, content] of Object.entries(docs)) {
  fs.writeFileSync(file, content.trim() + '\n', 'utf8');
}

console.log('All 17 project documentation files populated successfully.');
