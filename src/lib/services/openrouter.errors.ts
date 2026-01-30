/**
 * OpenRouter Service Errors
 *
 * Custom error classes for OpenRouter.ai API integration.
 * Provides a hierarchy of specific error types for different failure scenarios.
 */

// ============================================================================
// BASE ERROR
// ============================================================================

/**
 * Base error class for all OpenRouter-related errors.
 * Extends the standard Error with optional original error tracking.
 */
export class OpenRouterError extends Error {
  /**
   * Creates a new OpenRouterError.
   *
   * @param message - Error message describing the failure
   * @param originalError - Original error that caused this error (optional)
   */
  constructor(
    message: string,
    public readonly originalError?: unknown
  ) {
    super(message);
    this.name = "OpenRouterError";
    // Maintain proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

// ============================================================================
// TIMEOUT ERROR
// ============================================================================

/**
 * Error thrown when a request to OpenRouter API times out.
 *
 * @example
 * ```typescript
 * throw new OpenRouterTimeoutError(45000);
 * // Error: Request timed out after 45000ms
 * ```
 */
export class OpenRouterTimeoutError extends OpenRouterError {
  /**
   * Creates a new timeout error.
   *
   * @param timeoutMs - Timeout duration in milliseconds
   */
  constructor(public readonly timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = "OpenRouterTimeoutError";
  }
}

// ============================================================================
// AUTHENTICATION ERROR
// ============================================================================

/**
 * Error thrown when authentication with OpenRouter API fails (HTTP 401).
 * Indicates an invalid or missing API key.
 *
 * @example
 * ```typescript
 * throw new OpenRouterAuthError("Invalid API key");
 * ```
 */
export class OpenRouterAuthError extends OpenRouterError {
  /**
   * Creates a new authentication error.
   *
   * @param message - Error message describing the auth failure
   */
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterAuthError";
  }
}

// ============================================================================
// PAYMENT ERROR
// ============================================================================

/**
 * Error thrown when OpenRouter API returns HTTP 402 (Payment Required).
 * Indicates insufficient credits on the OpenRouter account.
 *
 * @example
 * ```typescript
 * throw new OpenRouterPaymentError("Insufficient credits");
 * ```
 */
export class OpenRouterPaymentError extends OpenRouterError {
  /**
   * Creates a new payment error.
   *
   * @param message - Error message describing the payment issue
   */
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterPaymentError";
  }
}

// ============================================================================
// RATE LIMIT ERROR
// ============================================================================

/**
 * Error thrown when OpenRouter API returns HTTP 429 (Too Many Requests).
 * Indicates that rate limits have been exceeded.
 *
 * @example
 * ```typescript
 * throw new OpenRouterRateLimitError("Rate limit exceeded");
 * ```
 */
export class OpenRouterRateLimitError extends OpenRouterError {
  /**
   * Creates a new rate limit error.
   *
   * @param message - Error message describing the rate limit
   */
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterRateLimitError";
  }
}

// ============================================================================
// SERVICE ERROR
// ============================================================================

/**
 * Error thrown when OpenRouter service is temporarily unavailable (HTTP 503).
 *
 * @example
 * ```typescript
 * throw new OpenRouterServiceError("Service temporarily unavailable");
 * ```
 */
export class OpenRouterServiceError extends OpenRouterError {
  /**
   * Creates a new service error.
   *
   * @param message - Error message describing the service issue
   */
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterServiceError";
  }
}

// ============================================================================
// API ERROR
// ============================================================================

/**
 * General error for API failures not covered by specific error types.
 * Contains HTTP status code and response body for debugging.
 *
 * @example
 * ```typescript
 * throw new OpenRouterAPIError(
 *   "API error: 500 Internal Server Error",
 *   500,
 *   "Internal server error occurred"
 * );
 * ```
 */
export class OpenRouterAPIError extends OpenRouterError {
  /**
   * Creates a new API error.
   *
   * @param message - Error message describing the API failure
   * @param statusCode - HTTP status code from the API response
   * @param responseBody - Raw response body from the API
   */
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: string
  ) {
    super(message);
    this.name = "OpenRouterAPIError";
  }
}

// ============================================================================
// RESPONSE ERROR
// ============================================================================

/**
 * Error thrown when API response is invalid or doesn't match expected format.
 * Used for response parsing and validation failures.
 *
 * @example
 * ```typescript
 * throw new OpenRouterResponseError("Empty response from model");
 * throw new OpenRouterResponseError("Response missing required 'choices' field");
 * ```
 */
export class OpenRouterResponseError extends OpenRouterError {
  /**
   * Creates a new response error.
   *
   * @param message - Error message describing the response issue
   */
  constructor(message: string) {
    super(message);
    this.name = "OpenRouterResponseError";
  }
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if an error is an OpenRouterError.
 *
 * @param error - Error to check
 * @returns true if error is an OpenRouterError or its subclass
 */
export function isOpenRouterError(error: unknown): error is OpenRouterError {
  return error instanceof OpenRouterError;
}

/**
 * Type guard to check if an error is a timeout error.
 *
 * @param error - Error to check
 * @returns true if error is an OpenRouterTimeoutError
 */
export function isOpenRouterTimeoutError(error: unknown): error is OpenRouterTimeoutError {
  return error instanceof OpenRouterTimeoutError;
}

/**
 * Type guard to check if an error is an authentication error.
 *
 * @param error - Error to check
 * @returns true if error is an OpenRouterAuthError
 */
export function isOpenRouterAuthError(error: unknown): error is OpenRouterAuthError {
  return error instanceof OpenRouterAuthError;
}

/**
 * Type guard to check if an error is a rate limit error.
 *
 * @param error - Error to check
 * @returns true if error is an OpenRouterRateLimitError
 */
export function isOpenRouterRateLimitError(error: unknown): error is OpenRouterRateLimitError {
  return error instanceof OpenRouterRateLimitError;
}
