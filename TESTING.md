# Testing Guide

This document describes the testing setup and practices for the 10xCards project. For a quick reference of commands and code patterns, see [TESTING-CHEATSHEET.md](./TESTING-CHEATSHEET.md).

## Table of Contents

- [Overview](#overview)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [Unit testing (Vitest)](#unit-testing-vitest)
- [E2E testing (Playwright)](#e2e-testing-playwright)
- [Running tests](#running-tests)
- [Writing tests](#writing-tests)
- [Best practices](#best-practices)
- [Environment variables](#environment-variables)
- [CI/CD](#cicd)
- [Troubleshooting](#troubleshooting)
- [Resources](#resources)

## Overview

The project uses two complementary approaches:

- **Vitest** for unit and integration tests (in `src/`, colocated `*.test.ts` / `*.test.tsx`)
- **Playwright** for end-to-end tests (in `e2e/*.spec.ts`)

Packages include: Vitest, jsdom, @testing-library/react, jest-dom, user-event, msw, @playwright/test.

## Quick start

**Unit tests**

```bash
npm run test          # Watch mode (development)
npm run test:run      # Run once
npm run test:ui       # Vitest UI
npm run test:coverage # With coverage
```

**E2E tests**

First-time: install browser (project uses Chromium only):

```bash
npx playwright install chromium
```

Then:

```bash
npm run test:e2e          # Run all E2E tests
npm run test:e2e:ui       # Playwright UI
npm run test:e2e:debug    # Debug mode
npm run test:e2e:codegen  # Generate tests
npm run test:e2e:report   # View report
```

**Database cleanup**

Cleanup is per-test only: each spec uses `afterEach` hooks and helpers from `e2e/lib/cleanup.ts` (e.g. `deleteDeckById`, `deleteNewestFlashcards`) to remove test-created data. No global setup/teardown.

See `.env.test.example` for `BASE_URL` and test credentials.

## Project structure

```
10xCards/
├── src/
│   ├── test/
│   │   ├── setup.ts           # Global test setup (jest-dom, mocks)
│   │   ├── test-utils.tsx     # renderWithProviders, screen, userEvent
│   │   └── mocks/
│   │       └── supabase.ts    # Supabase client mocks
│   ├── lib/
│   │   └── *.test.ts          # Unit tests next to source
│   └── components/
│       └── **/*.test.tsx      # Component tests next to components
├── e2e/
│   ├── fixtures/
│   │   └── auth.ts            # Auth fixtures (e.g. authenticatedPage)
│   ├── page-objects/          # Page Object Model
│   │   ├── BasePage.ts
│   │   ├── LoginPage.ts
│   │   └── ...
│   ├── *.spec.ts              # E2E specs (landing, auth, dashboard, …)
│   └── lib/
│       │   wait-helpers.ts
│       │   cleanup.ts         # E2E cleanup helpers (afterEach: deleteDeckById, deleteNewestFlashcards)
├── vitest.config.ts
├── playwright.config.ts
└── .env.test.example         # Copy to .env.test for E2E
```

## Configuration

- **vitest.config.ts**: jsdom, coverage (v8, 70% thresholds), setup `src/test/setup.ts`, path aliases.
- **playwright.config.ts**: Chromium, base URL `http://localhost:4321`, parallel runs, dev server, trace on first retry, screenshots/videos on failure.

Scripts (see also [Available scripts](#running-tests) and [TESTING-CHEATSHEET.md](./TESTING-CHEATSHEET.md)):

| Script | Description |
|--------|-------------|
| `test:reset-db` | Manual Supabase db reset (local only) |
| `test:e2e:full` | Reset DB + run E2E |
| `test` | Vitest watch mode |
| `test:run` | Vitest run once |
| `test:ui` | Vitest UI |
| `test:coverage` | Vitest with coverage |
| `test:e2e` | Playwright (Chromium) |
| `test:e2e:ui` | Playwright UI |
| `test:e2e:debug` | Playwright debug |
| `test:e2e:codegen` | Playwright codegen |
| `test:e2e:report` | Open last report |

## Unit testing (Vitest)

### Test structure

Place unit tests next to source: `*.test.ts` or `*.test.tsx` under `src/`. Use `src/test/setup.ts` for global setup and `src/test/test-utils.tsx` for React rendering.

### Basic example

```typescript
import { describe, it, expect } from 'vitest';
import { myFunction } from './myFunction';

describe('myFunction', () => {
  it('should return expected result', () => {
    const result = myFunction('input');
    expect(result).toBe('expected');
  });
});
```

### Component example

```typescript
import { describe, it, expect } from 'vitest';
import { renderWithProviders, screen, userEvent } from '@/test/test-utils';
import { MyComponent } from './MyComponent';

describe('MyComponent', () => {
  it('should render and handle interaction', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MyComponent />);
    const button = screen.getByRole('button', { name: /click me/i });
    await user.click(button);
    expect(screen.getByText('Clicked!')).toBeInTheDocument();
  });
});
```

### Mocking Supabase

Use `src/test/mocks/supabase.ts` and `vi.mock('@/db/supabase.client', () => ({ ... }))` to provide a mock client, `mockUser`, and `mockSession` where needed.

## E2E testing (Playwright)

### Structure

E2E tests live in `e2e/*.spec.ts`. Use `e2e/page-objects/` for the Page Object Model and `e2e/fixtures/auth.ts` for authenticated flows.

### Basic E2E example

```typescript
import { test, expect } from '@playwright/test';

test('should navigate to page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/10xCards/i);
});
```

### Page objects and auth fixture

Extend `BasePage` for shared navigation and locators. Use the `authenticatedPage` fixture from `e2e/fixtures/auth.ts` for tests that require a logged-in user.

## Running tests

- **During development**: `npm run test` (Vitest watch).
- **Before commit**: `npm run test:run` and `npm run test:e2e`.
- **Coverage**: `npm run test:coverage` (opens `coverage/index.html` in browser if configured).

## Writing tests

- **Unit**: next to source as `*.test.ts` / `*.test.tsx`.
- **E2E**: in `e2e/` as `*.spec.ts`.
- **Naming**: describe blocks = unit under test; test cases start with “should” and describe expected behavior.
- **Structure**: Arrange–Act–Assert (AAA).

## Best practices

- **Unit**: Test behavior, not implementation; use descriptive names; keep tests isolated; mock external deps; use `renderWithProviders` for React.
- **E2E**: Use page objects and semantic locators (`getByRole`, `getByLabel`); rely on Playwright auto-waiting; use fixtures for auth/setup.
- **General**: One concept per test; update tests when code changes; run tests frequently; see [TESTING-CHEATSHEET.md](./TESTING-CHEATSHEET.md) for patterns.

## Environment variables

For E2E (and any test that hits Supabase), copy `.env.test.example` to `.env.test` and set:

- `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`
- `TEST_USER_EMAIL`, `TEST_USER_PASSWORD` (or your test user)
- `BASE_URL` (e.g. `http://localhost:4321`) if different from default

## CI/CD

`.github/workflows/test.yml` runs on push/PR to `main`, `master`, and `develop`:

- **unit-tests**: `npm run test:run`, then `npm run test:coverage`; uploads coverage to Codecov (continue-on-error).
- **e2e-tests**: `npx playwright install chromium --with-deps`, then `npm run test:e2e`; uploads Playwright report and test results as artifacts.

## Troubleshooting

**Vitest**

- Tests not found: use `*.test.ts` / `*.test.tsx` and check `include` in `vitest.config.ts`.
- Module resolution: check path aliases in `vitest.config.ts` and `tsconfig.json`.

**Playwright**

- “Executable doesn’t exist”: run `npx playwright install chromium`.
- Timeouts: increase in `playwright.config.ts` or ensure dev server is up.
- Flakiness: prefer auto-waiting and `waitForLoadState('networkidle')` over fixed timeouts.

## Resources

- [Vitest](https://vitest.dev/)
- [Playwright](https://playwright.dev/)
- [Testing Library](https://testing-library.com/)
- [Project test plan](./.ai/test-plan.md)
