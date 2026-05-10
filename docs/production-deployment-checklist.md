# Production Deployment Checklist

This checklist is for the Hugmeid Phase 1 production cutover. It documents the required configuration and verification steps only; it does not authorize an actual deployment by itself.

## Required Environment

Configure these values in Vercel production and in local `.env.local` only when needed for verification. Do not commit real values.

| Variable | Scope | Required for production | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_NAME` | Browser | Yes | Display name. |
| `NEXT_PUBLIC_APP_DESCRIPTION` | Browser | Yes | Metadata description. |
| `NEXT_PUBLIC_SITE_URL` | Browser | Yes | Must be the production HTTPS origin. |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser/server | Yes | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser/server | Yes | Public anon key. Browser use is limited to public reads. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | Route Handlers, seed, and batch only. Never expose to browser code. |
| `NEXT_PUBLIC_LIFF_ID` | Browser | Yes | LIFF app ID for the production LINE channel. |
| `NEXT_PUBLIC_LINE_LOGIN_URL` | Browser | Optional | External LINE Login URL for non-LIFF entry points, if used. |
| `LINE_CHANNEL_ID` | Server only | Yes | Used to verify LIFF ID tokens. |
| `LINE_CHANNEL_SECRET` | Server only | Required by LINE operations | Keep server-only even where current Phase 1 routes do not consume it yet. |
| `LINE_CHANNEL_ACCESS_TOKEN` | Server only | Required before push jobs | Future push/batch delivery token. |
| `SESSION_SECRET` | Server only | Yes | Use a high-entropy production-only secret. Rotating it invalidates existing Hugmeid sessions. |
| `HUGMEID_DEV_MOCK_AUTH` | Server only | Yes, set to `false` | The code also blocks this fallback when `NODE_ENV=production`. |
| `NEXT_PUBLIC_DEFAULT_APPLY_URL` | Browser | Optional | Fallback apply URL while per-job URLs are incomplete. |
| `NEXT_PUBLIC_SYLLABUS_URL` | Browser | Optional | External syllabus link. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Browser | Yes | Public support contact. |

## Vercel

- Set the production project root to the repository root.
- Use Node.js 20.9.0 or newer.
- Keep the build command as `npm run build`.
- Configure all required production environment variables in Vercel project settings.
- Confirm preview and production deployments use separate Supabase and LINE credentials unless intentionally sharing a staging environment.
- Confirm `NEXT_PUBLIC_SITE_URL` matches the final production origin exactly.
- Keep `HUGMEID_DEV_MOCK_AUTH=false` in production.

## Supabase

- Apply migrations in `supabase/migrations/` in filename order.
- Run `supabase/verify_phase1_security.sql` in SQL Editor after migrations and before cutover.
- Confirm public tables only expose Phase 1 public content.
- Confirm private tables do not have broad anonymous or authenticated read policies.
- Keep service role keys out of browser code, logs, documentation, and client bundles.
- Use `supabase/README.md` for the migration and seed procedure. Development seed data is not a production bootstrap path.

## LINE

- Configure the production LIFF app with the final production URL.
- Set `NEXT_PUBLIC_LIFF_ID` to the production LIFF app ID.
- Set `LINE_CHANNEL_ID` to the channel that issues the LIFF ID tokens.
- Keep channel secrets and access tokens server-only.
- Confirm the Route Handler session flow is `LIFF ID token -> /api/auth/line/session -> Hugmeid session cookie`.
- Do not expose raw `line_uid` in cookies, API responses, logs, or client state.

## Failure Modes

- Missing Supabase config keeps `/api/health` available with `db: "not_configured"` so deployment health can distinguish app boot from database setup.
- Public API routes that require Supabase return generic service-unavailable responses when Supabase config is missing.
- Missing `LINE_CHANNEL_ID` makes LINE ID token verification unavailable and returns a generic auth service error.
- Missing `SESSION_SECRET` prevents session creation and returns a generic session service error.
- `HUGMEID_DEV_MOCK_AUTH=true` is ignored in production by code guard, but production config must still set it to `false`.

## Release Gate

Run and record the result of:

```sh
npm run test
npm run typecheck
npm run build
npm audit --audit-level=moderate
```

Do not deploy while any of these are failing. A failing audit blocks production deployment, and any failing release-gate command must be fixed by a focused remediation PR before production deployment.

### Audit Remediation Status

As of the release-candidate stabilization update, `npm audit --audit-level=moderate` passes after upgrading Next.js and pinning the PostCSS override used by the dependency tree. Keep the audit command in the release record, and treat any future failure as a production deployment blocker until a focused remediation PR lands and the audit gate passes.

## Cutover Steps

1. Confirm the latest `develop` commit is the intended release candidate.
2. Confirm all Phase 1 production-readiness PRs are merged and CI is green.
3. Apply Supabase migrations in order.
4. Run `supabase/verify_phase1_security.sql` and keep the result in the deployment record.
5. Configure Vercel production environment variables.
6. Configure LINE LIFF endpoint and channel settings for the production origin.
7. Deploy the Vercel production build.
8. Smoke test `/api/health`, LIFF login, `/api/me`, bookmarks, timetable, and class detail personal APIs.
9. Confirm no raw LINE identifiers, service keys, LINE tokens, or internal error details are visible in API responses.
10. Monitor Vercel and Supabase logs for authentication, RLS, and server-only key boundary errors.
