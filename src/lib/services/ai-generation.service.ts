/**
 * AI Generation Service
 *
 * Service for generating flashcards using OpenRouter.ai API.
 * Uses OpenRouterService for API communication.
 *
 * Key features:
 * - Structured prompt generation for flashcard creation
 * - OpenRouter.ai API integration via OpenRouterService
 * - JSON response parsing and validation
 * - Source metadata extraction for anti-hallucination validation
 * - Error handling with specific error types
 */

import type { GeneratedCardDTO, TagReference } from "@/types";
import { AIServiceError, AIServiceTimeoutError } from "@/lib/errors";
import type { SupportedLanguage } from "@/lib/validation/flashcard.validation";
import {
  OpenRouterService,
  OpenRouterTimeoutError,
  OpenRouterAuthError,
  OpenRouterPaymentError,
  OpenRouterRateLimitError,
  OpenRouterServiceError,
  isOpenRouterError,
} from "./openrouter.service";

// ============================================================================
// TYPES
// ============================================================================

/**
 * Parameters for flashcard generation.
 */
export interface GenerateFlashcardsParams {
  inputText: string;
  language: SupportedLanguage;
  count: number;
  availableTags: TagReference[];
}

/**
 * Result of AI flashcard generation.
 */
export interface GenerateFlashcardsResult {
  cards: GeneratedCardDTO[];
  tokensUsed: number;
}

/**
 * Structure of a single card in AI response.
 */
interface AICardResponse {
  front: string;
  back: string;
  suggested_tag_ids: string[];
  source_excerpt: string;
  source_start: number;
  source_end: number;
  estimated_difficulty: number;
}

/**
 * Structure of the AI response.
 */
interface AIResponse {
  cards: AICardResponse[];
}

// ============================================================================
// PROMPT GENERATION
// ============================================================================

/**
 * Language names for prompt context.
 */
const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: "English",
  pl: "Polish",
  de: "German",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  pt: "Portuguese",
  ru: "Russian",
  uk: "Ukrainian",
  ja: "Japanese",
  zh: "Chinese",
  ko: "Korean",
};

/**
 * Builds the system prompt for flashcard generation.
 */
function buildSystemPrompt(language: SupportedLanguage, availableTags: TagReference[]): string {
  const languageName = LANGUAGE_NAMES[language];
  const tagList =
    availableTags.length > 0 ? availableTags.map((t) => `- "${t.name}" (id: ${t.id})`).join("\n") : "No tags available";

  return `You are an expert educator and flashcard creator. Your task is to create high-quality flashcards from the provided text.

## Instructions

1. Create flashcards in ${languageName} language.
2. Each flashcard should test a single concept or fact.
3. Questions (front) should be clear and specific.
4. Answers (back) should be concise but complete.
5. Include the exact source excerpt from the input text that supports each answer.
6. Provide character offsets (start and end positions) for the source excerpt in the original text.
7. Estimate difficulty on a scale of 0.0 to 1.0 (0 = easy, 1 = hard).
8. Suggest relevant tags from the available list (use tag IDs).

## Available Tags
${tagList}

## Response Format

Respond with a valid JSON object in this exact format:
{
  "cards": [
    {
      "front": "Question text here",
      "back": "Answer text here",
      "suggested_tag_ids": ["tag-uuid-1", "tag-uuid-2"],
      "source_excerpt": "Exact text from input that supports the answer",
      "source_start": 0,
      "source_end": 50,
      "estimated_difficulty": 0.3
    }
  ]
}

## Important Rules

- ONLY use tags from the available list above. If no tags are relevant, use an empty array.
- The source_excerpt MUST be an exact substring of the input text.
- source_start and source_end MUST be valid character positions in the input text.
- Do not invent information not present in the source text.
- Ensure questions are not trivially answerable without the source material.
- Vary question types: definitions, explanations, comparisons, applications.`;
}

/**
 * Builds the user prompt with the input text and count.
 */
function buildUserPrompt(inputText: string, count: number): string {
  return `Create exactly ${count} flashcards from the following text:

---
${inputText}
---

Remember to:
1. Include exact source excerpts with correct character offsets
2. Only suggest tags from the available list
3. Respond with valid JSON only`;
}

// ============================================================================
// OPENROUTER SERVICE INSTANCE
// ============================================================================

/**
 * Creates OpenRouterService instance with environment configuration.
 * Lazy initialization to avoid errors when environment variables are not yet loaded.
 */
function getOpenRouterService(): OpenRouterService {
  const apiKey = import.meta.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new AIServiceError("AI service not configured: missing OPENROUTER_API_KEY");
  }

  const model = import.meta.env.AI_MODEL || "openai/gpt-4o-mini";

  return new OpenRouterService({
    apiKey,
    model,
    timeoutMs: 45_000,
    modelParams: {
      temperature: 0.7,
      max_tokens: 4096,
    },
  });
}

/**
 * Maps OpenRouter errors to AI service domain errors.
 *
 * @param error - Error to map
 * @throws AIServiceTimeoutError or AIServiceError
 */
function handleOpenRouterError(error: unknown): never {
  if (error instanceof OpenRouterTimeoutError) {
    throw new AIServiceTimeoutError();
  }

  if (error instanceof OpenRouterAuthError) {
    throw new AIServiceError("AI service not configured");
  }

  if (error instanceof OpenRouterPaymentError) {
    throw new AIServiceError("AI service temporarily unavailable");
  }

  if (error instanceof OpenRouterRateLimitError) {
    throw new AIServiceError("AI service rate limit exceeded");
  }

  if (error instanceof OpenRouterServiceError) {
    throw new AIServiceError("AI service temporarily unavailable");
  }

  if (isOpenRouterError(error)) {
    throw new AIServiceError("Failed to communicate with AI service", error);
  }

  // Re-throw unknown errors
  throw error;
}

// ============================================================================
// RESPONSE PARSING
// ============================================================================

/**
 * Extracts JSON string from content that may be wrapped in markdown code blocks.
 * Some models return ```json\n{...}\n``` instead of raw JSON.
 */
function extractJsonFromContent(content: string): string {
  const trimmed = content.trim();
  // Full block: ```json\n{...}\n```
  const jsonBlockMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/);
  if (jsonBlockMatch) {
    return jsonBlockMatch[1].trim();
  }
  // Truncated block: ```json\n{... (no closing ```)
  const openBlockMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*)$/);
  if (openBlockMatch) {
    return openBlockMatch[1].trim();
  }
  return trimmed;
}

/**
 * Attempts to repair truncated JSON (e.g. incomplete number, unclosed brackets).
 * Used when the model hits max_tokens or returns cut-off JSON.
 */
function tryRepairTruncatedJson(jsonStr: string): string {
  let repaired = jsonStr.trim();

  // Complete truncated decimal at end: "estimated_difficulty": 0. -> 0.0
  if (/\d\.\s*$/.test(repaired)) {
    repaired = repaired.replace(/(\d)\.\s*$/, "$1.0");
  }

  // Close unclosed brackets using a stack so we close in correct order (e.g. } ] })
  const stack: string[] = [];
  let inString = false;
  let escape = false;
  let quote: string | null = null;
  for (let i = 0; i < repaired.length; i++) {
    const c = repaired[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (c === "\\" && inString) {
      escape = true;
      continue;
    }
    if (!inString) {
      if (c === '"' || c === "'") {
        inString = true;
        quote = c;
        continue;
      }
      if (c === "{") stack.push("}");
      else if (c === "[") stack.push("]");
      else if (c === "}" || c === "]") stack.pop();
    } else if (c === quote) {
      inString = false;
      quote = null;
    }
  }
  if (stack.length > 0) {
    repaired = repaired + stack.reverse().join("");
  }

  return repaired;
}

/**
 * Parses and validates the AI response.
 * Handles content wrapped in markdown code blocks and attempts to repair truncated JSON.
 *
 * @param content - Raw content from AI response (may include ```json wrapper)
 * @param availableTags - List of available tags for validation
 * @returns Array of GeneratedCardDTO
 * @throws AIServiceError if response is invalid
 */
function parseAIResponse(content: string, availableTags: TagReference[]): GeneratedCardDTO[] {
  let parsed: AIResponse;
  const jsonStr = extractJsonFromContent(content);

  const tryParse = (str: string): AIResponse | null => {
    try {
      return JSON.parse(str) as AIResponse;
    } catch {
      return null;
    }
  };

  const parsedOrNull = tryParse(jsonStr) ?? tryParse(tryRepairTruncatedJson(jsonStr));

  if (!parsedOrNull) {
    console.error("[AIGenerationService.parseAIResponse] Invalid JSON:", {
      content: content.substring(0, 500),
      timestamp: new Date().toISOString(),
    });
    throw new AIServiceError("AI returned invalid JSON response");
  }

  parsed = parsedOrNull;

  if (!parsed.cards || !Array.isArray(parsed.cards)) {
    throw new AIServiceError("AI response missing cards array");
  }

  // Create a map for quick tag lookup
  const tagMap = new Map(availableTags.map((t) => [t.id, t]));

  // Transform and validate each card
  const cards: GeneratedCardDTO[] = parsed.cards.map((card, index) => {
    // Validate required fields
    if (!card.front || typeof card.front !== "string") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid 'front' field`);
    }
    if (!card.back || typeof card.back !== "string") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid 'back' field`);
    }
    if (!card.source_excerpt || typeof card.source_excerpt !== "string") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid 'source_excerpt' field`);
    }
    if (typeof card.source_start !== "number" || typeof card.source_end !== "number") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid source offsets`);
    }

    // Filter suggested tags to only include valid ones
    const suggestedTags: TagReference[] = [];
    if (Array.isArray(card.suggested_tag_ids)) {
      for (const tagId of card.suggested_tag_ids) {
        const tag = tagMap.get(tagId);
        if (tag) {
          suggestedTags.push(tag);
        }
      }
    }

    // Normalize difficulty to 0-1 range
    let difficulty = card.estimated_difficulty ?? 0.5;
    if (typeof difficulty !== "number" || isNaN(difficulty)) {
      difficulty = 0.5;
    }
    difficulty = Math.max(0, Math.min(1, difficulty));

    return {
      front: card.front.trim(),
      back: card.back.trim(),
      suggested_tags: suggestedTags,
      source: {
        excerpt: card.source_excerpt,
        offsets: {
          start: Math.max(0, Math.floor(card.source_start)),
          end: Math.max(0, Math.floor(card.source_end)),
        },
      },
      estimated_difficulty: difficulty,
    };
  });

  return cards;
}

// ============================================================================
// MAIN SERVICE FUNCTION
// ============================================================================

/**
 * Generates flashcards from input text using AI.
 *
 * This function:
 * 1. Builds structured prompts for the AI model
 * 2. Calls OpenRouter.ai API via OpenRouterService
 * 3. Parses and validates the AI response
 * 4. Returns structured card data with source metadata
 *
 * @param params - Generation parameters (inputText, language, count, availableTags)
 * @returns GenerateFlashcardsResult with cards and token usage
 * @throws AIServiceTimeoutError if request times out
 * @throws AIServiceError if AI service fails or returns invalid response
 *
 * @example
 * ```typescript
 * const result = await generateFlashcards({
 *   inputText: "The FSRS algorithm is...",
 *   language: "en",
 *   count: 5,
 *   availableTags: [{ id: "uuid", name: "programming" }]
 * });
 * ```
 */
export async function generateFlashcards(params: GenerateFlashcardsParams): Promise<GenerateFlashcardsResult> {
  const { inputText, language, count, availableTags } = params;

  // Build prompts
  const systemPrompt = buildSystemPrompt(language, availableTags);
  const userPrompt = buildUserPrompt(inputText, count);

  try {
    // Get OpenRouter service instance
    const openRouterService = getOpenRouterService();

    // Call API using OpenRouterService
    const response = await openRouterService.generateCompletion({
      systemMessage: systemPrompt,
      userMessage: userPrompt,
    });

    // Parse response
    const cards = parseAIResponse(response.content, availableTags);

    // Log generation details (without sensitive data)
    console.info("[AIGenerationService.generateFlashcards] Generation complete:", {
      cardsGenerated: cards.length,
      tokensUsed: response.usage.totalTokens,
      model: openRouterService.model,
      language,
      requestedCount: count,
      timestamp: new Date().toISOString(),
    });

    return {
      cards,
      tokensUsed: response.usage.totalTokens,
    };
  } catch (error) {
    // Handle AIServiceError (from getOpenRouterService)
    if (error instanceof AIServiceError || error instanceof AIServiceTimeoutError) {
      throw error;
    }

    // Map OpenRouter errors to AI service errors
    handleOpenRouterError(error);
  }
}
