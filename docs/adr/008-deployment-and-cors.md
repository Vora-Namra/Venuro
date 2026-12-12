# ADR-008: Cloud Deployment & Cross-Origin Session Strategy

## 1. Context
Venuro is deployed with a separated frontend (Vercel) and backend API (Render/Railway) connected to Neon PostgreSQL.

## 2. Problem
Cross-origin browser requests (`vercel.app` → `onrender.com`) strip `SameSite=Lax` cookies unless either same-origin proxying or `SameSite=None; Secure` + explicit CORS is configured.

## 3. Considered Alternatives
1. **Vercel `/api/*` rewrite proxy**: Keeps frontend & `/api` effectively same-origin on the browser domain.
2. **Explicit `CORS_ORIGIN` + `COOKIE_SAME_SITE=none` + `COOKIE_SECURE=true` + `trust proxy`**: Standard HTTPS cross-origin `HttpOnly` cookie configuration with `X-CSRF-Token` double-submit header.

## 4. Decision
Support **explicit `CORS_ORIGIN` allowlist + `trust proxy` + configurable `COOKIE_SAME_SITE` / `COOKIE_SECURE`**, paired with an optional `vercel.json` `/api/*` rewrite or direct `VITE_API_URL`.

## 5. Reasoning
- Works cleanly across Render/Railway + Vercel without locking into one host's proxy behavior.
- Preserves `HttpOnly` JWT security and double-submit CSRF protection in production over TLS.

## 6. Consequences
- Production backend env must set `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none` (if cross-origin), and exact `CORS_ORIGIN`.

## 7. Testing Implications
- Post-deployment smoke checks verify `/api/health`, `/api/ready`, registration/login cookies, booking, and cancellation on the live URLs.
