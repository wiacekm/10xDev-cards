/**
 * OpenRouter Service Types
 *
 * Type definitions for OpenRouter.ai API integration.
 * These types define the configuration, request/response structures,
 * and internal interfaces used by the OpenRouterService.
 */

// ============================================================================
// CONFIGURATION TYPES
// ============================================================================

/**
 * Model parameters for controlling AI generation behavior.
 */
export interface ModelParameters {
  /**
   * Temperature (0.0 - 2.0)
   * Controls randomness of responses.
   * Lower = more deterministic, higher = more creative.
   * @default 0.7
   */
  temperature?: number;

  /**
   * Top P (0.0 - 1.0)
   * Nucleus sampling - considers only top P% of probability mass.
   * @default 1.0
   */
  top_p?: number;

  /**
   * Frequency Penalty (-2.0 - 2.0)
   * Reduces likelihood of repeating the same phrases.
   * @default 0.0
   */
  frequency_penalty?: number;

  /**
   * Presence Penalty (-2.0 - 2.0)
   * Increases likelihood of introducing new topics.
   * @default 0.0
   */
  presence_penalty?: number;

  /**
   * Max Tokens (optional)
   * Maximum number of tokens in the response.
   * @default 4096
   */
  max_tokens?: number;
}

/**
 * Configuration for OpenRouter service.
 */
export interface OpenRouterServiceConfig {
  /**
   * OpenRouter API key (required).
   * Should be retrieved from environment variables.
   */
  apiKey: string;

  /**
   * Model identifier (optional).
   * @default "openai/gpt-4o-mini"
   * @example "anthropic/claude-3.5-sonnet", "google/gemini-pro"
   */
  model?: string;

  /**
   * Request timeout in milliseconds (optional).
   * @default 45000 (45 seconds)
   */
  timeoutMs?: number;

  /**
   * Base URL for OpenRouter API (optional).
   * @default "https://openrouter.ai/api/v1"
   * Allows testing with mock API.
   */
  baseUrl?: string;

  /**
   * Model parameters (optional).
   * Controls generation behavior.
   */
  modelParams?: ModelParameters;
}

// ============================================================================
// REQUEST TYPES
// ============================================================================

/**
 * JSON Schema definition for structured outputs.
 */
export interface JSONSchema {
  /**
   * Schema name (required by OpenRouter).
   */
  name: string;

  /**
   * Whether schema is strict (required for structured outputs).
   * Should always be true.
   */
  strict: boolean;

  /**
   * JSON Schema definition (draft-07).
   */
  schema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
    additionalProperties?: boolean;
  };
}

/**
 * Request for generating AI completion.
 */
export interface CompletionRequest {
  /**
   * System message.
   * Defines the role and context for the model.
   */
  systemMessage: string;

  /**
   * User message.
   * Contains the actual query/task.
   */
  userMessage: string;

  /**
   * JSON Schema for structured outputs (optional).
   * If provided, enforces response in specified format.
   */
  responseSchema?: JSONSchema;

  /**
   * Override model parameters for this specific request (optional).
   */
  modelParams?: Partial<ModelParameters>;
}

// ============================================================================
// RESPONSE TYPES
// ============================================================================

/**
 * Token usage information.
 */
export interface TokenUsage {
  /**
   * Number of tokens in prompts (system + user).
   */
  promptTokens: number;

  /**
   * Number of tokens in response.
   */
  completionTokens: number;

  /**
   * Total number of tokens.
   */
  totalTokens: number;
}

/**
 * Finish reason for completion.
 */
export type FinishReason = "stop" | "length" | "content_filter" | "error";

/**
 * Response from AI completion.
 */
export interface CompletionResponse {
  /**
   * Generated content.
   * If responseSchema was used, this will be a JSON string.
   */
  content: string;

  /**
   * Token usage information.
   */
  usage: TokenUsage;

  /**
   * Model identifier used for generation.
   */
  model: string;

  /**
   * Reason for completion termination.
   * - "stop": normal completion
   * - "length": max_tokens reached
   * - "content_filter": blocked by content filter
   * - "error": generation error
   */
  finishReason: FinishReason;
}

// ============================================================================
// INTERNAL API TYPES
// ============================================================================

/**
 * Message structure for OpenRouter API.
 */
export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * Response format for structured outputs.
 */
export type OpenRouterResponseFormat =
  | {
      type: "json_schema";
      json_schema: {
        name: string;
        strict: boolean;
        schema: unknown;
      };
    }
  | {
      type: "json_object";
    };

/**
 * Request body for OpenRouter API.
 */
export interface OpenRouterRequestBody {
  /**
   * Model identifier.
   */
  model: string;

  /**
   * Array of messages.
   */
  messages: OpenRouterMessage[];

  /**
   * Response format (optional).
   */
  response_format?: OpenRouterResponseFormat;

  /**
   * Model parameters.
   */
  temperature?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  max_tokens?: number;
}

/**
 * Choice structure in OpenRouter API response.
 */
export interface OpenRouterChoice {
  index: number;
  message: {
    role: "assistant";
    content: string;
  };
  finish_reason: FinishReason;
}

/**
 * Usage structure in OpenRouter API response.
 */
export interface OpenRouterUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

/**
 * Full response from OpenRouter API.
 */
export interface OpenRouterAPIResponse {
  id: string;
  model: string;
  choices: OpenRouterChoice[];
  usage?: OpenRouterUsage;
}
