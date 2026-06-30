# CLAUDE.md — `crafton-mobile`

Native **Android + iOS** app for CRAFT-ON (Expo / React Native + TypeScript).
One of several repos. The **source of truth for product, data model, API
contract, config, compliance, and i18n lives in the `crafton` repo** (`docs/`).
**Read those first** — this file pins the mobile-local essentials. Mirrors the
web client (`crafton-web`) so all three stay on one contract.

## Read first (in the `crafton` repo)
- `CLAUDE.md`, `docs/04-phase-1-spec.md` (screens in §4), `docs/06-api-contract.md`,
  `docs/07-config-and-flags.md`, `docs/08-compliance-legal.md`, `docs/11-i18n.md`.

## Locked decisions (see `crafton/docs/adr/`)
| Area | Decision |
|---|---|
| Platform | **Expo SDK 54 + React Native + TypeScript**, **expo-router** (file-based) |
| Targets | Android + iOS from one codebase (EAS Build for binaries — `eas.json`) |
| i18n | English message **keys**, default locale **`ja`**, full **`en`** (parity in CI) |
| Auth | Identifier (username/email/phone)+password → **API session token**; Firebase phone OTP **only at registration** (ADR 0009). Dev/CI use a **fake** OTP token matching the API's fake verifier. Token stored in **expo-secure-store** |
| API types | generated from the backend **OpenAPI** (`npm run gen:api`) — no hand-maintained duplicates |
| Money/time | integer **JPY**; times display **Asia/Tokyo** |
| Tests | Jest (logic/unit) |

## Layout
```
app/                 expo-router routes (login, onboarding, (tabs), jobs/[id],
                     post-job, my-jobs, applications, history, devices, matchings/[id])
src/
  lib/api/           client.ts (typed), models.ts (from schema.ts), schema.ts (generated)
  lib/auth/          context.tsx (AuthProvider/useAuth), storage.ts (SecureStore), fakeToken.ts
  lib/               config.ts, device.ts, format.ts, useAsync.ts, useApiError.ts, trades.ts
  i18n/              provider + ICU-style {param} interpolation (reuses the web catalogs)
  theme/             light/dark tokens + provider
  components/        ui kit, JobCard, StatusBadge, Chat, Toast, LanguageThemeBar
messages/{ja,en}.json  UI catalogs (keep keys in parity)
tests/               Jest unit tests + module mocks
```

## Conventions
- **No hardcoded user-facing strings** — everything via i18n keys; add to **both**
  `messages/ja.json` and `messages/en.json` in the same change (CI enforces parity,
  also covered by a unit test).
- **Don't hand-edit `src/lib/api/schema.ts`** — regenerate via `npm run gen:api`.
- Talk to the API only through `ApiClient`; surface `{error:{code,message}}` as `ApiError`.
- The contact-masking warning shown in chat is informational; masking is
  **authoritative on the server** (docs/08) — never rely on client masking.
- Config precedence: `EXPO_PUBLIC_*` env → `app.json` `extra` → built-in default
  (see `src/lib/config.ts`). Never hardcode business limits — they come from the API.
- Keep screens mobile-first; reuse the shared `ui` kit and theme tokens.

## Quality gates (run before committing)
`npm run i18n:check && npm run lint && npm run typecheck && npm test && npx expo export --platform all`
Then update `crafton/docs/STATUS.md`.
