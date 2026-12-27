# Authentication & Role-Based Access Control (RBAC)

### Rules
1. **Three Roles:** `user`, `trainer`, `admin`.
2. **Single Admin:** Only one provisioned administrator account. No public admin registration endpoint.
3. **No Super Admin:** Admin holds all platform governance permissions.
4. **JWT Flow:** Access tokens (15m expiry) and Refresh tokens (7d expiry).
