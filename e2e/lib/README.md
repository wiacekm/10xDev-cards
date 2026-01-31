# E2E Framework Library

Shared helpers and utilities for Playwright E2E tests. Use this folder for:

- **Wait helpers:** e.g. `waitForToast`, `waitForRedirect` (see `wait-helpers.ts`)
- **Assertion helpers:** custom expect matchers or wrappers if needed
- **Data helpers:** test data builders (when not in fixtures)

Do not put Page Objects here; they live in `e2e/page-objects/`. For authenticated session setup, prefer the `authenticatedPage` fixture in `e2e/fixtures/auth.ts` or Playwright `storageState` for faster runs.
