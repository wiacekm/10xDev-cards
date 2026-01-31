# Testing Cheat Sheet

Quick reference for common testing patterns and commands.

## Commands

### Unit Tests (Vitest)

```bash
npm run test              # Watch mode
npm run test:run          # Run once
npm run test:ui           # UI mode
npm run test:coverage     # With coverage
npm run test:watch        # Watch mode (explicit)
```

### E2E Tests (Playwright)

```bash
npm run test:e2e          # Run E2E tests
npm run test:e2e:ui       # UI mode
npm run test:e2e:debug    # Debug mode
npm run test:e2e:codegen  # Generate tests
npm run test:e2e:report   # View report
```

## Vitest Patterns

### Basic Test Structure

```typescript
import { describe, it, expect } from 'vitest';

describe('MyFunction', () => {
  it('should do something', () => {
    const result = myFunction('input');
    expect(result).toBe('expected');
  });
});
```

### Component Testing

```typescript
import { renderWithProviders, screen, userEvent } from '@/test/test-utils';

it('should render and interact', async () => {
  const user = userEvent.setup();
  renderWithProviders(<MyComponent />);
  
  const button = screen.getByRole('button', { name: /click/i });
  await user.click(button);
  
  expect(screen.getByText('Result')).toBeInTheDocument();
});
```

### Mocking

```typescript
import { vi } from 'vitest';

// Mock function
const mockFn = vi.fn();
mockFn.mockReturnValue('value');
mockFn.mockResolvedValue('async value');

// Mock module
vi.mock('./module', () => ({
  myFunction: vi.fn(() => 'mocked'),
}));

// Spy on method
const spy = vi.spyOn(object, 'method');
```

### Assertions

```typescript
// Equality
expect(value).toBe(expected);
expect(value).toEqual(expected);
expect(value).not.toBe(unexpected);

// Truthiness
expect(value).toBeTruthy();
expect(value).toBeFalsy();
expect(value).toBeNull();
expect(value).toBeUndefined();

// Numbers
expect(value).toBeGreaterThan(3);
expect(value).toBeLessThan(5);
expect(value).toBeCloseTo(0.3);

// Strings
expect(string).toMatch(/pattern/);
expect(string).toContain('substring');

// Arrays
expect(array).toContain(item);
expect(array).toHaveLength(3);

// Objects
expect(object).toHaveProperty('key');
expect(object).toMatchObject({ key: 'value' });

// Functions
expect(fn).toHaveBeenCalled();
expect(fn).toHaveBeenCalledTimes(2);
expect(fn).toHaveBeenCalledWith('arg');

// DOM (jest-dom)
expect(element).toBeInTheDocument();
expect(element).toBeVisible();
expect(element).toBeDisabled();
expect(element).toHaveClass('class-name');
expect(element).toHaveAttribute('attr', 'value');
```

## Playwright Patterns

### Basic Test Structure

```typescript
import { test, expect } from '@playwright/test';

test('should do something', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Title/);
});
```

### Page Object Pattern

```typescript
class MyPage extends BasePage {
  get submitButton() {
    return this.getByRole('button', { name: /submit/i });
  }
  
  async submit() {
    await this.submitButton.click();
  }
}

test('should use page object', async ({ page }) => {
  const myPage = new MyPage(page);
  await myPage.goto('/');
  await myPage.submit();
});
```

### Locators

```typescript
// By role (preferred)
page.getByRole('button', { name: /submit/i });
page.getByRole('link', { name: /home/i });
page.getByRole('textbox', { name: /email/i });

// By label
page.getByLabel(/email/i);
page.getByLabel('Password');

// By placeholder
page.getByPlaceholder(/search/i);

// By text
page.getByText(/welcome/i);

// By test ID
page.getByTestId('submit-button');

// CSS selector (last resort)
page.locator('.my-class');
```

### Actions

```typescript
// Click
await button.click();
await button.dblclick();
await button.click({ button: 'right' });

// Type
await input.fill('text');
await input.type('text', { delay: 100 });
await input.clear();

// Select
await select.selectOption('value');
await select.selectOption({ label: 'Label' });

// Check/Uncheck
await checkbox.check();
await checkbox.uncheck();

// Upload
await input.setInputFiles('path/to/file');

// Keyboard
await page.keyboard.press('Enter');
await page.keyboard.type('text');
```

### Assertions

```typescript
// Page
await expect(page).toHaveTitle(/Title/);
await expect(page).toHaveURL(/\/path/);

// Element visibility
await expect(element).toBeVisible();
await expect(element).toBeHidden();
await expect(element).toBeAttached();

// Element state
await expect(element).toBeEnabled();
await expect(element).toBeDisabled();
await expect(element).toBeChecked();
await expect(element).toBeFocused();

// Content
await expect(element).toHaveText('text');
await expect(element).toContainText('partial');
await expect(element).toHaveValue('value');

// Attributes
await expect(element).toHaveAttribute('attr', 'value');
await expect(element).toHaveClass('class-name');

// Count
await expect(elements).toHaveCount(3);
```

### Waiting

```typescript
// Wait for navigation
await page.waitForURL('/new-url');

// Wait for load state
await page.waitForLoadState('networkidle');
await page.waitForLoadState('domcontentloaded');

// Wait for element
await page.waitForSelector('.my-class');
await element.waitFor({ state: 'visible' });

// Wait for timeout (avoid if possible)
await page.waitForTimeout(1000);
```

### Fixtures

```typescript
// Define fixture
export const test = base.extend<{ myFixture: MyType }>({
  myFixture: async ({ page }, use) => {
    // Setup
    const fixture = new MyType(page);
    await fixture.setup();
    
    // Use
    await use(fixture);
    
    // Teardown
    await fixture.cleanup();
  },
});

// Use fixture
test('should use fixture', async ({ myFixture }) => {
  await myFixture.doSomething();
});
```

## Common Patterns

### Testing Async Operations

```typescript
// Vitest
it('should handle async', async () => {
  const result = await asyncFunction();
  expect(result).toBe('value');
});

// Playwright
test('should handle async', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Loaded')).toBeVisible();
});
```

### Testing Error States

```typescript
// Vitest
it('should throw error', () => {
  expect(() => throwingFunction()).toThrow('Error message');
});

// Playwright
test('should show error', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button').click();
  await expect(page.getByRole('alert')).toContainText('Error');
});
```

### Testing Forms

```typescript
// Vitest
it('should submit form', async () => {
  const user = userEvent.setup();
  renderWithProviders(<Form />);
  
  await user.type(screen.getByLabelText(/email/i), 'test@example.com');
  await user.type(screen.getByLabelText(/password/i), 'password');
  await user.click(screen.getByRole('button', { name: /submit/i }));
  
  expect(screen.getByText('Success')).toBeInTheDocument();
});

// Playwright
test('should submit form', async ({ page }) => {
  await page.goto('/form');
  
  await page.getByLabel(/email/i).fill('test@example.com');
  await page.getByLabel(/password/i).fill('password');
  await page.getByRole('button', { name: /submit/i }).click();
  
  await expect(page.getByText('Success')).toBeVisible();
});
```

### Testing API Calls

```typescript
// Vitest with MSW
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

const server = setupServer(
  http.get('/api/data', () => {
    return HttpResponse.json({ data: 'mocked' });
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// Playwright
test('should call API', async ({ page }) => {
  await page.route('/api/data', (route) => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({ data: 'mocked' }),
    });
  });
  
  await page.goto('/');
  await expect(page.getByText('mocked')).toBeVisible();
});
```

## Tips

### Vitest

- Use `screen.debug()` to see current DOM
- Use `screen.logTestingPlaygroundURL()` for query suggestions
- Use `vi.clearAllMocks()` in `afterEach` to reset mocks
- Use `test.only()` to run single test
- Use `test.skip()` to skip test

### Playwright

- Use `page.pause()` to debug
- Use `--debug` flag for step-by-step execution
- Use `--headed` to see browser
- Use `test.only()` to run single test
- Use `test.skip()` to skip test
- Use `page.screenshot()` for visual debugging

## Resources

- [Vitest Docs](https://vitest.dev/)
- [Testing Library Docs](https://testing-library.com/)
- [Playwright Docs](https://playwright.dev/)
- [jest-dom Matchers](https://github.com/testing-library/jest-dom)
