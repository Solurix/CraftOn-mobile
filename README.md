> ⚠️ **This repository has moved.** CRAFT-ON is now a single **monorepo** at
> [`Solurix/CraftOn-infra`](https://github.com/Solurix/CraftOn-infra)
> (see `docs/adr/0010-monorepo.md`). This repo is a **read-only archive** — all
> new work happens in the monorepo. Its git history stays here.

# crafton-mobile

Native **Android + iOS** app for CRAFT-ON — construction-site spot matching for
workers and contractors. Built with **Expo (React Native) + TypeScript** and
**expo-router**, sharing the backend contract, i18n catalogs, and auth model with
[`crafton-web`](../crafton-web). The product/data/API source of truth is the
`crafton` infra repo (`docs/`).

## Why Expo / React Native

One TypeScript codebase ships both platforms, reuses the team's React skills, and
consumes the **same OpenAPI-generated types** and **same `messages/{ja,en}.json`**
catalogs as the web app — so the three clients can't drift on the contract or copy.

## Stack

| Area | Choice |
|---|---|
| Framework | Expo SDK 54, React Native 0.81, expo-router (file-based) |
| Language | TypeScript (strict) |
| API types | generated from the backend OpenAPI (`npm run gen:api`) — never hand-edited |
| Auth | identifier+password → API session token; fake phone-OTP at signup (matches the API's fake verifier); token in `expo-secure-store` |
| i18n | ja default + full en, English keys, **100% parity enforced** (script + test + CI) |
| Money/time | integer JPY; times display Asia/Tokyo |
| State | `useAsync` hook over the typed `ApiClient` (same shape as web) |
| Tests | Jest (logic/unit) |

## Layout

```
app/                         expo-router routes
  _layout.tsx                providers + Stack + auth gate
  index.tsx                  entry redirect
  login.tsx, onboarding.tsx  auth + profile creation
  (tabs)/                    jobs · matchings · notifications · profile
  jobs/[id]/                 detail + applicants
  post-job, my-jobs,
  applications, history,
  devices, matchings/[id]    (chat + lifecycle + review)
src/
  lib/api/                   schema.ts (generated), models.ts, client.ts
  lib/auth/                  context.tsx, storage.ts (SecureStore), fakeToken.ts
  lib/                       config, device, format, useAsync, useApiError, trades
  i18n/                      provider + ICU-style {param} interpolation
  theme/                     light/dark tokens + provider
  components/                ui kit, JobCard, StatusBadge, Chat, Toast, …
messages/{ja,en}.json        shared UI catalogs (parity-enforced)
tests/                       Jest unit tests + module mocks
```

## Develop

```bash
npm install
npm start                 # Expo dev server; press a/i, or scan with Expo Go
npm run android           # or: npm run ios
```

Point the app at a backend with env (baked at build time by Expo):

```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000 EXPO_PUBLIC_AUTH_MODE=fake npm start
```

Defaults come from `app.json` → `extra` (`http://localhost:8000`, `fake`).

## Quality gates (run before committing)

```bash
npm run i18n:check && npm run lint && npm run typecheck && npm test
npx expo export --platform all   # Metro bundle smoke build
```

## Building store binaries (EAS)

Native binaries are produced with **EAS Build** (profiles in `eas.json`):

```bash
npm i -g eas-cli
eas login
eas build --profile preview --platform all      # internal APK + iOS simulator/dev
eas build --profile production --platform all    # store builds
```

CI runs the quality gates + a Metro bundle on every push; the EAS build job is
manual (`workflow_dispatch`) and needs an `EXPO_TOKEN` repo secret.

## Conventions

- **No hardcoded user-facing strings** — everything via i18n keys, added to **both**
  `messages/ja.json` and `messages/en.json` in the same change (CI enforces parity).
- **Don't hand-edit `src/lib/api/schema.ts`** — regenerate via `npm run gen:api`.
- Talk to the API only through `ApiClient`; surface `{error:{code,message}}` as `ApiError`.
- Contact-masking shown in chat is informational; masking is **authoritative on the
  server** (docs/08) — never rely on the client for it.
