# Frontend Architecture

- **Entry Point:** `src/main.tsx` -> `src/App.tsx` -> `src/app/providers/AppProviders.tsx`
- **Routing:** React Router v7 with 74 routes mapped in `src/app/router/index.tsx` and constants in `src/app/router/routePaths.ts`.
- **Layouts:**
  - `PublicLayout`
  - `AuthLayout`
  - `UserLayout`
  - `TrainerLayout`
  - `AdminLayout`
- **Guards:** `ProtectedRoute` (authentication state) and `RoleGuard` (User, Trainer, Admin).
- **Styling:** Tailwind CSS v4 via `@tailwindcss/vite` and `src/styles/globals.css`.
