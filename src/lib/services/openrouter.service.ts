/**
 * OpenRouter Service
 *
 * Service for communication with OpenRouter.ai API for LLM-based generation.
 * Provides an abstraction layer between the application and the external API.
 *
 * Key features:
 * - Structured API communication with proper request building
 * - Support for Structured Outputs (JSON Schema)
 * - Configurable model parameters (temperature, top_p, etc.)
 * - Timeout management for request protection
 * - Comprehensive error handling with domain-specific errors
 * - Input/output validation for security
 *
 * @example
 * ```typescript
 * const service = new OpenRouterService({
 *   apiKey: import.meta.env.OPENROUTER_API_KEY,
 *   model: "openai/gpt-4o-mini",
 *   modelParams: { temperature: 0.7 }
 * });
 *
 * const response = await service.generateCompletion({
 *   systemMessage: "You are an expert educator.",
 *   userMessage: "Create flashcards about TypeScript.",
 *   responseSchema: { name: "flashcards", strict: true, schema: {...} }
 * });
 * ```
 */

import type {
  OpenRouterServiceConfig,
  ModelParameters,
  CompletionRequest,
  CompletionResponse,
  JSONSchema,
  OpenRouterRequestBody,
  OpenRouterAPIResponse,
} from "./openrouter.types";

import {
  OpenRouterError,
  OpenRouterTimeoutError,
  OpenRouterAuthError,
  OpenRouterPaymentError,
  OpenRouterRateLimitError,
  OpenRouterServiceError,
  OpenRouterAPIError,
  OpenRouterResponseError,
} from "./openrouter.errors";

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Default AI model to use for generation.
 */
const DEFAULT_MODEL = "openai/gpt-4o-mini";

/**
 * Default request timeout in milliseconds (45 seconds).
 */
const DEFAULT_TIMEOUT_MS = 45_000;

/**
 * Default OpenRouter API base URL.
 */
const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

/**
 * Default model parameters.
 */
const DEFAULT_MODEL_PARAMS: Required<ModelParameters> = {
  temperature: 0.7,
  top_p: 1.0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_tokens: 4096,
};

/**
 * Application identifiers for OpenRouter API.
 */
const APP_REFERER = "https://10xcards.app";
const APP_TITLE = "10xCards Flashcard Generator";

// ============================================================================
// SERVICE CLASS
// ============================================================================

/**
 * OpenRouter Service for AI completion generation.
 *
 * Provides a clean interface for communicating with the OpenRouter.ai API,
 * handling authentication, request building, timeout management, and error handling.
 */
export class OpenRouterService {
  // Private fields
  private readonly apiKey: string;
  private readonly _model: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly defaultModelParams: Required<ModelParameters>;

  /**
   * Creates a new OpenRouterService instance.
   *
   * @param config - Service configuration
   * @throws Error if configuration is invalid (empty apiKey, invalid parameters)
   *
   * @example
   * ```typescript
   * const service = new OpenRouterService({
   *   apiKey: import.meta.env.OPENROUTER_API_KEY,
   *   model: "openai/gpt-4o-mini",
   *   timeoutMs: 45000,
   *   modelParams: {
   *     temperature: 0.7,
   *     max_tokens: 4096
   *   }
   * });
   * ```
   */
  constructor(config: OpenRouterServiceConfig) {
    // Validate configuration
    this.validateConfig(config);

    // Assign values with defaults
    this.apiKey = config.apiKey;
    this._model = config.model ?? DEFAULT_MODEL;
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    // Merge model parameters with defaults
    this.defaultModelParams = {
      ...DEFAULT_MODEL_PARAMS,
      ...config.modelParams,
    };
  }

  // ==========================================================================
  // PUBLIC PROPERTIES (readonly)
  // ==========================================================================

  /**
   * Returns the configured model identifier.
   * Useful for logging and debugging.
   */
  get model(): string {
    return this._model;
  }

  /**
   * Returns true if the service is properly configured (has apiKey).
   * Useful for health checks.
   */
  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  // ==========================================================================
  // PUBLIC METHODS
  // ==========================================================================

  /**
   * Estimates the number of tokens for a given text.
   *
   * Uses a simple heuristic: approximately 1 token = 4 characters for Latin languages.
   * This is an approximation - for exact counting, use a tokenizer library like tiktoken.
   *
   * @param text - Text to estimate tokens for
   * @returns Estimated number of tokens
   *
   * @example
   * ```typescript
   * const tokens = service.estimateTokens("Hello world");
   * console.log(tokens); // ~3
   * ```
   */
  estimateTokens(text: string): number {
    if (!text) {
      return 0;
    }
    return Math.ceil(text.length / 4);
  }

  /**
   * Generates a completion from the AI model.
   *
   * This is the main method for interacting with the OpenRouter API.
   * Supports both free-form text generation and structured JSON outputs.
   *
   * @param request - Completion request with system/user messages and optional schema
   * @returns Completion response with content, usage stats, and metadata
   * @throws OpenRouterTimeoutError if request times out
   * @throws OpenRouterAuthError if API key is invalid
   * @throws OpenRouterPaymentError if credits are insufficient
   * @throws OpenRouterRateLimitError if rate limit is exceeded
   * @throws OpenRouterServiceError if service is unavailable
   * @throws OpenRouterAPIError for other API errors
   * @throws OpenRouterResponseError if response is invalid
   *
   * @example
   * ```typescript
   * const response = await service.generateCompletion({
   *   systemMessage: "You are an expert educator creating flashcards.",
   *   userMessage: "Create 5 flashcards about TypeScript basics.",
   *   responseSchema: {
   *     name: "flashcard_generation",
   *     strict: true,
   *     schema: {
   *       type: "object",
   *       properties: {
   *         cards: {
   *           type: "array",
   *           items: {
   *             type: "object",
   *             properties: {
   *               front: { type: "string" },
   *               back: { type: "string" }
   *             },
   *             required: ["front", "back"]
   *           }
   *         }
   *       },
   *       required: ["cards"],
   *       additionalProperties: false
   *     }
   *   }
   * });
   *
   * console.log(`Generated content: ${response.content}`);
   * console.log(`Tokens used: ${response.usage.totalTokens}`);
   * ```
   */
  async generateCompletion(request: CompletionRequest): Promise<CompletionResponse> {
    // Validate response schema if provided
    if (request.responseSchema) {
      this.validateResponseSchema(request.responseSchema);
    }

    // Build request body
    const body = this.buildRequestBody(request);

    // Execute request
    const apiResponse = await this.executeRequest(body);

    // Parse response
    const response = this.parseResponse(apiResponse);

    // Log success with usage info
    console.info("[OpenRouterService] Completion generated:", {
      model: this._model,
      promptTokens: response.usage.promptTokens,
      completionTokens: response.usage.completionTokens,
      totalTokens: response.usage.totalTokens,
      finishReason: response.finishReason,
      timestamp: new Date().toISOString(),
    });

    return response;
  }

  // ==========================================================================
  // PRIVATE METHODS - Validation
  // ==========================================================================

  /**
   * Validates service configuration.
   *
   * @param config - Configuration to validate
   * @throws Error if configuration is invalid
   */
  private validateConfig(config: OpenRouterServiceConfig): void {
    // API key is required and must not be empty
    if (!config.apiKey || config.apiKey.trim().length === 0) {
      throw new Error("OpenRouter API key is required");
    }

    // Timeout must be positive if provided
    if (config.timeoutMs !== undefined && config.timeoutMs <= 0) {
      throw new Error("Invalid timeoutMs: must be greater than 0");
    }

    // Base URL must be HTTPS if provided
    if (config.baseUrl !== undefined && !config.baseUrl.startsWith("https://")) {
      throw new Error("Invalid baseUrl: must use HTTPS");
    }

    // Validate model parameters if provided
    if (config.modelParams) {
      this.validateModelParams(config.modelParams);
    }
  }

  /**
   * Validates model parameters.
   *
   * @param params - Parameters to validate
   * @throws Error if any parameter is out of range
   */
  private validateModelParams(params: ModelParameters): void {
    if (params.temperature !== undefined) {
      if (params.temperature < 0 || params.temperature > 2) {
        throw new Error("Invalid temperature: must be between 0.0 and 2.0");
      }
    }

    if (params.top_p !== undefined) {
      if (params.top_p < 0 || params.top_p > 1) {
        throw new Error("Invalid top_p: must be between 0.0 and 1.0");
      }
    }

    if (params.frequency_penalty !== undefined) {
      if (params.frequency_penalty < -2 || params.frequency_penalty > 2) {
        throw new Error("Invalid frequency_penalty: must be between -2.0 and 2.0");
      }
    }

    if (params.presence_penalty !== undefined) {
      if (params.presence_penalty < -2 || params.presence_penalty > 2) {
        throw new Error("Invalid presence_penalty: must be between -2.0 and 2.0");
      }
    }

    if (params.max_tokens !== undefined) {
      if (params.max_tokens <= 0) {
        throw new Error("Invalid max_tokens: must be greater than 0");
      }
    }
  }

  /**
   * Validates a JSON Schema for structured outputs.
   *
   * @param schema - Schema to validate
   * @throws Error if schema is invalid
   */
  private validateResponseSchema(schema: JSONSchema): void {
    if (!schema.name || schema.name.trim().length === 0) {
      throw new Error("Invalid responseSchema: name is required");
    }

    if (schema.strict !== true) {
      throw new Error("Invalid responseSchema: strict must be true for structured outputs");
    }

    if (schema.schema.type !== "object") {
      throw new Error("Invalid responseSchema: schema.type must be 'object'");
    }

    if (!schema.schema.properties || typeof schema.schema.properties !== "object") {
      throw new Error("Invalid responseSchema: schema.properties must be an object");
    }
  }

  // ==========================================================================
  // PRIVATE METHODS - Request Building
  // ==========================================================================

  /**
   * Builds the request body for OpenRouter API.
   *
   * @param request - Completion request
   * @returns Request body ready to be sent to API
   */
  private buildRequestBody(request: CompletionRequest): OpenRouterRequestBody {
    // Build messages array
    const messages = [
      { role: "system" as const, content: request.systemMessage },
      { role: "user" as const, content: request.userMessage },
    ];

    // Merge model parameters (default + request override)
    const modelParams = {
      ...this.defaultModelParams,
      ...request.modelParams,
    };

    // Build base request body
    const body: OpenRouterRequestBody = {
      model: this._model,
      messages,
      temperature: modelParams.temperature,
      top_p: modelParams.top_p,
      frequency_penalty: modelParams.frequency_penalty,
      presence_penalty: modelParams.presence_penalty,
      max_tokens: modelParams.max_tokens,
    };

    // Add response format if schema provided
    if (request.responseSchema) {
      body.response_format = {
        type: "json_schema",
        json_schema: {
          name: request.responseSchema.name,
          strict: request.responseSchema.strict,
          schema: request.responseSchema.schema,
        },
      };
    }

    return body;
  }

  // ==========================================================================
  // PRIVATE METHODS - Request Execution
  // ==========================================================================

  /**
   * Executes HTTP request to OpenRouter API with timeout handling.
   *
   * @param body - Request body to send
   * @returns API response
   * @throws OpenRouterTimeoutError if request times out
   * @throws OpenRouterError for network errors
   * @throws Various OpenRouterError subclasses for API errors
   */
  private async executeRequest(body: OpenRouterRequestBody): Promise<OpenRouterAPIResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
          "HTTP-Referer": APP_REFERER,
          "X-Title": APP_TITLE,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        await this.handleAPIError(response);
      }

      return (await response.json()) as OpenRouterAPIResponse;
    } catch (error) {
      clearTimeout(timeoutId);

      // Handle abort (timeout)
      if (error instanceof Error && error.name === "AbortError") {
        console.error("[OpenRouterService] Request timeout:", {
          timeoutMs: this.timeoutMs,
          model: this._model,
          timestamp: new Date().toISOString(),
        });
        throw new OpenRouterTimeoutError(this.timeoutMs);
      }

      // Re-throw OpenRouter errors
      if (error instanceof OpenRouterError) {
        throw error;
      }

      // Handle network errors
      console.error("[OpenRouterService] Network error:", {
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      });

      throw new OpenRouterError(
        "Network error while communicating with AI service",
        error
      );
    }
  }

  /**
   * Handles API error responses and throws appropriate domain errors.
   *
   * @param response - HTTP response with error
   * @throws Always throws an OpenRouterError subclass
   */
  private async handleAPIError(response: Response): Promise<never> {
    const errorText = await response.text().catch(() => "Unknown error");

    // Log error with full details (no sensitive data)
    console.error("[OpenRouterService] API error:", {
      status: response.status,
      statusText: response.statusText,
      error: errorText.substring(0, 500), // Limit logged error text
      timestamp: new Date().toISOString(),
    });

    // Map HTTP status codes to domain errors
    switch (response.status) {
      case 401:
        throw new OpenRouterAuthError("Invalid API key");

      case 402:
        throw new OpenRouterPaymentError("Insufficient credits");

      case 429:
        throw new OpenRouterRateLimitError("Rate limit exceeded");

      case 503:
        throw new OpenRouterServiceError("Service temporarily unavailable");

      default:
        throw new OpenRouterAPIError(
          `API error: ${response.status} ${response.statusText}`,
          response.status,
          errorText
        );
    }
  }

  // ==========================================================================
  // PRIVATE METHODS - Response Parsing
  // ==========================================================================

  /**
   * Parses API response into internal format.
   *
   * @param apiResponse - Raw API response
   * @returns Parsed completion response
   * @throws OpenRouterResponseError if response structure is invalid
   */
  private parseResponse(apiResponse: OpenRouterAPIResponse): CompletionResponse {
    // Validate choices exist
    if (!apiResponse.choices || apiResponse.choices.length === 0) {
      console.error("[OpenRouterService] Invalid response: missing choices:", {
        response: JSON.stringify(apiResponse).substring(0, 500),
        timestamp: new Date().toISOString(),
      });
      throw new OpenRouterResponseError("API response missing choices");
    }

    const firstChoice = apiResponse.choices[0];

    // Validate content exists
    if (!firstChoice.message?.content) {
      console.error("[OpenRouterService] Invalid response: empty content:", {
        finishReason: firstChoice.finish_reason,
        timestamp: new Date().toISOString(),
      });
      throw new OpenRouterResponseError("Empty response from model");
    }

    // Extract usage with defaults
    const usage = apiResponse.usage ?? {
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
    };

    return {
      content: firstChoice.message.content,
      usage: {
        promptTokens: usage.prompt_tokens,
        completionTokens: usage.completion_tokens,
        totalTokens: usage.total_tokens,
      },
      model: apiResponse.model,
      finishReason: firstChoice.finish_reason,
    };
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

// Re-export types for convenience
export type {
  OpenRouterServiceConfig,
  ModelParameters,
  CompletionRequest,
  CompletionResponse,
  JSONSchema,
  TokenUsage,
} from "./openrouter.types";

// Re-export errors
export {
  OpenRouterError,
  OpenRouterTimeoutError,
  OpenRouterAuthError,
  OpenRouterPaymentError,
  OpenRouterRateLimitError,
  OpenRouterServiceError,
  OpenRouterAPIError,
  OpenRouterResponseError,
  isOpenRouterError,
  isOpenRouterTimeoutError,
  isOpenRouterAuthError,
  isOpenRouterRateLimitError,
} from "./openrouter.errors";
