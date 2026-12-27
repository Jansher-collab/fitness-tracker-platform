# Security Guidelines

- **Password Storage:** bcrypt with salt rounds >= 10.
- **HTTP Headers:** Helmet integration for Content-Security-Policy and header hardening.
- **CORS:** Restricted origin to registered client URLs.
- **Rate Limiting:** IP-based request throttling on authentication endpoints (max 20 req/15m) and general API (max 200 req/15m).
- **Input Sanitization:** Strict Zod schema parsing on all mutating endpoints.
