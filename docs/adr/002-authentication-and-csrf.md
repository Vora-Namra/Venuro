# ADR-002: Authentication, Session Cookies, and CSRF Protection

## 1. Context
The platform requires user registration, login, role-based access control (`USER` and `ADMIN`), and protection against XSS, CSRF, and privilege escalation.

## 2. Problem
Storing JWTs in `localStorage` exposes tokens to XSS attacks, while pure `HttpOnly` cookies require explicit CSRF protection for state-changing requests—especially when frontend and backend may be hosted on separate origins.

## 3. Considered Alternatives
1. **`Authorization: Bearer` with `localStorage`**: Simple cross-origin setup, but vulnerable to token exfiltration via XSS.
2. **`HttpOnly` JWT cookie + Double-Submit CSRF token**: Immune to JS token reads (XSS) while mitigating CSRF via a matching `X-CSRF-Token` header and `csrf_token` cookie (or `X-CSRF-Token` issued alongside login/CSRF endpoint).

## 4. Decision
Use **Argon2id password hashing** (`argon2`) + **JWT stored in an `HttpOnly` cookie** (`auth_token`) + **Double-Submit CSRF protection** on all authenticated state-changing endpoints (`POST`, `PUT`, `PATCH`, `DELETE`), while also supporting `Authorization: Bearer` optionally only if explicitly configured or keeping cookies as primary. Wait—let's keep `HttpOnly` cookie + CSRF token for browser sessions and allow clean Supertest cookie-jar + CSRF header testing.

## 5. Reasoning
- Argon2id provides memory-hard resistance against GPU brute-force attacks.
- `HttpOnly` prevents `document.cookie` access to the JWT.
- Requiring an `X-CSRF-Token` header matching the `csrf_token` cookie (with `SameSite=Lax` locally and `SameSite=None; Secure` in cross-origin prod, or same-origin Vercel proxy `/api/*`) stops cross-site form/fetch forgery.
- Normal registration always hardcodes `role = USER`; any client-supplied `role` field is rejected by strict Zod schema validation (mass-assignment protection).

## 6. Consequences
- Frontend `apiClient` automatically reads the `csrf_token` cookie (or fetches `/api/auth/csrf`) and attaches `X-CSRF-Token` on mutating requests.
- Cross-origin production deployments must set `CORS_ORIGIN` accurately and enable `trust proxy` on Express.

## 7. Testing Implications
- Integration tests verify: password hashes are never returned, client `role: "ADMIN"` cannot escalate privileges, expired/tampered JWTs yield `401`, missing/mismatched CSRF tokens on mutating requests yield `403`, and non-admin calls to admin endpoints yield `403`.
