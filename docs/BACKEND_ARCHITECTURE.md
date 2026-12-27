# Backend Architecture

- **Entry Points:** `src/server.ts` (HTTP & WebSocket listener) and `src/app.ts` (Express application).
- **Middlewares:**
  - `authenticate`: JWT Bearer token validation
  - `requireRole`: Role-based access control (User, Trainer, Admin)
  - `validate`: Zod request body validation
  - `errorHandler`: Centralized operational error formatting
  - `generalRateLimiter` & `authRateLimiter`: Express-rate-limit protection
  - `upload`: Multer file attachment handler
- **Modules (35 total):** Each module self-contained with typed models, services, controllers, and validation.
